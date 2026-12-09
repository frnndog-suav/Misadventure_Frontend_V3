# 313 — T-223: erros legíveis

**Data:** 2026-12-09 · **Spec:** v2.14 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-229: o detalhe do toast lista cada campo de `details.fields` com o nome em pt-BR; o campo do formulário mostra só a mensagem.

## O que foi feito
- `src/lab/editor/fieldPaths.ts` (novo): `fieldPathLabel` e `fieldIssueLines`.
- `src/lab/LabLayout.tsx`: `distinctDetail` junta a mensagem de `details` e as linhas dos campos.
- `src/lab/editor/formHelpers.tsx`: `errorText`/`describedBy` sem o prefixo do caminho.
- Testes: `fieldPaths.test.ts` (novo), `LabLayout.test.tsx`, `CardForm.test.tsx` (3 asserções que fixavam o caminho técnico), e2e `card-form.spec.ts`.

## Decisões
D-119.

## Como verificar
`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → Nova carta (Atributo) com 1 atributo salvo como rascunho.

## Problemas
- `.env.local` com `VITE_USE_MOCKS=false` faz o e2e falhar ("Servidor indisponível"); rodei com `VITE_USE_MOCKS=true` no ambiente.
- `REQ-194` (CardForm) estoura o `waitFor` de 1 s de forma intermitente na suíte inteira; passa isolado e já falhava antes das mudanças.

## Checks
format, lint, typecheck, unitários de `src/lab` e `src/api`, e2e `card-form` (REQ-21).

## Commit sugerido
`feat/t-223 readable server errors`
