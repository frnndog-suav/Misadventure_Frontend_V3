# 285 — T-198 — Etiquetas e modificadores

- **Data** 2026-12-07 · **Spec** v1.87, REQ-199, REQ-200, D-94 · **Contrato** sem mudança.
- **Horas da sessão** `null`.

## Objetivo

Etiquetas (equipamento e item) e modificadores (equipamento) deixam de ser campos de texto/seleção soltos e viram listas editáveis com ajuda "?", "+", editar, apagar e reordenar.

## Decisões

Em D-94 (duplicidade com maiúsculas, textos de erro dos modificadores, aviso do dnd-kit fora do formulário).

## Passos

1. Testes primeiro: `CardForm.test.tsx` (leitura, principal, sugestões, validações, duplicado/Enter/Esc, ajuda, modificador repetido, edição e corpo enviado) e e2e em `card-form.spec.ts`.
2. `src/lab/editor/ListEditors.tsx` (`TagsList`, `ModifiersList`); `CardForm.tsx` troca `TagsField` e o `ListField` de modificadores por eles.
3. `EditableList`: `accessibility.container = document.body`. CSS em `kit.css`.

## Arquivos

`src/lab/editor/{ListEditors,CardForm,CardForm.test}.tsx`, `src/ui/{EditableList.tsx,kit.css}`, `tests/e2e/editor/card-form.spec.ts`.

## Como verificar

`VITE_USE_MOCKS=true npm run dev` → `/lab/editor?colecao=fixture` → abrir "Lâmina do Crepúsculo".

## Problemas

- `.env.development.local` tem `VITE_USE_MOCKS=false`: os e2e rodaram com `VITE_USE_MOCKS=true` no ambiente.
- O dnd-kit pôs duas regiões `status` dentro do formulário (39 testes falharam): resolvido com o `container`.

## Dependência do backend

Nenhuma.

## Commit sugerido

`feat/t-198 tag and modifier editable lists`
