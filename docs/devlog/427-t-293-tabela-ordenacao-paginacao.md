# 427 — T-293: tabela, ordenação e paginação dos saves

**Data:** 2026-12-21 · **Tarefa:** T-293 · **REQs:** REQ-14, REQ-17, REQ-96, REQ-281, REQ-283 (ordem, página e tamanho)

## Objetivo

Trocar a lista de "Seus jogos" por uma tabela ordenável e paginada, com a consulta (ordem, página, tamanho) na URL. Filtros ficam para a T-294; a volta de `/grupo` com a mesma query, para a T-295.

## Decisões

- A vista (`sort`, `order`, `page`, `pageSize`) vive em `useSearchParams`; valor inválido vale o padrão. A URL omite o padrão do app (`savedAt`/`desc`).
- A consulta ao backend omite o padrão **do backend** por coluna (`asc` em `name`/`status`), para o pedido ser curto e previsível no MSW.
- Mudança aplicada = `setSearchParams` (nova entrada); página além do fim = `replace`, sem entrada.
- "Carregando jogos…" também quando `isPlaceholderData`; a tabela anterior continua.
- Linhas com fade de entrada (`useSpring`, imediato com movimento reduzido), como no `ListTable`.
- MSW: consultas exatas novas em `handlers.ts`; `partiesSecondPageFixture` (servidor de 12).

## Arquivos

`src/features/home/SavedGames.tsx`, `src/index.css`, `src/mocks/handlers.ts`, `src/mocks/partyFixtures.ts`; testes: `SavedGames.test.tsx`, `tests/e2e/app/app.spec.ts`, `tests/e2e/party/solo-layout.spec.ts`, `tests/e2e/party/party-session.spec.ts` (`listitem` → `row`).

## Como verificar

`npx vitest run src/features/home` (de `D:\`) e `VITE_USE_MOCKS=true npx playwright test tests/e2e/app`.

## Dependência do backend

Nenhuma nova; o aditivo FEAT-05 segue validado só na T-296.

## Commit sugerido

`feat/t-293 saves table sorting and pagination`
