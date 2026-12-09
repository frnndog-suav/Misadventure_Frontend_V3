# 303 — T-214: frame da carta

**Data:** 2026-12-09 · **Spec:** v2.04 · **Contrato:** v1.82 (sem mudança)

## Objetivo
REQ-220 (altera o REQ-196): carrossel da direita para a esquerda, medalhão do pico, raridade só em losangos e blocos de habilidade com ícones.

## O que foi feito
- `src/ui/cards/cardFace.ts`: `AbilityBlock`, `abilityBlock` e o campo `abilities`; habilidades saem do `effectText` (equipamento, montaria, inimigos do combate).
- `src/ui/CardFrame.tsx`: `Hint` (tooltip + `role="img"`), medalhão `.ma-peak-medal`, losangos com nome no tooltip, `AbilityBlockView` com ícone de forma (`src/assets/abilities/{forma}.png`) e de recarga com o número por cima; `Marquee` também na linha de modificadores.
- `src/ui/CardFrame.css`: keyframes `ma-marquee-rtl` (0 → -50%), medalhão e blocos.
- `vitest.config.ts`: `CardFrame.css` na lista de CSS carregado (o teste lê o keyframe).

## Testes
`CardFrame.test.tsx` e `cardFace.test.ts` (REQ-220); e2e novo em `tests/e2e/editor/card-viewer.spec.ts`.

## Problemas
O e2e não roda nesta máquina: o MSW não ativa no Playwright, e o teste "T-03: ... MSW ativo" falha igual sem as mudanças desta tarefa. O e2e novo não foi executado.

## Commit sugerido
`feat/t-214 frame da carta com carrossel, medalhao e habilidades`
