# T-247 — Corpo da carta de combate no layout do evento

- ID: T-247 (REQ-252, D-133)
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (aprovada pelo autor em 2026-12-15)
- Spec: v2.40 · Contrato: sem mudança

## Objetivo

A carta `combatEvent` na moldura PSX passa a ter o corpo sobre a arte, como o evento aleatório. Ela não tem mais caixa de texto nem faixa rolante. A ordem é ambientação, um bloco por inimigo, limiar de fuga ou "Sem fuga", e os blocos "Coisa boa" e "Coisa ruim".

## Decisões

- `CombatEventFace` (`src/ui/cards/`) é o corpo novo. O `FramedCard` passa a usá-lo como `body` da `combatEvent` e recebe `combatResolution` (`victory`, `defeat` ou `escaped`).
- Para não duplicar código, o `OutcomeBlock` e a entrada em cascata (`EventFaceBlocks`) agora são exportados pelo `RandomEventFace`. O `AbilityBlockView` é exportado pelo `CardFrame`.
- O bloco do inimigo mostra o título "{n}× Nome", a grade de duas colunas com os 7 modificadores (`ModifierIcon`, termo com destaque e valor) e o Vigor, com o ícone de recurso, quando ele não é nulo. As habilidades usam o mesmo bloco da caixa de texto.
- Em `cardFace`, a `combatEvent` ficou só com título, subtítulo e arte. O `enemyStats` e a `modifierOrder` foram removidos, porque só eram usados pela faixa.
- Nenhum painel mostra a carta de combate durante o jogo, porque o `CombatPanel` não usa a face. Por isso, a visão in-game está coberta só por testes unitários. Ligar a carta ao painel ficou fora do escopo.

## Arquivos

- `src/ui/cards/CombatEventFace.tsx`, `.css` e `.test.tsx` (novos)
- `src/ui/cards/FramedCard.tsx`, `RandomEventFace.tsx`, `cardFace.ts` e `cardFace.test.ts`
- `src/ui/CardFrame.tsx` (export)
- `tests/e2e/editor/combat-card.spec.ts` (novo)

## Checks

- Formatação, guarda de `src/`, tipos, lint e `test:build`: tudo verde.
- Unitários relacionados: 1148 passam. As 2 falhas de `src/lab/LabHub.test.tsx` (REQ-179) já aconteciam no commit `5a63179`, antes da tarefa.
- E2e com `VITE_USE_MOCKS=true`: 19 passam, entre eles o novo nas duas resoluções, o do evento aleatório no grupo e o das regras no editor. O `.env.development.local` do autor desliga o MSW, então sem a variável os e2e esperam o backend real em `localhost:3333`.

## Commit sugerido

`feat/t-247 combat event card body in event layout`
