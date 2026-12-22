// CHAVE ÚNICA do online (decisão do dono, rodada 28: jogo sem conta e sem servidor por enquanto).
// false: ninguém faz login, o jogo abre direto no menu e tudo (perfil, cartas, coroas, missões) fica no aparelho; Online e Ranking somem da vila.
// Para religar: troque `false` por `true` (com VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY do projeto novo). Roteiro em docs/modo-sem-conta.md.
// `VITE_ONLINE=1` no build liga só naquele build (testes com tests/mock-supabase.ts).
export const ONLINE_ENABLED: boolean = false || (import.meta as any).env?.VITE_ONLINE === '1';
