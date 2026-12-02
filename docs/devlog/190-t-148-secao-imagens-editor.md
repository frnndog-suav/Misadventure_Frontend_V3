# 190 — T-148 Seção "Imagens" no editor (FEAT-35)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.49 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 189 · REQ-156 · D-79

## Objetivo

Seção "Imagens" em `/lab/editor`: listar, enviar e excluir as imagens do backend (REQ-156).

## Decisões

- **`src/lab/editor/AssetsSection.tsx`** (novo), com os hooks da T-146 (`useEditorAssets`, `useUploadAsset`, `useDeleteAsset`). Fica no `EditorPage`, abaixo das coleções: as imagens são globais, não de uma coleção.
- Miniatura 64×64 (`object-fit: contain`, `pixelated`); KB = `Math.ceil(bytes / 1024)` (formatação, como diz o REQ).
- O campo de arquivo é limpo depois de cada escolha, para que o mesmo arquivo possa ser enviado de novo.
- Exclusão pelo `ConfirmDialog` do editor (REQ-19).
- Teste unitário: o `FormData`/`File` do jsdom não passa pelo `fetch` do Node; usa o mesmo ajuste de `src/api/editorAssets.test.tsx` (globais do Node).

## Passos e comandos

```
npx vitest run src/lab/editor          # 188
npx playwright test tests/e2e/editor   # 26 (config temporária na 5174, VITE_USE_MOCKS=true)
npm run typecheck && npm run lint && npm run format:check
node .claude/hooks/client-guard.mjs --all
npm run test:build
```

Mesmo problema do devlog 189: `.env.development.local` com `VITE_USE_MOCKS=false` e um `npm run dev` na 5173; e2e rodado com config temporária na 5174, apagada depois.

## Arquivos

`src/lab/editor/AssetsSection.tsx` (novo), `src/lab/editor/AssetsSection.test.tsx` (novo), `tests/e2e/editor/assets.spec.ts` (novo), `src/lab/editor/EditorPage.tsx`, `src/lab/editor/EditorPage.css`, `docs/SPEC-FRONTEND.md`.

## Como verificar

`/lab/editor` com MSW: seção "Imagens" com 2 imagens; enviar `big.png` → erro; excluir a 1ª → `CONTENT_REFERENCED`; excluir a 2ª → "Imagem excluída.".

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. Validação real na T-152.

## Commit sugerido

`feat/t-148 images section in editor`
