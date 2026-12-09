# 308 — T-219: tabela de listas

**Data:** 2026-12-09 · **Spec:** v2.09 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-225 (parte 1): Habilidades e Efeitos do formulário da carta em tabela, com "Ver", "Editar", "Remover" (com confirmação) e reordenação pela alça.

## O que foi feito
- `src/ui/ListTable.tsx` (+ regras em `kit.css`): tabela genérica com dnd-kit, popover de remoção e entrada animada da linha.
- `src/lab/editor/GuidedList.tsx`: usa a `ListTable`; prop `columns`; modal "Ver" só de leitura; "?" de como importar; "Subir" e "Descer" removidos.
- `src/lab/editor/CardForm.tsx`: colunas de Habilidades e Efeitos; `effectPartText` compartilhado com o resumo do efeito.
- Testes: `ListTable.test.tsx` (novo), `CardForm.test.tsx` (listitem → row, novos REQ-225), e2e `card-rules.spec.ts` (remoção com confirmação e reordenação por teclado).

## Decisões
D-114.

## Problemas
- O `.env.development.local` do autor desliga o MSW; os e2e rodaram com `VITE_USE_MOCKS=true` no ambiente do processo.
- Na máquina o `npx vitest` pelo Git Bash falha ("failed to find the current suite"); pelo PowerShell funciona.
- O teclado do dnd-kit no Playwright precisa de pausas entre Espaço e seta (a medição das linhas é assíncrona).

## Checks
format, lint, typecheck, `CardForm.test.tsx` e `ListTable.test.tsx`, e2e `card-rules.spec.ts`.

## Commit sugerido
`feat/t-219 list table for abilities and effects`
