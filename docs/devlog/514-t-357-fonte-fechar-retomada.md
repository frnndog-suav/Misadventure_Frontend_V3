# 514 — Fonte, botão "X" e retomada

2026-12-28 · T-357 · REQ-330 e REQ-343 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- Os tamanhos de texto subiram cerca de 12% nos tokens (`src/ui/tokens.css`), sem mexer tela por tela.
- `src/ui/overlays/CloseButton.tsx`: botão só com o "X", de nome acessível "Fechar", usado por `Modal` e `Popover`.
- "Reenviar ação" e "Retomar sessão" só aparecem quando a resposta falhou, não enquanto a ação está em andamento.

## Como verificar

Abrir qualquer modal ou popover e fechar pelo "X", por Esc e por clique fora. Fazer uma ação comum: nenhum botão de retomada aparece.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/raise font size, unify close button and fix recovery actions`
