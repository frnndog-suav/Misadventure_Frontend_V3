# 202 — Cliente e MSW da FEAT-36

- **Data:** 2026-12-02 · **Spec:** 1.60 → 1.61 (REQ-166, REQ-169) · **Contrato:** sem mudança (v1.46, FEAT-36 `acordado`)

## Objetivo
A lista de cartas do editor (`GET /lab/content/collections/:collectionId/cards`) passa de `EditorCardSummary[]` para `EditorCard[]` e aceita os filtros novos da FEAT-36; as fixtures do MSW passam a ter cartas de todos os tipos, com e sem arte.

## Decisões
- `EditorCardFilters` ganha `rarity`, `hasArt`, `zoneType`, `slot`, `itemCategory`, `enemyType`, `enemyCategory`, `classRestriction`. A query sai na ordem do contrato (a mesma de `details.fields`); `hasArt` vai como `true`/`false`; valor vazio não vai.
- `EditorCardSummary` e o schema dele saem do código (o contrato diz que a rota deixa de usá-lo; não havia outro uso).
- Fixture `fixtureEditorListFixture` (substitui `fixtureCardSummariesFixture`): as cartas publicadas da `fixture` + o rascunho do deck legado, com a `blade-of-dusk` na arte `<red>`. Trade-off: a arte só existe na lista; o `GET` da carta continua sem arte para não mudar os cenários da FEAT-35 (salvar arte). Cobre todos os tipos fixos; `zoneQuest` entra só quando criada no editor (já era assim).
- MSW: `?rarity=mythic` responde o `400` "Valor de filtro desconhecido." (`unknownFilterValueFixture`); o handler não filtra (Princípio 3).
- Consumidores alinhados ao formato novo: `CardsSection.tsx` (rótulo com nome/título, tipo e situação, igual ao de antes) e `ClassForm.tsx` (sugestões de "Carta {n}").

## Arquivos
`src/api/editor.ts`, `src/api/editor.test.tsx`, `src/mocks/editorFixtures.ts`, `src/mocks/handlers.ts`, `src/lab/editor/CardsSection.tsx`, `src/lab/editor/ClassForm.tsx`; testes alinhados ao formato: `EditorPage.test.tsx`, `CardForm.test.tsx`, `ClassesSection.test.tsx`; `docs/SPEC-FRONTEND.md`.

## Verificação
- Red: 6 testes de `src/api/editor.test.tsx` falharam pela implementação ausente.
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.
- `vitest related` dos arquivos alterados: 43 arquivos, 1295 testes ok (1 falha de primeira no REQ-32, mock próprio no formato antigo, alinhado).
- e2e `editor` com `VITE_USE_MOCKS=true`: 32 passaram.

## Problemas
- O `.env.development.local` do autor desliga o MSW; sem `VITE_USE_MOCKS=true` na linha de comando, 31 dos 32 e2e falham (igual sem esta mudança).

## Backend
Contrato já `acordado`. Contra o backend real, o editor só lista cartas quando o backend devolver `EditorCard[]` nessa rota (FEAT-36). Validação no fim da FEAT (T-164).

## Commit sugerido
`feat/editor card list with full cards and new filters`
