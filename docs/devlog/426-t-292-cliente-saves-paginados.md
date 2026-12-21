# 426 — T-292: cliente da lista paginada de saves

**Data:** 2026-12-21 · **Tarefa:** T-292 · **REQs:** REQ-14, REQ-46, REQ-281, REQ-282 (parte de cliente)

## Objetivo

Fazer `GET /parties` devolver sempre `PartyPage` no cliente (CONTRATO v1.118, aditivo FEAT-05), sem mudar a tela de "Seus jogos" (T-293 a T-295).

## Decisões

- `useParties(query = {})` monta a URL com os campos preenchidos, em ordem fixa (`q, character, status, savedFrom, savedTo, sort, order, page, pageSize`); campo ausente ou vazio não vai. Chave `['parties', 'list', query]`, então `partiesKey` continua invalidando tudo.
- `placeholderData: keepPreviousData`: a página anterior fica visível (`isPlaceholderData`) enquanto a nova chega.
- `400 PARTY_QUERY_INVALID` vira `PartyQueryInvalidError` (com `fields` validados), no padrão de `PartyInvalidError`.
- MSW: páginas prontas por consulta exata (`""` → página 1 de 10; `?pageSize=50` → pageSize 50). Qualquer outra consulta devolve o 400 de fixture. Nenhum filtro nem ordenação no mock (Constituição 3, D-156); as T-293 a T-295 acrescentam as consultas que usarem.
- `SavedGames` e `GrantSection` só leem `data.items`; a Doação pede `pageSize=50`. A tabela e os filtros ficam para a T-293 e a T-294.

## Arquivos

`src/api/parties.ts`, `src/mocks/partyFixtures.ts`, `src/mocks/handlers.ts`, `src/features/home/SavedGames.tsx`, `src/lab/GrantSection.tsx`; testes: `src/api/parties.test.tsx`, `src/api/dimensionCompletion.test.ts`, `src/features/home/SavedGames.test.tsx`, `src/lab/GrantSection.test.tsx`, `tests/e2e/lab/lab.spec.ts`.

## Como verificar

`npx vitest related --run src/api/parties.ts` (de `D:\`) e `VITE_USE_MOCKS=true npx playwright test tests/e2e/lab/lab.spec.ts -g "REQ-46"`.

## Checks

typecheck, lint, guarda, `format:check`, 52 arquivos de teste afetados e e2e `app`, `party` e Doação verdes.

## Dependência do backend

O backend ainda não implementou o aditivo; a T-296 valida contra a API real.

## Commit sugerido

`feat/t-292 paginated saves client and msw pages`
