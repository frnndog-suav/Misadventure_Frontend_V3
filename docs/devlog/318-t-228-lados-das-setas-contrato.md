# 318 — T-228 (parte 1): lados das setas no contrato

**Data:** 2026-12-09 · **Spec:** v2.19 · **Contrato:** v1.83 (aditivo `proposto (FE)`)

## Objetivo
D-117 (1): gravar os lados escolhidos das setas de conexão. A tarefa depende do backend, então esta etapa só propõe o contrato e para.

## O que foi feito
- `docs/CONTRATO.md` v1.83: `ZoneCard.arrowSides: Direction[]`, `arrowLayout` passa a ser derivado, migração do conteúdo existente, cenários e glossário §2.10, linha no histórico.
- `docs/ROADMAP.md` v1.57: linha no histórico.
- Spec v2.19: T-228 segue `[ ]`, aguardando o retorno do backend.

## Decisões
- Reusar o tipo `Direction` da FEAT-06 em vez de criar outro.
- Frontend envia `arrowSides` e `arrowLayout`; o backend recusa incoerência (a alternativa, mandar só os lados, quebraria o schema atual).
- A migração reproduz a orientação que a prévia já usa, para o conteúdo existente não mudar.

## Pendente (depois do `/retorno-backend`)
Schema `src/api/catalog.ts`, fixtures do MSW, `cardFace.ts` (`arrowsOf`), `CardForm.tsx` (`ZoneArrows`) e `cardFormValues.ts`, com testes e e2e do Editor.

## Commit sugerido
`docs/t-228 contract proposal for arrow sides`
