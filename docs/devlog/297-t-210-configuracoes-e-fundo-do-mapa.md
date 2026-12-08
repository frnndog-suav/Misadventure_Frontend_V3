# 297 — T-210 — Configurações e fundo do mapa

- **Data** 2026-12-08 · **Spec** v1.99, REQ-209, D-106 · **Contrato** v1.77, FEAT-39 `acordado` (sem mudança) · **Status** aguardando revisão.

## Objetivo

Tela `/configuracoes` para escolher o fundo do mapa e, na partida, o fundo desfocado com paralaxe atrás das peças, com o MSW até a FEAT-39.

## Decisões

D-106 (spec): link na tela inicial e no Menu da partida; a escolha vai ao backend na hora; imagem enviada já é escolhida; fundo padrão do CSS quando não há URL ou ela quebra; paralaxe só no fundo (as peças não se movem, para a câmera do REQ-140 medir a posição real).

## Passos

1. Cliente: `src/api/preferences.ts` (`usePlayerPreferences`, `useMapBackgrounds`, `useSetMapBackground`, `useUploadMapBackground`) com validação `zod`.
2. MSW: `src/mocks/preferencesFixtures.ts` e handlers de `GET/PUT /player/preferences` e `GET/POST /player/map-backgrounds` (cenários do contrato: id desconhecido → `PREFERENCES_INVALID`, `fake.png` → `ASSET_INVALID`, `big.png` → `ASSET_TOO_LARGE`).
3. UI: `src/features/settings/Settings.tsx` (+css), rota em `App.tsx`, link "Configurações" na tela inicial e no Menu da partida; `src/features/party/MapStage.tsx` (+css) envolve a câmera em `PartyMap`.
4. Testes: `preferences.test.tsx`, `Settings.test.tsx`, `MapStage.test.tsx`, REQ-143 e REQ-209 em `PartySession.test.tsx`, `App.test.tsx` (nova ordem dos links) e e2e `tests/e2e/settings/`.

## Arquivos

Criados: `src/api/preferences.ts` (+test), `src/mocks/preferencesFixtures.ts`, `src/features/settings/{Settings.tsx,Settings.css,Settings.test.tsx}`, `src/features/party/{MapStage.tsx,MapStage.css,MapStage.test.tsx}`, `tests/e2e/settings/settings.spec.ts`.
Alterados: `src/App.tsx`, `src/App.test.tsx`, `src/mocks/handlers.ts`, `src/features/party/{PartyMap,PartySession}.tsx`, `PartySession.test.tsx`.

## Como verificar

- `VITE_USE_MOCKS=true VITE_API_URL= npm run dev` (drive maiúsculo; o `.env.development.local` do autor desliga os mocks).
- `npx vitest run src/api/preferences.test.tsx src/features/settings src/features/party/MapStage.test.tsx src/App.test.tsx`
- `VITE_USE_MOCKS=true VITE_API_URL= npx playwright test tests/e2e/settings`

## Problemas

- Primeira versão movia também a grade de peças na paralaxe: o e2e REQ-140 (centralizar em mim) media a posição durante a transição e falhou por 3 px. A paralaxe ficou só no fundo (D-106).
- Teste "enviar uma imagem" lia o rádio antes do `PUT` terminar; passou a esperar o estado marcado.
- No e2e, `check()` do Playwright confere o estado na hora; como a opção é controlada pelo backend, usa-se `click()` e depois a asserção.
- Falhas que já existiam antes da tarefa (conferidas com `git stash`): `party-session.spec.ts` REQ-118, REQ-30 e REQ-75 (texto "Força → pasta de TCG" com o rótulo da categoria colado) e `trade-combat-finish.spec.ts` REQ-134. Fora do escopo da T-210.
- `helper-presentation` e outros e2e estouram o tempo com muitos workers; passam com `--workers=2`.

## Checks

tsc, eslint, client-guard, prettier e `test:build` limpos; vitest: 1721 testes, o único vermelho (`Settings`, corrida do teste) corrigido e estável em 3 rodadas; e2e `settings`, `app`, `hud`, `table`, `solo-layout`, `party-session` ok, salvo as 4 falhas anteriores acima.

## Backend

Nenhuma dependência nova; validação contra o backend real na T-212 (FEAT-39/40).

## Commit sugerido

`feat/t-210 settings and map background`
