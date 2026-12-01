# 185 — UX-01 · T-144 Visual do editor de conteúdo

- **Data** 2026-12-01
- **Status** aguardando revisão · REQ-153
- **Documentos** Spec v1.44 (T-144 `[x]`). Contrato sem mudança.

## Objetivo

Dar ao `/lab/editor` aparência e composição do guia visual, sem mudar textos, papéis ARIA nem comportamento.

## Decisões

- Folha nova `src/lab/editor/EditorPage.css`, escopada em `.lab-editor`, só com tokens.
- Cada região (Coleções, Cartas, Classes) vira `.lab-region`: lista à esquerda, `.lab-region__detail` à direita. Para isso o formulário saiu de dentro da `<section>` (Cartas) ou do fim dela (Coleções); as seções e os cabeçalhos seguem com os mesmos nomes acessíveis.
- Barras de ação (`.lab-actions`); "Excluir…" recebe `.lab-danger` (cor e borda de perigo, à direita). Em "Coleções" o botão passou a ser o último do painel para a ordem do teclado seguir a ordem visual.
- Filtros em `.lab-filters`; contagens em `.lab-summary` (etiquetas); status com `min-block-size` reservado; `ConfirmDialog` ganhou `.lab-dialog` (fixo, centralizado, fundo escurecido).
- Carta aberta: formulário e pré-visualização lado a lado por container query (≥ 60rem).

## Arquivos

`src/lab/editor/{EditorPage.css, EditorPage.tsx, CollectionsSection.tsx, CardsSection.tsx, ClassesSection.tsx, CardForm.tsx, ClassForm.tsx, ConfirmDialog.tsx}` (só classes e wrappers); `tests/e2e/lab/editor-visual.spec.ts` (9 testes × 2 resoluções).

## Como verificar

`npm run dev` (com `VITE_USE_MOCKS=true`), abrir `/lab/editor`. E2E: o dev server já aberto na 5173 pode estar com o MSW desligado (`.env.development.local`); rode com mocks ligados.

## Problemas

- `vitest` no Windows exige o drive em maiúscula (`D:`), ver devlog 003.
- O e2e precisa do MSW: o servidor reutilizado na 5173 usava a API real.

## Checks

typecheck, lint, format:check, guarda, `vitest` de `src/lab` e `src/ui` (414 testes), e2e de `tests/e2e/lab` (42), `test:build`: verdes.

## Commit sugerido

`feat/t-144 visual of the lab content editor`
