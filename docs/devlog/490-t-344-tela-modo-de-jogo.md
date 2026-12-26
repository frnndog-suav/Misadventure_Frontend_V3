# 490 — Tela Modo de jogo

2026-12-26 · FEAT-48 · T-344 · SPEC 2.160 → 2.161 · CONTRATO 1.159 (sem mudança) · status: aguardando revisão

## Objetivo

Criar a rota `/jogar` (REQ-314) com a ordem da campanha (REQ-315) e trocar "Novo jogo" por "Jogar" na inicial.

## Decisões

Estão na D-180. Para quem continua: **`/jogar/campanha` ainda não existe**. A T-345 cria a rota, e só então o "Novo jogo" volta a ser alcançável pela interface. `GameHeader` é o cabeçalho que a tela da campanha reutiliza.

## Passos

1. Testes em `src/features/play/GameMode.test.tsx` e `tests/e2e/app/game-mode.spec.ts`, vermelhos por falta da tela.
2. Componentes e CSS em `src/features/play/`; rota e link em `src/App.tsx`.
3. Testes que partiam de "Novo jogo" ajustados. Os e2e de `party` abrem `/novo` direto até a T-345.
4. `npm run format`, checks e captura de tela em 1280×720.

## Arquivos

- Novos: `src/features/play/{GameMode,CampaignOrder,GameHeader}.tsx`, `play.css`, `GameMode.test.tsx`; `tests/e2e/app/game-mode.spec.ts`.
- Alterados: `src/App.tsx`, `src/App.test.tsx`, `src/features/home/SavedGames.test.tsx`, `tests/e2e/app/app.spec.ts`, `tests/e2e/party/{new-game,solo-layout}.spec.ts`.

## Como verificar

`npm run dev` com `VITE_USE_MOCKS=true`: na inicial, "Jogar" abre "Modo de jogo". Unitários: `npx vitest run src/features/play`, a partir de `D:\` maiúsculo.

## Problemas

- O `<output>` usado no teste para mostrar a rota tem o papel `status` e colidia com a área de status da tela. Virou `<span>`.
- O Playwright trata `aria-disabled` como desabilitado: clicar num "Em breve" pede `force: true`.

## Checks

- Guarda, tipos, lint, formatação e build de release (sem o laboratório): ok.
- Unitários afetados: 71 em 4 arquivos (tela, App e inicial) e 622 em 10 arquivos ligados a `App.tsx`.
- E2E: 47 passaram (`app`, `party/new-game` e `party/solo-layout`). A suíte inteira não rodou.

## Backend

Nenhum aviso: o contrato não mudou. A validação contra a API real é a T-347.

## Commit sugerido

`feat/t-344 game mode screen`
