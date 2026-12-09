# 314 — T-224: telas de criação divididas

**Data:** 2026-12-09 · **Spec:** v2.15 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-230: tela de criação/edição de qualquer tipo de carta dividida ao meio (campos à esquerda, frame fixo à direita) e prévia sempre visível, com textos provisórios no que falta.

## O que foi feito
- `src/lab/editor/cardFormValues.ts`: `previewInput` (formulário → com provisórios → sem listas incompletas, validando no `cardSchema`).
- `src/lab/editor/CardForm.tsx`: a prévia usa `previewInput(values)`; Salvar/Publicar seguem em `toInput`.
- `src/lab/editor/EditorPage.css`: `.lab-card-detail` em duas colunas iguais; empilha abaixo de 60rem.
- Testes: `CardForm.test.tsx` (REQ-230; o teste de aviso do REQ-224 foi substituído), e2e `card-form.spec.ts`.

## Decisões
D-120.

## Como verificar
`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Nova carta (Item): a prévia mostra "Sem título" e passa a "Poção Nova" ao digitar o nome.

## Problemas
- O servidor da 5173 usa `.env.local` com `VITE_USE_MOCKS=false`; o e2e rodou num servidor à parte com mocks ligados.
- O e2e REQ-192 (390px) exige a prévia abaixo do formulário; mantive o empilhamento abaixo de 60rem.

## Checks
format, lint, typecheck, guarda, unitários de `src/lab/editor`, e2e `card-form` e `card-form-review`.
