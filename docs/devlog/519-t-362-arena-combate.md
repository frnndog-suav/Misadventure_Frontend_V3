# 519 — Arena do combate e menu do inimigo

2026-12-28 · T-362 · REQ-339 e REQ-340 · D-183 · FEAT-50 (só visual, sem dependência) · spec v2.176 · contrato v1.166 · aguardando revisão

## O que mudou

- `CombatArena.tsx` e `CombatArena.css` substituem o `CombatPanel`: linha do tempo no alto (arrasto e teclado), aliados e inimigos em esferas com vida em número e barra, "Ciclo n/máximo" com dica, "Fugir" e "Encerrar turno".
- Clicar no inimigo abre o menu com "Atacar" primeiro e as habilidades e efeitos que o aceitam. No próprio avatar ficam as opções sem alvo. Custos com escolha e Amplificar aparecem no menu, com "Confirmar".
- O menu fica aberto após uma recusa, com as escolhas, e fecha quando o combate muda.
- A lista de transições saiu do combate e do resultado.

## Decisões

- O motivo de uma opção indisponível espera `unavailableOptions` (FEAT-50). Até lá só "Atacar" aparece desabilitado.
- O tamanho da carta segue faixas da altura da janela, com largura mínima para não espremer a arena.

## Como verificar

Combate em 1280×720 e em tela grande: sem rolagem. Enter no inimigo abre o menu; Esc devolve o foco.

## Checks

Executados em conjunto para T-357 a T-363; resultados em [521](521-t-366-fechamento-fixes.md).

## Backend

Nenhuma dependência.

Commit sugerido: `feat/add combat arena with per-target menu`
