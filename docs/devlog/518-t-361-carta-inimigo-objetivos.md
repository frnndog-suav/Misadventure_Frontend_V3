# 518 — Carta do inimigo e Objetivos

2026-12-28 · T-361 · REQ-338 e REQ-343 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- Nome do inimigo em uma linha, com carrossel no ponteiro e no foco (`Marquee`, em `CardFrame.tsx`), e ícones na linha de baixo.
- Na partida, modificadores, habilidades, Vigor e fases dão lugar a "Outras informações deste inimigo estão ocultas.", também no detalhe e na ficha de informações. No Editor nada muda.
- Objetivos: a dica de cada requisito flutua e o popover não muda de altura. O primeiro Esc fecha a dica; o segundo, o popover.

## Limite

Até a FEAT-50 nada revela essas informações. A revelação por item ou efeito é a T-364.

## Como verificar

Combate com nome comprido em 1280×720: passar o ponteiro no nome. Clique direito na carta. Em Objetivos, passar o ponteiro num requisito.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/hide enemy details in match and float objective hints`
