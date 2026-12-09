# 312 — T-222: frame e ícones de ajuda

**Data:** 2026-12-09 · **Spec:** v2.13 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-228 (segunda revisão do autor de 2026-12-09, pontos 3, 4, 7, 8, 9 e 14): "?" com a imagem em todo o Editor, letreiro sem troca de fonte, texto da carta do topo com rolagem, mesa só com borda e arte, arte padrão do atributo sem arte.

## O que foi feito
- Planejamento da revisão: REQ-228 a REQ-234, D-117 e T-222 a T-228 na spec (v2.12). Imagens da pasta `FIXES/` movidas para `docs/visual-references/correcoes-editor-2026-12-09/`; a pasta foi apagada.
- `src/lab/editor/EditorPage.css`: `.lab-editor button.help-badge` sem padding, borda e fundo.
- `src/ui/CardFrame.tsx`: cópia do letreiro com a mesma tag; prop `standardArt` (fundo e ícones centralizados); frame compacto sem cabeçalho.
- `src/ui/CardFrame.css`: `.ma-scroll-area` com `justify-content: flex-start`; estilos `.ma-standard-art`.
- `src/ui/cards/cardFace.ts`: `standardArt` nas cartas de atributo sem `imageUrl`.
- `vitest.config.ts`: `EditorPage.css` lido com `?raw`.
- Testes: `CardFrame.test.tsx`, `cardFace.test.ts`, `EditorPage.css.test.ts` (novo), `CardTable.test.tsx`; e2e `card-table.spec.ts`.

## Decisões
D-117, D-118.

## Como verificar
`npm run dev` com mocks → `/lab/editor?colecao=fixture`.

## Problemas
- O Vitest segue falhando no Git Bash ("failed to find the current suite"); rodar pelo PowerShell.

## Checks
format, lint, typecheck, client-guard, unitários relacionados (1005 verdes), `test:build` (REQ-05 ok), e2e `editor`.

## Commit sugerido
`feat/t-222 card frame and help icons in editor`
