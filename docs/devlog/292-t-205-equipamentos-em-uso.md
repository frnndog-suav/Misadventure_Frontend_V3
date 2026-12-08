# 292 — T-205 — Equipamentos em uso

- **Data** 2026-12-08 · **Spec** v1.94, REQ-207, D-101 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Mostrar os equipamentos em uso do host numa silhueta com os 8 espaços, no lugar do antigo card de membros (REQ-207).

## Decisões

D-101 (o visualizador substitui a coluna do REQ-148, decisão do autor).

## O que mudou

- `EquipmentViewer`: 8 espaços em grade de silhueta, arte pela `imageUrl` (sem ela, o nome da categoria), popover com resumo e detalhe ampliado no frame PSX (botão direito, tecla de menu ou Shift+F10).
- `EquipmentRail`, `EquippedItem` e os glifos de equipamento saem de `PartySession`.
- `abilityLine` e `effectLine` exportadas de `cardFace.ts` para o resumo.

## Arquivos

`src/features/party/EquipmentViewer.tsx`, `src/features/party/PartySession.tsx`, `src/ui/cards/cardFace.ts`, `src/index.css`; testes: `EquipmentViewer.test.tsx`, `PartySession.test.tsx`, `tests/e2e/party/hud.spec.ts`.

## Como verificar

`npx vitest run src/features/party/EquipmentViewer.test.tsx src/features/party/PartySession.test.tsx`; e2e: `VITE_USE_MOCKS=true npx playwright test tests/e2e/party/hud.spec.ts`; no dev, `/grupo/party-os-teimosos`.

## Problemas

- As 3 falhas de `party-session.spec.ts` (REQ-118, REQ-30, REQ-75) registradas na 291 continuam, sem relação com a tarefa.

## Checks

Unitários de `src/features/party` e `src/ui` (651) verdes; e2e de `hud`, `solo-layout`, `table` e `helper-presentation` verdes; typecheck, lint, format, guarda e build verdes.

## Commit sugerido

`feat/t-205 equipment in use viewer`
