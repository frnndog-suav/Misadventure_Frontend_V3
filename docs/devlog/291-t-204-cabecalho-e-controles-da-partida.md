# 291 — T-204 — Cabeçalho e controles da partida

- **Data** 2026-12-08 · **Spec** v1.93, REQ-206, REQ-215, D-100 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Reorganizar o cabeçalho e os controles da tela da partida (REQ-206) e usar o ícone próprio de modificador no HUD (REQ-215).

## Decisões

D-100.

## O que mudou

- Relógio: painel digital dos pontos de ação e, ao lado, o menor da rodada; "Vez de {nome}" sai.
- Membros: sai do card do painel e vira acordeão (`<details>`) no cabeçalho.
- Cabeçalho em três colunas (início, relógio centralizado, ações).
- Modificadores: `ModifierIcon` com `value` e `detail`; coluna centralizada na vertical à esquerda.
- Inventário e Pasta TCG: grupo "Painéis do host" na coluna da direita.
- "Encerrar a vez": `position: fixed` no canto inferior direito.

## Arquivos

`src/features/party/PartySession.tsx`, `src/ui/ModifierIcon.tsx`, `src/ui/kit.css`, `src/index.css`; testes: `PartySession.test.tsx`, `TradeOffer.test.tsx`, `ModifierIcon.test.tsx`, `tests/e2e/party/hud.spec.ts`, `party-session.spec.ts`, `helper-presentation.spec.ts`.

## Como verificar

`npx vitest run src/features/party/PartySession.test.tsx src/ui`; e2e: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/hud.spec.ts`; no dev, `/grupo/party-os-teimosos`.

## Problemas

- O `.env.development.local` desliga o MSW, então o e2e só funciona com `VITE_USE_MOCKS=true` no ambiente.
- 3 e2e de `tests/e2e/party/party-session.spec.ts` (REQ-118, REQ-30 "partida preparada", REQ-75) e 1 de `new-game.spec.ts` (REQ-29) já falhavam antes da tarefa, com o mesmo erro com e sem a mudança.

## Checks

Unitários de `PartySession`, `TradeOffer` e `src/ui` verdes; e2e de `hud`, `helper-presentation`, `solo-layout` e `table` verdes; typecheck, lint, format e guarda verdes.

## Commit sugerido

`feat/t-204 match header and controls`
