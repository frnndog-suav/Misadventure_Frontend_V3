# T-260 — Ajustes do evento de combate e dos desfechos

- Data: 2026-12-16
- Horas: null
- REQ-262, D-142 (spec 2.54)

## O que mudou

- **Popover (`CombatEventCard.tsx`):** "Comportamento" sai do fim do bloco do inimigo e fica logo depois de "Elemento" (ou de "Categoria"), antes de "Vida".
- **Termos (`terms.ts`):** `rewardDeck` ganha as formas "recompensas da zona" e "recompensa da zona"; novo termo `attributeDeck` ("deck de atributos"), com tooltip proposto pelo agente. O contrato já tinha `attributeDeck` (§2): sem mudança.
- **Rótulos dos ícones do inimigo (`cardFace.ts`):** "Vida: N", "Tipo: X", "Comportamento: X", "Elemento: X", sem o nome do inimigo (ele fica no rótulo da fileira).
- **Ícone dracônico "duplicado":** não era defeito. A Matriarca da Caldeira tem tipo Dracônico (🐲) e elemento Dracônico (🐉🔥). Decisão do autor: manter os dois; os rótulos novos os distinguem.
- **Índice (`CombatEventFace.tsx`):** com mais de um inimigo, o título na face é "#n Nome" (carrossel). O popover não muda.
- **CSS (`RandomEventFace.css`):** espaço entre recompensas de 1.75em para 1em; efeito em texto com `align-self: center`; `padding-bottom: 2px` na área de rolagem do corpo do evento.
- **Texto de compra:** "Compre 1 carta." é texto do autor. O frontend não o reescreve. O prompt de geração passa a exigir "Compre N carta(s) do deck de atributos." e a fixture "Carroça na estrada" foi atualizada. As cartas já criadas o autor reedita.

## Problemas

- **Borda tracejada de baixo:** medido no navegador. Com a área rolada até o fim e a animação parada, o fundo da "Coisa ruim" passava 0,42px do fundo da área de rolagem (o `scrollTop` é inteiro), e esse último pixel da borda era cortado. Duas pistas falsas foram descartadas: `flex-shrink: 0` no `.event-face` e trocar o `useTrail` por `useSprings`. A primeira medida foi tirada com a animação de entrada ainda em curso. Ficou só a folga de 2px.

## Como verificar

- `npx vitest related --run src/ui/terms.ts src/ui/cards/cardFace.ts src/ui/cards/CombatEventFace.tsx src/ui/cards/CombatEventCard.tsx`
- `VITE_USE_MOCKS=true npx playwright test tests/e2e/editor` (127 passaram)

## Checks

- `npm test` 2019/2019, `typecheck`, `lint`, `format:check`, guarda de `src/` e `test:build` verdes.

## Backend

- Nenhuma dependência.

## Commit sugerido

`style/t-260 combat event and outcome adjustments`
