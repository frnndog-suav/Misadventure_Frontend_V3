# 205 — Ampliar a carta

- **Data:** 2026-12-03 · **Spec:** 1.63 → 1.64 (REQ-168) · **Contrato:** sem mudança (v1.46)

## Objetivo
Botão direito (ou Shift+F10 / tecla de menu) numa carta da mesa mostra a arte ampliada sobre toda a mesa; Esc, clique ou botão direito fecham.

## Decisões
- `CardTable.tsx`: `onContextMenu` na carta impede o menu e abre o diálogo "Carta ampliada: {nome}"; teclado por `ContextMenu` ou `Shift+F10`.
- O diálogo fica fora do viewport (irmão dele em `.card-table`): Esc, clique e ponteiro nele não chegam à mesa, então o Esc não solta a carta fixada nem inicia pan.
- Arte por `RemoteImage` com a arte padrão "?" como substituto (D-79); `object-fit: contain` no tamanho da mesa = maior tamanho sem cortar.
- Ao fechar, o foco volta ao elemento que abriu.

## Arquivos
Novo: `tests/e2e/editor/card-enlarge.spec.ts`. Alterados: `src/lab/editor/CardTable.tsx`, `CardTable.test.tsx`, `EditorPage.css`; `docs/SPEC-FRONTEND.md`.

## Verificação
- Red: os 7 testes novos de `CardTable` falharam antes da implementação.
- `vitest related CardTable.tsx`: 6 arquivos, 216 testes ok. e2e `editor` com `VITE_USE_MOCKS=true`: 35 ok (o `.env.development.local` desliga o MSW).
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.

## Backend
Nenhuma dependência nova. Contra o backend real, na T-164.

## Commit sugerido
`feat/editor enlarge card art on right click`
