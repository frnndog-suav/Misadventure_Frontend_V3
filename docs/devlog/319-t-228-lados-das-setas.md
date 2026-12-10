# 319 — T-228 (parte 2): lados das setas no cliente e no editor

**Data:** 2026-12-09 · **Spec:** v2.20 · **Contrato:** v1.84 (`acordado`)

## Objetivo
D-117 (1), D-124: gravar e mostrar os lados das setas de conexão (`ZoneCard.arrowSides`), com MSW.

## O que foi feito
- `src/api/catalog.ts`: `arrowSides` obrigatório no `zoneCardSchema`; `directionSchema` e `Direction` passam a ser definidos aqui e reexportados por `parties.ts` (evita importação circular).
- `src/mocks/catalogFixtures.ts`: `arrowSides` nas quatro zonas e na Vila do Retorno (2 setas, `straight`, para ficar coerente).
- `src/ui/cards/cardFace.ts`: `arrowsOf` lê só os lados gravados.
- `src/lab/editor/cardFormValues.ts` e `CardForm.tsx`: `ZoneForm.arrowSides` (sai o estado local de posições); ordem fixa norte, leste, sul, oeste; Zona Urbana grava os quatro; quantidade e forma derivam dos lados.
- Testes: `cardFace.test.ts`, `catalog.test.tsx`, `CardForm.test.tsx` (lados voltam marcados, ordem do corpo) e e2e `card-form.spec.ts`.

## Decisões
- D-124: o desenho vem só de `arrowSides`; o frontend continua enviando `arrowLayout` derivado, como o contrato manda.

## Como verificar
`npm run dev` (mocks), `/lab/editor`, coleção de teste, abrir "Curva de Pedra": Norte e Leste marcados; marcar Oeste e salvar: o corpo leva `arrowSides: ["north","east","west"]`.

## Dependência do backend
Validação real após `implementado (BE)` do aditivo (CONTRATO v1.84).

## Commit sugerido
`feat/t-228 arrow sides saved and shown`
