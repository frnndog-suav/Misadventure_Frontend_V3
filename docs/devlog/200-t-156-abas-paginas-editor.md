# 200 — Abas e páginas de edição do editor

- **Data:** 2026-12-02 · **Spec:** 1.58 → 1.59 (REQ-164, D-81) · **Contrato:** sem mudança (v1.44)

## Objetivo
Dividir o `/lab/editor` em abas ("Coleções", "Imagens", "Avatares", com `?aba=`) e mover os formulários para páginas próprias em `/lab/editor/colecoes/…`, com a coleção escolhida em `?colecao=`, sem mudar textos nem comportamento dos REQs do editor.

## Decisões
- Rota `lab/editor/*` com `<Routes>` internas no `EditorPage` (o app já usa rotas descendentes). Páginas: `colecoes/nova`, `colecoes/:collectionId`, `colecoes/:collectionId/cartas/:cardId`.
- Carta nova e salva na **mesma rota** (`cardId = nova` para a nova): ao salvar, a URL troca por `replace` e o formulário continua montado, com o status ("Rascunho salvo."). Duplicar navega com `push` para a cópia, aberta com "Cópia criada.".
- As navegações pedidas pela própria página (salvar, duplicar, excluir, criar coleção) rodam num efeito depois que a guarda do REQ-24 já vê o formulário salvo; senão o `useBlocker` bloquearia a saída.
- "Coleção criada.", "Coleção excluída." e "Carta excluída." chegam à aba pelo estado da navegação, lido como `unknown` (`noticeFrom` em `editorPaths.ts`).
- "Cancelar" nos formulários de coleção volta à aba (com a guarda). Na página da coleção, "Editar coleção" já vem aberto, com "Validar como dimensão", "Exportar", "Excluir coleção" e as classes.
- Até a T-157, a aba "Coleções" mantém lista, painel de contagens (agora com o **link** "Editar coleção") e a lista de cartas com filtros. Trocar de aba descarta `colecao`.
- `errorText` passou para `editorPaths.ts` (regra do Fast Refresh: arquivo de componente só exporta componentes).
- Testes alinhados ao layout: REQ-24 de "escolher outra carta/coleção" virou "Voltar à coleção"/"Cancelar" pergunta; "importar com alterações pergunta" saiu (a aba não tem mais formulário); "Imagens consultada de novo" passa pela aba; e2e do REQ-153 medem as classes na página da coleção e o formulário de carta na página da carta.

## Arquivos
`src/lab/labRoute.tsx`, `src/lab/editor/EditorPage.tsx`, `CollectionsSection.tsx`, `CardsSection.tsx`, `CardPage.tsx` (novo), `CollectionPage.tsx` (novo), `editorPaths.ts` (novo); testes `EditorPage.test.tsx`, `CardForm.test.tsx`, `ClassesSection.test.tsx`, `CollectionTools.test.tsx`; e2e `tests/e2e/editor/*` (com `helpers.ts` novo) e `tests/e2e/lab/editor-visual.spec.ts`; `docs/SPEC-FRONTEND.md`.

## Verificação
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.
- Unitários de `src/lab/`: 344 passaram.
- e2e `editor` + `lab` com `VITE_USE_MOCKS=true`: 77 passaram (3 rodadas; numa delas o REQ-24 de coleção falhou uma vez e não se repetiu em 8 repetições isoladas).

## Problemas
- O `.env.development.local` do autor desliga o MSW (`VITE_USE_MOCKS=false`); os e2e rodam com `VITE_USE_MOCKS=true` na linha de comando. O arquivo não foi alterado.
- Ordem TDD: os testes novos do REQ-164 foram escritos depois do código (passaram de primeira).

## Backend
Nenhuma dependência.

## Commit sugerido
`feat/editor tabs and edit pages`
