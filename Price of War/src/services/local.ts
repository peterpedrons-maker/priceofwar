// Prêmios e missões quando o jogo roda sem servidor (authMode === 'local'). As REGRAS são as mesmas do servidor: src/engine/rewards.ts e
// server/missions.ts; aqui só muda onde fica guardado (localStorage do aparelho).
import { applyReward, rewardFor, withDaily, type DailyState } from '../engine/rewards';
import { board, claim, countMatch, keysAt, reroll, type MissionStore } from '../../server/missions';
import { dayKey, type MissionStateRow } from '../../server/types';
import type { MissionsResult, RewardInfo } from './online';

const MISSIONS_KEY = 'pow.local.missions', DAILY_KEY = 'pow.local.daily', PLAYER_KEY = 'pow.local.player';
export const PROFILE_STORAGE_KEY = 'pow_player_profile_v1';
const START_COROAS = 150;

const read = <T,>(key: string, fallback: T): T => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; } };
const write = (key: string, value: unknown): boolean => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

// Só serve para sortear as missões deste aparelho (cada um tem o próprio quadro).
const playerId = (): string => {
  let id = read<string>(PLAYER_KEY, '');
  if (!id) { id = `local-${Math.random().toString(36).slice(2, 10)}`; write(PLAYER_KEY, id); }
  return id;
};

type Row = { data: MissionStateRow; version: number };
const store: MissionStore = {
  async missionsGet(_user, key) { return read<Record<string, Row>>(MISSIONS_KEY, {})[key] ?? null; },
  async missionsPut(_user, key, data, expected) {
    const all = read<Record<string, Row>>(MISSIONS_KEY, {});
    if ((all[key]?.version ?? 0) !== expected) return false;
    // períodos que já passaram não servem para mais nada
    const now = keysAt(Date.now(), 0), keep = [now.daily, now.weekly, key];
    return write(MISSIONS_KEY, { ...Object.fromEntries(Object.entries(all).filter(([k]) => keep.includes(k))), [key]: { data, version: expected + 1 } });
  },
  async grantCoroas(_user, amount) {
    const p = read<Record<string, unknown>>(PROFILE_STORAGE_KEY, {}), coroas = (typeof p.coroas === 'number' ? p.coroas : START_COROAS) + amount;
    return write(PROFILE_STORAGE_KEY, { ...p, coroas }) ? coroas : null;
  },
};

const UNAVAILABLE = 'As missões não estão disponíveis agora.';
const asBoard = async (extra: { paid?: number; coroas_after?: number } = {}): Promise<MissionsResult> => {
  const now = Date.now();
  return { ok: true, board: { ...(await board(store, playerId(), now, 0, 0, false)), now, ...extra } };
};
const guarded = (fn: () => Promise<MissionsResult>): Promise<MissionsResult> => fn().catch(() => ({ ok: false as const, error: UNAVAILABLE }));
export const localMissions = () => guarded(() => asBoard());
export const localClaim = (key: string, mission: string) => guarded(async () => {
  const r = await claim(store, playerId(), Date.now(), 0, key, mission, false);
  return typeof r === 'string' ? { ok: false, error: r } : asBoard(r);
});
export const localReroll = (mission: string) => guarded(async () => {
  const err = await reroll(store, playerId(), Date.now(), 0, mission, false);
  return err ? { ok: false, error: err } : asBoard();
});

// O que uma partida contra a IA terminada paga (igual a `ensureRewards` do servidor) e a contagem dela nas missões.
export interface LocalMatch { won: boolean; rounds: number; steps: number; general: string; tactic: number; summon: number; equip: number }
export const payLocalMatch = async (m: LocalMatch, p: { level: number; xp: number; coroas: number }): Promise<RewardInfo> => {
  let reward: ReturnType<typeof withDaily>['reward'] = rewardFor({ won: m.won, vsBot: true, ending: 'general', rounds: m.rounds, steps: m.steps });
  if (reward.reason !== 'too_short') {
    const day = dayKey(Date.now()), saved = read<DailyState & { day?: string }>(DAILY_KEY, { bot_coroas: 0, first_win: false });
    const d = withDaily(reward, { won: m.won, vsBot: true }, saved.day === day ? saved : { bot_coroas: 0, first_win: false });
    reward = d.reward; write(DAILY_KEY, { bot_coroas: d.daily.bot_coroas, first_win: d.daily.first_win, day });
    await countMatch(store, playerId(), Date.now(), 0, { vsBot: true, ranked: false, won: m.won, general: m.general, tactic: m.tactic, summon: m.summon, equip: m.equip }, false);
  }
  const after = applyReward(p, reward);
  return { reason: reward.reason, xp: reward.xp, coroas: reward.coroas, ...(reward.first_win ? { first_win: reward.first_win } : {}), level: after.level, xp_after: after.xp, coroas_after: after.coroas, levels_gained: after.levelsGained };
};
