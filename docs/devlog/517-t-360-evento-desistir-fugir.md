# 517 — Evento aleatório, Desistir, Fugir e voltar ao mapa

2026-12-28 · T-360 · REQ-336, REQ-337 e REQ-342 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- A área de soltar cartas usa a altura livre do painel. As caixas da mão saíram; o mini menu da carta oferece "Pagar com esta carta" (`eventPayment.ts`).
- `LeaveAction.tsx`: "Desistir" e "Fugir" explicam o que é, o que acontece e o que custa. Só "Confirmar" envia.
- Inventário à vista à direita em evento e combate; os botões "Inventário" e "Pasta TCG" somem neles.
- "Voltar ao mapa" no centro do painel do resultado, que recebe o foco ao abrir.

## Problemas

- `fieldset` em grade não repassa a altura: usado flex em coluna.
- A carta da mão com foco cobria "Voltar ao mapa": o foco passou ao resultado, e a carta do resultado encolhe com o espaço.

## Como verificar

Evento com requisito de cartas: arrastar uma carta e, em outra, clicar e usar "Pagar com esta carta". Abrir "Desistir", cancelar e confirmar.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/rework random event payment and leave confirmation`
