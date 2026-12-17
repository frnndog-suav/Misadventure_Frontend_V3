# Visual — Ícone do deck de recompensas e espaço dos desfechos

- Data: 2026-12-16
- Horas: null
- REQ-260, REQ-262, D-143 (spec 2.55; sem mudança de comportamento)

## O que mudou

- **Ícone do autor:** `recompensa.webp` (entregue em `docs/images/`) foi para `assets-src/resources/recompensa.webp` (original) e `src/assets/resources/reward-deck.webp` (produto).
- **`RandomEventFace.tsx`:** a compra do deck de recompensas (`drawRewards`) troca as três cartas empilhadas em CSS pelo ícone, decorativo (o texto "N do deck de recompensas" segue ao lado). É o único lugar da UI que desenha o deck de recompensas.
- **`RandomEventFace.css`:** o ícone tem 2.5rem, o mesmo tamanho dos ícones de recurso. O efeito em texto deixa de ter `margin-inline: auto` quando há outros elementos. Antes, ele empurrava os vizinhos para as bordas (ex.: "Remova seus efeitos negativos." + ouro). Sozinho no bloco (`:only-child`), continua centralizado. Saiu o CSS da pilha.

## Como verificar

- `npx vitest related --run src/ui/cards/RandomEventFace.tsx` (1059 passaram)
- `VITE_USE_MOCKS=true npx playwright test tests/e2e/editor/card-viewer.spec.ts` (8 passaram; o REQ-260 confere o ícone)

## Problemas

- Sem `VITE_USE_MOCKS=true`, o `.env.development.local` desliga o MSW e os e2e do editor falham por "Servidor indisponível".

## Backend

- Nenhuma dependência.

## Commit sugerido

`style/reward deck icon and outcome spacing`
