# 188 — T-146 Cliente e MSW das imagens (FEAT-35)

- **Data** 2026-12-01 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.47 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 187 · REQ-155 a REQ-159 · D-79

## Objetivo

Camada de cliente e MSW da FEAT-35 (imagens do conteúdo), sem tela: tipos e validação do contrato, hooks do editor e fixtures/handlers dos cenários. As telas ficam para T-147 a T-151.

## Decisões

- **`artAssetId`/`imageUrl` com `default(null)`** em todas as variantes de `Card` (inclusive `zoneQuest`, que não usa `cardBase`) e em `AvatarOption` (`assetId`/`imageUrl`): conteúdo de antes da FEAT chega sem os campos e é lido como `null` (CONTRATO FEAT-35, "Altera"). Consequência: o tipo de saída (`Card`) passou a exigir os dois campos, então todas as fixtures de carta ganharam `artAssetId: null, imageUrl: null`.
- **`CardInput`** perde `imageUrl` (só existe na resposta) e ganha `artAssetId?: string | null`.
- **`collectionExportSchema`**: `formatVersion` 1 ou 2; `assets` opcional, sem default, para o arquivo exportado sair como veio (D-40). Antes, `formatVersion: 2` era recusado; o teste existente passou a usar `3`.
- **Upload**: `postForm` em `src/api/http.ts` (`FormData`, sem `Content-Type` manual); `readResponse` extraído e compartilhado com `requestJson`.
- **Hooks de avatar** invalidam a chave `['editor']` e `['catalog','avatars']` (D-79). Os de imagem, só `['editor']`.
- **Erros** `ASSET_*`, `AVATAR_NOT_FOUND`, `IMPORT_TOO_LARGE`, `CONTENT_REFERENCED`, `CONTENT_IN_USE` chegam como `ApiError` com a `message` pronta; `CONTENT_INVALID`/`CONTENT_ID_TAKEN` de avatar como `ContentInvalidError`.
- **MSW**: tabela de cenários sem estado. Upload por nome do arquivo (`fake.png` → `ASSET_INVALID`, `big.png` → `ASSET_TOO_LARGE`); exclusão de imagem por id (`nope.png` → 404, `<red>` → `CONTENT_REFERENCED`); avatar por id (`test-avatar-a` é o avatar usado por um save: excluir ou renomear → `CONTENT_IN_USE`; `nope` → 404; `lia-2` → `CONTENT_INVALID`); PUT de carta com `artAssetId` `<red>` na `fixture.blade-of-dusk` → carta com arte, `nope.png` → `CONTENT_INVALID` em `artAssetId`; export da `fixture` agora na versão 2 com `assets`; import com `assets.0.base64 = "corrompido"` → `CONTENT_INVALID` em `assets.0`. O 413 do import fica por teste (`server.use`), sem handler padrão.
- **`CONTENT_IN_USE`** usa o texto da FEAT-31 ("Este conteúdo é usado por algum save e não pode ser apagado."), como o contrato manda.
- **Revisão (spec-reviewer)**: os ajustes acima (cenários de arte, export v2, import corrompido, texto do `CONTENT_IN_USE`, PUT de avatar por tabela) vieram dela. Fora de escopo: o 404 com laboratório desligado (os handlers de `/lab/content` nunca simulam isso).
- URLs das fixtures são caminhos `/test-assets/…` (marcadores); os SVGs de teste entram na T-147, quando a imagem for exibida.

## Passos e comandos

```
# no Windows, rode o vitest com o drive em maiúscula (cd /D/Github/...)
npx vitest run src/api/editorAssets.test.tsx   # 28 testes
npx vitest run                                  # suíte inteira
npm run format && npm run lint && npm run typecheck
node .claude/hooks/client-guard.mjs --all
```

Problemas: (0) 7 arquivos de `src/lab/editor/` já estavam fora do Prettier antes desta tarefa (fim de linha); não mexi. (1) o jsdom troca `FormData`/`File` por versões que o `fetch` do Node não serializa (`content-length mismatch`); o teste usa as do Node (`Response.formData()` e `node:buffer`). (2) `npm run format` regravou fim de linha de `src/lab/editor/*`; restaurados com `git checkout`, sem mudança de conteúdo.

## Arquivos

`src/api/catalog.ts`, `src/api/editor.ts`, `src/api/http.ts`, `src/api/editorAssets.test.tsx` (novo), `src/api/editor.test.tsx`, `mount.test.tsx`, `parties.test.tsx`, `preparation.test.tsx` (literais esperados), `src/mocks/editorFixtures.ts`, `catalogFixtures.ts`, `partyFixtures.ts`, `handlers.ts`.

## Como verificar

`npx vitest run src/api/editorAssets.test.tsx` (a partir de `/D/...`): 28 testes verdes. Suíte inteira verde.

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. A validação com a API real fica para a T-152.

## Commit sugerido

`feat/t-146 images client and msw`
