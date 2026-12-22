# Jogo sem conta e sem servidor (rodada 28)

**Decisão do dono:** por enquanto o jogo não tem nada online e ninguém precisa criar conta: abre, escolhe o idioma (só na primeira vez) e joga. O Supabase antigo não existe mais; quando ele quiser voltar com o online, recria a base.

## Uma chave só
`src/onlineSwitch.ts` → `ONLINE_ENABLED`. Com `false`:
- não há tela de login, de "bem-vindo de volta" nem de criar perfil; o nome começa "Comandante" e se troca tocando nele no menu;
- **Online** e **Ranking** somem da vila (os prédios ficam só no desenho); convite por link é ignorado;
- nenhuma chamada ao Supabase é feita (a biblioteca nem é baixada);
- perfil, coleção, decks, coroas e missões ficam no `localStorage` do aparelho. Limpar os dados do navegador apaga o progresso. Quem já jogava neste aparelho mantém a cópia local que tinha.

## O que o aparelho faz no lugar do servidor (`src/services/local.ts`)
- **Prêmio da partida contra a IA:** as mesmas regras de `src/engine/rewards.ts` (vitória 35 XP e 5 coroas, teto de 30 por dia, +30 na primeira vitória do dia, partida curta não paga). O tutorial não paga.
- **Missões:** as mesmas de `server/missions.ts`, guardadas em `pow.local.missions`. Coletar, trocar 1 por dia e o aviso "Missão completa" funcionam.
- **Boosters:** 150 coroas, sorteio e repetidas por `src/engine/boosters.ts`.
- Teste: `tests/local-mode.ts`. Como tudo está no aparelho, dá para trapacear; não importa enquanto ninguém joga contra ninguém.

## Para religar o online
1. Projeto Supabase: rodar `docs/supabase-novo-projeto.sql`; ligar os provedores de login e as URLs de retorno (`docs/online-setup.md`).
2. Trocar o endereço e a chave em `.env.production`, e o `PROJECT_REF` em `.github/workflows/deploy-game-server.yml` (hoje apontam para o projeto antigo, que não existe mais); publicar a função `game`; depois rodar `docs/supabase-online-14.sql`.
3. `ONLINE_ENABLED` = `true`. Decidir o que fazer com o progresso local (hoje ele não sobe para a conta nova).
4. Tirar o aviso "neste momento o jogo funciona sem conta" de `public/privacidade.html` e `public/privacy-en.html`.
5. O robô que evita a pausa do projeto grátis (`keepalive-supabase.yml`) só roda se estiver na `main`.

Para testar o online sem mexer na chave: build com `VITE_ONLINE=1` e o servidor de mentira (`tests/mock-supabase.ts`).
