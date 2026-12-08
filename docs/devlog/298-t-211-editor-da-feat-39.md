# 298 — T-211 — Editor: textos de classe, afinidades, especializações e capa de coleção

- **Data** 2026-12-08 · **Spec** v2.00, REQ-218, D-107 · **Contrato** v1.77, FEAT-39 `acordado` (sem mudança) · **Status** aguardando revisão.

## Objetivo

O Editor passa a enviar e mostrar os campos novos da FEAT-39: descrição, texto de ambientação, afinidades e arte da classe; descrição e texto de ambientação de cada especialização; capa da coleção. Sem isso, o `PUT` da classe (que substitui tudo) apagaria os textos.

## Decisões

D-107 (spec): uma seleção de afinidade por atributo, sem deduzir os essenciais (o backend confere); arte e capa só escolhem imagens já enviadas; texto em branco vai como `null`.

## Passos

1. Spec: REQ-218 e D-107, T-211 marcada.
2. Cliente: `CollectionInput`/`CollectionPatch` com `coverAssetId`; `EditorCollectionSummary` lê `coverAssetId` e `coverImageUrl` (padrão `null`).
3. `classFormValues.ts`: campos novos no formulário, em `formFromClass` e em `toClassInput`.
4. UI: `AssetPicker.tsx` (escolha de imagem, reaproveita `EditorPicker`); `ClassForm.tsx` (Descrição, Texto de ambientação, 9 afinidades, Arte, textos da especialização); `CollectionPage.tsx` ("Capa").
5. Testes: `ClassesSection.test.tsx` (REQ-218), e2e em `tests/e2e/editor/classes.spec.ts`. Três asserções antigas de corpo (`EditorPage.test.tsx` ×2, `ClassesSection.test.tsx` ×1) ganharam os campos novos que o REQ-218 manda enviar.

## Arquivos

Criado: `src/lab/editor/AssetPicker.tsx`.
Alterados: `src/api/editor.ts`, `src/lab/editor/{ClassForm,CollectionPage}.tsx`, `classFormValues.ts`, `src/mocks/editorFixtures.ts`, `CardViewer.test.tsx`, `EditorPage.test.tsx`, `ClassesSection.test.tsx`, `tests/e2e/editor/classes.spec.ts`, `docs/SPEC-FRONTEND.md`.

## Como verificar

- `npx vitest run src/lab/editor`
- `VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/classes.spec.ts` (o `.env.development.local` do autor desliga os mocks).

## Problemas

- No navegador, sem `VITE_USE_MOCKS=true`, o e2e do Editor falha (lista de classes vazia): é o `.env.development.local`, não o código.
- Falhas anteriores à tarefa (conferidas com `git stash`): e2e `assets.spec.ts` (REQ-156), `avatars.spec.ts` (REQ-158) e `card-enlarge.spec.ts` (REQ-168).
- Não há envio de imagem dentro do formulário de classe ou de coleção (escopo, D-107).

## Checks

tsc, eslint, client-guard e prettier limpos; vitest de `src/lab`, `src/api` e `src/mocks` verde (um teste de `LabPage` estourou o tempo na rodada paralela; ver o resultado da rodada isolada); e2e do Editor ok, salvo as 3 falhas anteriores.

## Backend

Nenhuma dependência nova; validação contra o backend real na T-212.

## Commit sugerido

`feat/t-211 editor class texts and collection cover`
