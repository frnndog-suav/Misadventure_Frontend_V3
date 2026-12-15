# T-243 — Ícones de recurso pela interface

- Data 2026-12-15
- REQ-248, D-126, D-129

## Objetivo

Trocar os símbolos ◉ ▲ ✦ e acrescentar os ícones de recurso no HUD, no evento aleatório, no combate, no mercado e no cofre, sem mudar textos nem nomes acessíveis.

## Passos

1. `ResourceIcon` com `inline` e `requirementResource` (`src/ui/resourceIcons.ts`); estilo `.resource-icon--inline` em `kit.css`.
2. HUD: faixa de status e relógio (`PartySession.tsx`). Evento: recibos, fuga, mínimos, resultado e requisitos (`RandomEventPanel.tsx`, `RandomEventFace.tsx`). Combate: `CombatPanel.tsx`. Mercado e cofre: `MarketPanel.tsx`, `PartySession.tsx`.
3. Testes: unitários em `ResourceIcon.test.tsx`; e2e novo `tests/e2e/party/resource-icons.spec.ts` (1280×720 e 2560×1440). O `hud.spec.ts` passou a esperar o tooltip do REQ-249 no Vigor.

## Decisões

Veja a D-129.

## Como verificar

`VITE_USE_MOCKS=true npx playwright test tests/e2e/party tests/e2e/editor` (o `.env.development.local` do autor desliga os mocks).

## Problemas

A primeira navegação a frio do e2e do HUD falhou uma vez; o teste agora espera o cabeçalho.

## Checks

Tipos, lint, formatação, guarda, 825 unitários de `party` e `ui`, 222 e2e de `party` e `editor` (o único ajuste foi o tooltip do HUD).

## Backend

Sem dependência.

## Commit sugerido

`feat/t-243 resource icons in hud, event, combat, market and vault`
