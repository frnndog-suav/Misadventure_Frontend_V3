# 206 — T-162 — Filtros customizáveis

- **Data:** 2026-12-03
- **Tarefa:** T-162 (REQ-169; D-81) · spec 1.65 · contrato sem mudança

## Objetivo

Levar os filtros da mesa para o painel "Filtros da coleção", ancorado no botão "Filtros" da barra, com os filtros novos da FEAT-36, subtipo por tipo, contagem de ativos e "Limpar filtros".

## Decisões

- Tipo e situação em rádios; raridade, restrição de classe e subtipos em `select` (16 tipos de zona não cabem bem em rádios; custa um clique a mais).
- "Só cartas sem arte" envia `hasArt=false`; desmarcada, nada.
- Conta-se cada valor enviado (busca depois de aplicada; Evento de combate pode somar dois subtipos).
- Foco vai ao primeiro controle ao abrir; "Limpar filtros" limpa a busca e mantém o painel aberto.
- O estado dos filtros sobe para `CollectionsSection` (o botão está na barra) e zera ao trocar de coleção.

## Arquivos

- `src/lab/editor/CardFilters.tsx` (novo): botão e painel.
- `src/lab/editor/useCardFilters.ts` (novo): estado, busca com espera (D-42) e contagem.
- `src/lab/editor/CardsSection.tsx`, `CollectionsSection.tsx`, `EditorPage.css`.
- Testes: `EditorPage.test.tsx` (REQ-20 alinhados ao painel, 6 novos do REQ-169), `tests/e2e/editor/cards.spec.ts`, `tests/e2e/editor/filters.spec.ts` (novo); saiu de `tests/e2e/lab/editor-visual.spec.ts` o teste da barra de filtros acima da lista.

## Como verificar

`npm run dev` → `/lab/editor` → "Coleção de Teste" → "Filtros".

## Problemas

- `.env.development.local` do autor tem `VITE_USE_MOCKS=false`: os e2e só passam com `VITE_USE_MOCKS=true` no ambiente do comando.
- 6 testes de `tests/e2e/lab/editor-visual.spec.ts` (`openFirstCard` esperando "Identificador") já falhavam antes desta tarefa; não foram mexidos.

## Checks

Guarda, lint, tipos, `test:build` verdes. Vitest `src/lab/editor`: 253/253. E2E `editor`: todos passam (com MSW).

## Backend

Nenhuma dependência nova (FEAT-36 já `acordado`).

## Commit sugerido

`feat/editor custom filters panel`
