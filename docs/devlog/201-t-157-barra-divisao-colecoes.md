# 201 — Barra e divisão da tela de coleções

- **Data:** 2026-12-02 · **Spec:** 1.59 → 1.60 (REQ-165, D-81) · **Contrato:** sem mudança (v1.44)

## Objetivo
Trocar a lista de coleções em botões por uma barra "Ações da coleção" (combobox "Coleção" com busca, "Filtros", importação, "Nova carta", "Nova coleção", "Ajuda da mesa") e dividir a área abaixo dela em "Mesa de cartas" e "Visualizador", com um divisor de 280 a 560 px cuja largura fica no `localStorage`.

## Decisões
- Combobox próprio (`CollectionPicker.tsx`), sem lib: lista `listbox` com `aria-activedescendant`; busca sem maiúsculas nem acentos (NFD). Sem digitar, o campo mostra o nome da coleção escolhida; clicar abre a lista inteira.
- Sem coleções no backend: "Nenhuma coleção ainda." na lista aberta e na mesa (o teste antigo do REQ-19 procura o texto sem abrir a lista).
- Divisor (`EditorSplit.tsx`) por Pointer Events com captura; setas ±16 px (esquerda alarga, porque o visualizador fica à direita), Home = máximo, End = mínimo. Altura = janela menos o topo da área, medido uma vez ao montar.
- Preferência em `editorLayout.ts`, chave `misadventures.editor.layout` (`{ viewerWidth }`), lida como `unknown`; inválida = 360.
- "Filtros" ainda sem ação (o painel chega na T-162); os filtros do REQ-20 seguem acima da lista, na mesa. O visualizador mostra o painel de contagens até a T-160. Tudo registrado no REQ-165.
- Helper só de teste `collectionPickerTesting.ts` (escolher a coleção pelo combobox), usado pelos testes antigos do editor.

## Arquivos
`src/lab/editor/CollectionsSection.tsx`, `CardsSection.tsx`, `EditorPage.css`, novos `CollectionPicker.tsx`, `EditorSplit.tsx`, `editorLayout.ts`, `collectionPickerTesting.ts`, `CollectionsSection.test.tsx`; testes alinhados `EditorPage.test.tsx`, `CardForm.test.tsx`, `ClassesSection.test.tsx`, `CollectionTools.test.tsx`; e2e novo `tests/e2e/editor/collections-bar.spec.ts` e alinhados `helpers.ts`, `card-form`, `cards`, `collections`, `import-export-assets`, `tests/e2e/lab/editor-visual.spec.ts`; `docs/SPEC-FRONTEND.md`.

## Verificação
- typecheck, ESLint, Prettier, client-guard e `npm run test:build` limpos.
- Unitários de `src/lab/`: 355 passaram.
- e2e `editor` + `lab/editor-visual` com `VITE_USE_MOCKS=true`: 50 passaram (2 falhas da 1ª rodada — status duplicado na região "Coleções" — corrigidas com `.first()` e reconferidas).

## Problemas
- O `.env.development.local` do autor desliga o MSW; os e2e rodam com `VITE_USE_MOCKS=true` na linha de comando. Arquivo não alterado.
- Ordem TDD: os testes do REQ-165 foram escritos logo depois do código (passaram de primeira).

## Backend
Nenhuma dependência.

## Commit sugerido
`feat/editor collections toolbar and split`
