# 191 — T-149 Arte no formulário de carta (FEAT-35)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.50 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 190 · REQ-157 · D-79

## Objetivo

Campo "Arte" no formulário de qualquer tipo de carta (REQ-157): escolher uma imagem do REQ-156 ou "Sem arte", enviar `artAssetId` e ver a arte na pré-visualização.

## Decisões

- `CardForm` (valores) = campos do tipo (`TypeForm`) + `artAssetId: string` (`''` = "Sem arte"). `emptyForm`, `formFromCard` e `toInput` envolvem as versões por tipo; os componentes de cada tipo recebem `setType`, que preserva a arte.
- O corpo sempre leva `artAssetId` (`null` sem arte); nunca `imageUrl`. Os testes de corpo do REQ-21/31/83 passaram a esperar `artAssetId: null` (exigência do REQ-157, não ajuste para passar).
- Campo logo abaixo de "Situação", com a miniatura 64×64 (`alt="Miniatura de {id}"`). A pré-visualização monta a carta com `imageUrl` = `url` da imagem escolhida; sem arte, o texto "Sem arte" acima da moldura pendente.
- e2e: as URLs das fixtures (`/test-assets/…`) não existem no servidor de dev, e `page.route` quebra o service worker do MSW; o e2e confere a `src` da miniatura e o texto "Sem arte", e o unitário confere a `src` na pré-visualização.

## Passos e comandos

```
npx vitest run src/lab/editor          # 191
npx playwright test tests/e2e/editor   # 27 (config temporária na 5174, --bypass-lock, VITE_USE_MOCKS=true)
npm run typecheck && npm run lint && npm run format:check
node .claude/hooks/client-guard.mjs --all
npm run test:build
```

## Arquivos

`src/lab/editor/cardFormValues.ts`, `src/lab/editor/CardForm.tsx`, `src/lab/editor/CardForm.test.tsx`, `tests/e2e/editor/card-form.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Como verificar

`/lab/editor` com MSW → Coleção de Teste → Lâmina do Crepúsculo: "Arte" em "Sem arte"; escolher a 1ª imagem → miniatura, "Sem arte" some da pré-visualização; "Salvar rascunho" → "Carta salva." e a arte continua escolhida.

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. Validação real na T-152.

## Commit sugerido

`feat/t-149 card art field in editor`
