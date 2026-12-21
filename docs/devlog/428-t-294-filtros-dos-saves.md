# 428 — T-294: filtros dos saves

**Data:** 2026-12-21 · **Tarefa:** T-294 · **REQs:** REQ-281 (vazio com filtro), REQ-282, REQ-283 (filtros)

## Objetivo

Acrescentar os filtros de "Seus jogos" acima da tabela, com a consulta na URL.

## Decisões

- `SavesView` ganha `q`, `character`, `status`, `from` e `to`, nos dias `AAAA-MM-DD`. Valor inválido vale o padrão.
- `TextFilter` guarda um rascunho local e aplica o texto aparado 300 ms depois da última tecla. Quando a URL muda por fora, o campo acompanha.
- `savedFrom` é a meia-noite local do dia; `savedTo` é a meia-noite local do dia seguinte. Os dois vão em ISO UTC.
- Cada filtro aplicado volta à página 1. "Limpar filtros" mantém a ordem e "Por página".
- MSW: `?q=Teimosos` e `?q=zzz`; qualquer outra consulta de filtro cai no 400 de fixture (usado no e2e das datas invertidas).

## Arquivos

`src/features/home/SavedGames.tsx`, `src/mocks/handlers.ts`; testes `SavedGames.test.tsx` e `tests/e2e/app/app.spec.ts`.

## Checks

Typecheck, lint, guarda e format verdes; 49 arquivos de teste afetados (1591 testes); e2e de `app` (21), do layout solo, da sessão do grupo e da Doação (15).

## Dependência do backend

Nenhuma nova. A validação contra o backend real fica na T-296.

## Commit sugerido

`feat/t-294 saves filters in url`
