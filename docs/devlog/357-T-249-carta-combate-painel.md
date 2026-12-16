# T-249 — Carta de combate no painel e no relatório

- ID: T-249 (REQ-253, D-134)
- FEAT: nenhuma
- Data: 2026-12-16
- Status: aguardando revisão
- Spec: v2.43 · Contrato: sem mudança

## Objetivo

Mostrar a carta de combate durante a partida, como a carta do evento aleatório já aparece. Durante o combate, a carta do encontro fica no painel sem desfechos. No relatório, ela aparece só com o desfecho que o backend decidiu.

## Decisões

- O `CombatPanel` mostra a carta `combat.card` com `FramedCard` na visão in-game, logo abaixo do cabeçalho e antes da ordem de combate.
- O `CombatReport` recebe `cards`, o catálogo carregado pelo `PartySession`. Ele mostra a carta quando `cards.get(result.cardId)` é uma `combatEvent`, com `combatResolution` igual à `resolution` do resultado.
- No chefe final, o `cardId` do resultado é a carta de Dimensão, então o relatório continua sem carta, como pede o REQ-253.
- O catálogo do MSW é uma cópia do backend e não tem a carta de combate comum dos fixtures. Para não inventar conteúdo do backend nem mexer em fixtures usados por outros testes, o relatório com carta ficou coberto só pelos unitários. O e2e cobre o painel e o chefe final.
- **Ajuste na grade da T-247:** na carta do painel, os nomes dos modificadores quebravam no meio ("Precisã/o"). A fonte da grade ficou 15% menor, e o nome não quebra mais: se ainda faltar espaço, ele termina em reticências. Conferi nas capturas de 1366×768 e 1920×1080.

## Arquivos

- `src/features/party/CombatPanel.tsx` e `src/features/party/PartySession.tsx`
- `src/ui/cards/CombatEventFace.css`
- `src/features/party/CombatPanel.test.tsx` (novo)
- `tests/e2e/party/combat-card.spec.ts` (novo)

## Checks

- Formatação, guarda de `src/`, tipos, lint e `test:build`: tudo verde.
- Unitários relacionados: 1027 de 1028 passam. A falha é a instabilidade de tempo de `EditorPage.test.tsx` (REQ-19, registrada na 356). O arquivo sozinho passa 55 de 55.
- E2e com `VITE_USE_MOCKS=true`: os 53 de combate e do grupo passam, e também os 6 de carta de combate (grupo e Editor).

## Backend

Nenhuma dependência.

## Commit sugerido

`feat/t-249 combat card in combat panel and report`
