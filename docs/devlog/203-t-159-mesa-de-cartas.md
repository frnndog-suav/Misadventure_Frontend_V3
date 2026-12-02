# 203 — Mesa de cartas

- **Data:** 2026-12-02 · **Spec:** 1.61 → 1.62 (REQ-166, D-81) · **Contrato:** sem mudança (v1.46)

## Objetivo
A lista de cartas em botões da aba "Coleções" vira uma mesa: as cartas do catálogo em miniatura, numa grade inicial, com arrasto, pan, zoom, teclado e arranjo guardado por coleção neste navegador.

## Decisões
- `tableLayout.ts` (puro): grade (`placeCards`), passos de zoom (`zoomStep`, múltiplos de 10% entre 25% e 200%), zoom em torno de um ponto (`zoomAround`) e leitura/gravação de `misadventures.editor.table.{collectionId}` validada como `unknown` (inválido = padrão; posição inválida é descartada uma a uma; zoom fora do limite é ajustado).
- `CardTable.tsx`: vista com `transform: translate() scale()`; cada carta é um `div role="button"` focável com o nome do REQ, dentro de `ul` "Cartas" (os testes que já localizavam a lista seguem); a carta do catálogo fica num invólucro `inert` + `aria-hidden` a 50%.
- Arrasto/pan por Pointer Events (D-81); a captura do ponteiro fica na própria carta para o duplo clique chegar a ela. Ctrl + roda com ouvinte não passivo para impedir o zoom da página.
- Posições: calculadas a cada render (posições guardadas + grade) e gravadas como estão na tela; só a lista sem filtro descarta posições de cartas ausentes.
- Abrir a carta: duplo clique ou Enter (clique simples fica para a fixação da T-160). Testes de REQ-20, 21, 23, 24, 31, 32, 49, 91, 97 e e2e de `card-form`/`cards` passaram de clique para duplo clique.
- Mesa sem coleção: "Escolha uma coleção para ver as cartas.".
- Tentativa descartada: converter a rolagem da vista (ao focar carta fora da tela) em pan quebrava o clique do Playwright em cartas fora da vista; a rolagem fica como está e não é guardada.

## Arquivos
Novos: `src/lab/editor/tableLayout.ts`, `tableLayout.test.ts`, `CardTable.tsx`, `CardTable.test.tsx`, `tests/e2e/editor/card-table.spec.ts`. Alterados: `CardsSection.tsx`, `CollectionsSection.tsx`, `EditorPage.css`, `EditorPage.test.tsx`, `CardForm.test.tsx`, `ClassesSection.test.tsx`, `CollectionTools.test.tsx`, `tests/e2e/editor/{helpers,cards,card-form}.spec.ts`; `docs/SPEC-FRONTEND.md`.

## Verificação
- Red: `tableLayout.test.ts` falhou pelo módulo ausente. Os testes do componente foram escritos logo depois do primeiro rascunho dele (desvio do TDD estrito).
- `vitest run src/lab/editor`: 10 arquivos, 235 testes ok. e2e `editor` com `VITE_USE_MOCKS=true`: 33 ok.
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.

## Problemas
- ESLint `react-hooks/set-state-in-effect` na primeira versão (posições gravadas por `setState` num efeito): virou cálculo no render.

## Backend
Nenhuma dependência nova. Contra o backend real, na T-164.

## Commit sugerido
`feat/editor card table with drag, pan and zoom`
