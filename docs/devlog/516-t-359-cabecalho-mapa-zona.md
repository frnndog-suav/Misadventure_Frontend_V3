# 516 — Cabeçalho, mapa e popover da zona

2026-12-28 · T-359 · REQ-333 a REQ-335 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- Cabeçalho: avatar e nome de quem joga; ouro, vida, Pico e Vigor com o valor sobre o ícone; modificadores maiores; botão com o nome do grupo abre a lista de membros. A esteira, a faixa de status e a coluna de modificadores saíram.
- Mapa sem título visível, na largura toda; controles só com ícone no canto superior direito; setas opacas; "Inventário" e "Pasta TCG" no canto inferior esquerdo.
- Popover da zona: "Tipo" e "Local" como termos com dica (`src/ui/HintTerm.tsx`, `zoneHints.ts`), ações e travessias com direção.

## Como verificar

Abrir uma partida, clicar em zonas vizinhas e na atual, passar o ponteiro em "Tipo" e "Local", usar aproximar, afastar e centralizar.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/rework match header, map and zone popover`
