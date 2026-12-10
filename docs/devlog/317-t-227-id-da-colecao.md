# 317 — T-227: id da coleção

**Data:** 2026-12-09 · **Spec:** v2.18 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-234: o id da coleção aparece ao lado do nome, menor e monoespaçado, no seletor, no painel e no cabeçalho; "Copiar id" no painel e no cabeçalho.

## O que foi feito
- `src/lab/editor/CopyIdButton.tsx` (novo): "Copiar id" com `navigator.clipboard` e status.
- `CollectionPicker.tsx` / `EditorPicker.tsx`: rótulo da opção passa a aceitar `ReactNode` e traz o id em `<code>`.
- `CardViewer.tsx` (painel) e `CollectionPage.tsx` (cabeçalho): id e "Copiar id".
- `EditorPage.css`: classe `.editor-id`.
- Testes: `CollectionsSection`, `CardViewer`, `CollectionTools` (REQ-234); nome acessível das opções atualizado em `EditorPage.test.tsx` e e2e `collections-bar.spec.ts`.

## Decisões
D-123 (leitura de "painel" = visualizador da coleção).

## Como verificar
`VITE_USE_MOCKS=true npm run dev` → `/lab/editor` → campo Coleção (id depois das contagens) → escolher → painel à direita → "Copiar id"; "Editar coleção" → cabeçalho.

## Commit sugerido
`feat/t-227 collection id visible with copy`
