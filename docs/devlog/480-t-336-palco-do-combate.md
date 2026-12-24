# 480 — T-336 — Palco do combate e convite

**Data:** 2026-12-24 · **Etapa:** T-336 (REQ-311; D-174) · SPEC 2.149 · **Status:** aguardando revisão

## Objetivo

Ponto 7 da pasta `FIXES/`: o convite aparecia sobre o mapa, sem a carta, e o painel de combate era uma coluna única que empurrava as ações para baixo da dobra.

## O que mudou

- `src/api/combat.ts`: `card` opcional em `roster`, `invite` e `order` (aditivo T-336 da FEAT-22).
- `CombatRecruitment.tsx`: `CombatRecruitmentStage`, a carta com a decisão ao lado.
- `CombatPanel.tsx`: carta à esquerda; à direita, turno, ordem, "Aliados" e "Inimigos" com barra de vida e as ações.
- `PartySession.tsx`: a decisão com carta ocupa o palco no lugar do mapa.
- `index.css`: bloco `.combat-stage`.
- MSW: `card` nas três decisões e o cenário `party-combat-crowd` (3 aliados, 3 inimigos, um efeito e uma habilidade).

## Decisões

D-174 (spec).

## Problemas

- A carta numa coluna estreita quebrava o nome do inimigo letra a letra (achado na captura de tela): voltou aos 22rem, com `zoom`.
- Em 1280×720 as ações ficavam cortadas: barra de vida no rodapé da linha e campos da habilidade em linha. O primeiro cenário tinha só um aliado e escondia parte do problema (achado na revisão): com 3 aliados e um efeito faltavam 54px, resolvidos com menos recuo lateral nos botões.
- A carta e um inimigo podem ter o mesmo nome acessível: nos testes, a carta é localizada por `.detail-card`.
- `npx vitest` pelo Git Bash falha ("failed to find the current suite"); pelo PowerShell em `D:\` roda.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev`, depois `/grupo/fixture.group-combat-invite`, `/grupo/fixture.group-combat-roster` e `/grupo/party-combat-crowd`.

## Checks

- Guarda, tipos, lint, formatação e `npm run test:build`: passaram.
- Unitários (`src/api`, `features`, `mocks`, `ui`): 1729 passaram, 1 ignorado.
- E2E de `party` e `app`: 201 de 201.

## Backend

Aditivo T-336 da FEAT-22 `implementado (BE)`. Falta validar os cinco cenários na API real com o MSW desligado.

## Commit sugerido

`feat/t-336 combat stage with revealed card`
