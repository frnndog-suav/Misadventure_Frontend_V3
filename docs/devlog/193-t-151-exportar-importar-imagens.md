# 193 — T-151 Exportar e importar com imagens (FEAT-35)

- **Data** 2026-12-02 · **Horas** `null`
- **Status** concluída · **Spec frontend** v1.52 · **Contrato** v1.41 · **Roadmap** v1.32
- **Retomada** devlog 192 · REQ-159 · REQ-26 · REQ-33 · D-40 · D-47

## Objetivo

Cobrir com testes o exportar/importar do editor com imagens (REQ-159).

## Decisões

- Nenhum código de produção mudou. A T-146 já tinha entregado o comportamento: o `collectionExportSchema` mantém `formatVersion` e `assets`, o `useImportCollection` invalida todo o editor (inclui `assets`), e a `CollectionsSection` já mostra os erros na área de status e em "Problemas". Por isso os testes novos passaram já na primeira execução, sem a etapa "red".
- O `413` `IMPORT_TOO_LARGE` só tem teste de componente (`server.use`). O MSW do navegador não tem cenário acima de 50 MB, e criar um gatilho no handler fugiria do escopo.

## Passos e comandos

```
npx vitest run src/lab/editor/CollectionTools.test.tsx      # 20 (4 novos)
npx playwright test -c <config temporária: porta 5199, VITE_USE_MOCKS=true> editor/   # 29
npm run typecheck && npm run lint && npm run format:check
node .claude/hooks/client-guard.mjs --all
```

## Problemas

- Um `npm run dev` do autor estava rodando na porta 5173 com `.env.development.local` (`VITE_USE_MOCKS=false`), e o Playwright reaproveita esse servidor. O e2e rodou num servidor separado na 5199 com o MSW ligado. O processo do autor e o `.env` não foram tocados.
- No primeiro teste de recarga, o `bosque` já existia no estado mutável do MSW, deixado por um teste anterior, e o import deu `409`. O teste passou a usar o id `novo`.

## Arquivos

`src/lab/editor/CollectionTools.test.tsx`, `tests/e2e/editor/import-export-assets.spec.ts` (novo), `docs/SPEC-FRONTEND.md`.

## Como verificar

`/lab/editor` com o MSW. Em "Coleção de Teste", "Exportar" baixa `fixture.json`, com `formatVersion: 2` e `assets` (1 item). Troque `assets[0].base64` por `"corrompido"` e importe: a área de status mostra "Conteúdo inválido." e "Problemas" mostra "assets.0: Imagem inválida ou corrompida.".

## Backend

Contrato `acordado` (v1.41), sem mudança: nenhum Aviso de backend. A validação contra o backend real fica para a T-152.

## Commit sugerido

`test/t-151 export and import with images`
