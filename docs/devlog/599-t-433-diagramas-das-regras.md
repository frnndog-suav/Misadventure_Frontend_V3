# 599 — T-433: diagramas das regras e limpeza do índice

**Data:** 2026-12-30 · **Spec:** 2.246 (REQ-226, D-209) · Horas `null` · aguardando o teste do autor

## O que mudou

- **Diagramas.** Os 15 diagramas da Parte I do README apareciam como código (`flowchart LR…`). Agora são caixas ligadas por setas, com decisões, grupos e saídas ("Sim → …"). A build do exemplo virou barras. Vale para `/regras` e para o modal das regras.
- **Quadros em texto.** As colunas voltaram a ficar alinhadas; o quadro largo rola nele mesmo, também pelo teclado.
- **Índice do devlog.** 230 registros antigos com status vencido passaram a `concluída`. Antes da troca, cada tarefa foi conferida como `[x]` na spec. Os planejamentos de 546 a 571 dizem em que devlog foram implementados. Os textos dos registros não mudaram.

## Decisões

- Desenho próprio em `src/ui/rules/diagram.ts`, sem lib nova e sem mudar o README, que é compartilhado (D-209).
- O leitor aceita só a notação que o README usa. Uma notação nova aparece como código, e um teste sobre o README real avisa.
- 420 e 421 pediam correção de textos no conteúdo. O catálogo da API não tem mais "enquanto montada" nem "leve … da pilha de descarte".
- Continuam abertos no índice: 572 (modelos 3D, adiado), as revisões de 2026-12-29 (573 a 579 e 582) e os que esperam o teste do autor (581, 583 a 589 e 592 a 599).

## Como verificar

1. Abrir `/regras` e ver o diagrama da seção da vez, o do combate e o da build do Guerreiro.
2. No Editor, abrir uma citação "Regras n" num "?" e ver o mesmo desenho no modal.
3. Estreitar a janela: a página não rola na horizontal.

`npx vitest run src/ui/rules src/features/rules` e `npx playwright test tests/e2e/rules`.

## Dependência do backend

Nenhuma.
