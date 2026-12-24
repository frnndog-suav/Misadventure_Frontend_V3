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

Aditivo T-336 da FEAT-22 `validado` (CONTRATO v1.152). Veja a revisão abaixo.

## Commit sugerido

`feat/t-336 combat stage with revealed card`

## Revisão 2026-12-24 — validação na API real

Backend em `http://localhost:3335` (health 1.151), com o catálogo de teste que tem chefe final. Frontend com o MSW desligado:

```powershell
$env:VITE_USE_MOCKS='false'; $env:VITE_API_URL='http://localhost:3335'; npm run dev -- --strictPort
```

As campanhas foram percorridas na tela com um script do Playwright, em 1280×720. Os e2e de `party` não rodam nesse modo, porque dependem das fixtures do MSW.

| Cenário | Campanha | Resultado |
| --- | --- | --- |
| Elenco | `3a853f47-b519-4d6e-96d0-c2cf133ffbb6` | Passou: `roster`, "Lobos Uivantes", `combat: null`. |
| Convite | `fbc5e0c9-3c1b-45ab-a7bc-085ff7da6c29` | Passou: `card.title` igual a `cardTitle`; após aceitar, `combat.card` igual. |
| Desempate | `76872482-a808-47d7-bd82-4241e52ea083` | Passou: `order` com a mesma `card`. |
| Chefe final | `2d2a54be-0dba-434a-8dd0-834bca984c65` | Passou: `fixture.test-dimension`, "Guardião". |
| Decisão superada | `48e90cfe-8f08-44f1-b3e8-273718555b5b` | Passou (POST direto): 409 `combatDecisionExpired`; o GET antes e depois é idêntico. |

- No desempate com a ordem padrão, o Ajudante 1 venceu na própria resposta (`combat: null`), sem `combat.card` para comparar. A igualdade foi conferida nas campanhas 1 e 4, com a ordem "Lia → Ajudante 1".
- As campanhas 1 a 4 foram consumidas; a 5 continua com o convite pendente.

Achados fora do aditivo, sem correção nesta etapa:

- `PartyMap.tsx`: no popover da zona, `ZoneArt` e `ZonePopoverBody` são irmãos com a mesma `key`, e o React avisa no console.
- O título "Lobos Uivantes" aparece cortado no cabeçalho da carta, no palco; o título inteiro está na coluna da direita.

Commit sugerido: `docs/t-336 combat card on decisions validated against real backend`
