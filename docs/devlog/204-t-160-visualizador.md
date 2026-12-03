# 204 — Visualizador

- **Data:** 2026-12-02 · **Spec:** 1.62 → 1.63 (REQ-167) · **Contrato:** sem mudança (v1.46)

## Objetivo
O painel à direita da mesa mostra a coleção, a carta sob o ponteiro (ou com foco) e a carta fixada por clique, com os links de edição.

## Decisões
- `CardViewer.tsx`: sem coleção "Escolha uma coleção."; com carta, `FullCard` + situação + `card.id` + "Editar carta"; senão nome, id, descrição, "{p} publicadas · {r} rascunhos", contagens e "Editar coleção" (substitui o `CollectionPanel` da T-157).
- `CardTable.tsx`: props `pinnedId`, `onPin`, `onPreview`; clique = gesto com menos de 3 px; clique no fundo e Esc na mesa soltam; `aria-pressed` na carta; ponteiro e foco chamam `onPreview`.
- Estado (fixada e mostrada) em `CollectionsSection`; trocar de coleção solta; a carta mostrada só vale se for da coleção escolhida.
- `statusLabels` passou para `editorPaths.ts` (ESLint `only-export-components`).

## Arquivos
Novos: `src/lab/editor/CardViewer.tsx`, `CardViewer.test.tsx`, `tests/e2e/editor/card-viewer.spec.ts`. Alterados: `CardTable.tsx`, `CardTable.test.tsx`, `CardsSection.tsx`, `CollectionsSection.tsx`, `editorPaths.ts`; `docs/SPEC-FRONTEND.md`.

## Verificação
- Red: `CardViewer.test.tsx` (módulo ausente) e os 2 testes novos de `CardTable` falharam antes da implementação.
- `vitest run src/lab/editor`: 11 arquivos, 240 testes ok. e2e `editor` com `VITE_USE_MOCKS=true`: 34 ok (o `.env.local` desliga o MSW; sem a variável, os e2e falham).
- O e2e precisou de ajuste: o canto da mesa tem os botões de zoom e as cartas cobrem os cantos; o teste afasta o zoom antes de clicar no fundo e fixa a carta antes de "Editar carta".
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.

## Backend
Nenhuma dependência nova. Contra o backend real, na T-164.

## Commit sugerido
`feat/editor viewer with hover and pinned card`
