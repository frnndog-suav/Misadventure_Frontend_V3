# 207 — UX (T-163) — Visual da mesa

- **Data:** 2026-12-03
- **Tarefa:** T-163 (REQ-165 a REQ-169) · spec 1.66 · contrato sem mudança

## Objetivo

Acabamento PSX da tela de coleções do editor, sem mudar textos nem comportamento.

## Decisões

- Só CSS (`src/lab/editor/EditorPage.css`); nenhum token, classe ou TSX novo.
- Moldura da carta num `::after` sobreposto, para manter 176 × 264 px (T-159). Repouso `--color-border`, hover `--color-text-muted`, fixada 4 px `--color-accent`, botão apertado `--color-text`.
- Foco passa a `--color-focus` (guia), distinto da seleção em `--color-accent`.
- Arrasto só via `:active` (o CSS não distingue clique de arrasto; uma classe de arrasto exigiria TSX).
- Transições de `--duration-micro`, desligadas em `prefers-reduced-motion`.

## Arquivos

- `src/lab/editor/EditorPage.css`.

## Como verificar

`npm run dev` → `/lab/editor` → aba de coleções → "Coleção de Teste".

## Problemas

- E2E só com `VITE_USE_MOCKS=true` (o `.env.development.local` do autor tem `false`).
- `filters.spec.ts` e `card-form.spec.ts` falham de vez em quando com 2 workers, também sem esta mudança (conferido com `git stash`); isoladas, passam.

## Checks

Formatação, guarda, lint, tipos, `test:build` verdes. Vitest afetados: 222/222. E2E `editor` + `app/visual`: 40/41 a 41/41 (instabilidade acima).

## Backend

Nenhuma.

## Commit sugerido

`style/editor card table psx finish`
