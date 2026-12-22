# 458 — T-321: popover de objetivos da coleção

2026-12-22 · FEAT-19 · T-321 · REQ-301 · D-166, D-167 · SPEC 2.126 · CONTRATO 1.134 · ROADMAP 1.98

## Objetivo

Trocar o modal "Objetivo" por um popover "Objetivos" que mostra `Party.objectives` como o backend manda (auditoria no 457).

## Decisões

D-167: textos, detalhe só no passo atual, mensagens sem dados e moldura neutra até a arte do autor chegar.

## Passos

1. Testes primeiro: schema, tela e e2e, falhando por falta de implementação.
2. `partyObjectivesSchema` em `src/api/parties.ts`: passos em união discriminada; `objectives` opcional.
3. `src/features/party/Objectives.tsx` dentro do `Popover` existente. Saíram o modal e o componente `DimensionCompletion`. Os ids dos itens entraram em `cardIdsOf`, para os nomes virem do catálogo.
4. Fixtures prontas por cenário, com uma entrada por membro.

## Arquivos

- Código: `src/api/parties.ts`, `src/features/party/Objectives.tsx` (novo), `src/features/party/PartySession.tsx`, `src/index.css`.
- MSW: `partyFixtures.ts`, `dimensionCompletionFixtures.ts`, `groupCombatFixtures.ts`, `collectionCirculationFixtures.ts`.
- Testes: `src/api/dimensionCompletion.test.ts`, `src/features/party/PartySession.test.tsx`, `tests/e2e/party/hud.spec.ts`, `tests/e2e/party/party-session.spec.ts`.

## Como verificar

`$env:VITE_USE_MOCKS='true'; npm run dev` e abrir "Objetivos" em `/grupo/party-conclusao`, `/grupo/party-chefe-final`, `/grupo/party-dimensao-concluida` e `/grupo/fixture.party-with-3-helpers`.

## Problemas

- A revisão achou que grupos com ajudantes herdavam a contagem só da Lia. Corrigido nas fixtures, com teste.
- Três e2e já falhavam no commit `cc6050a`, sem esta tarefa: `editor/collections.spec.ts:135` (não espera a aba "Habilidades") e `party/solo-layout.spec.ts:34` nas duas resoluções (foco no rádio "Ladino"). Não corrigidos: fora do escopo.
- Com a suíte inteira em paralelo, alguns testes falham de forma intermitente e passam isolados.

## Checks

Guarda, tipos, lint, formatação e `npm run test:build`: ok. Vitest afetados: 1765 de 1766 em cada uma das duas rodadas; a falha mudou de teste (`EditorPage`, `CardForm`) e ambos os arquivos passam isolados. E2E: suíte inteira antes do ajuste das fixtures, 361 de 367; depois, `party` e `app`, 168 de 171. Restam só as três falhas antigas acima: as outras passaram ao repetir.

## Backend

Aviso de backend dado: entregar `Party.objectives` e validar. O MSW não guarda estado; a persistência só se prova contra o backend real.

## Commit sugerido

`feat/t-321 collection objectives popover`
