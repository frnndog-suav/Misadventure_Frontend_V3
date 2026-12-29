# 552 — T-394 — Carrossel da pilha de descarte

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.209 · Item 9 da revisão de voz · Tarefa aberta

O autor confirmou que toda abertura deve centralizar e ampliar a última carta que entrou na pilha atual, mesmo após navegar e reabrir. As anteriores ficam à esquerda em ordem de entrada, incluindo cópias repetidas. Os [critérios da T-394](../SPEC-FRONTEND.md#critérios-da-t-394) incluem elevação e brilho no descarte, transições do carrossel e escurecimento leve animado compartilhado pelos modais grandes centralizados.

## Dependência para a execução

O [tapete da T-374](533-t-373-t-379-revisao-da-partida.md) usa `attributeDiscardPileCount` em `Playmat.tsx`. A leitura do contrato identificou a contagem no estado do jogador, sem garantia de uma sequência de cartas. Confirmar com o backend como obter o descarte atual ordenado, inclusive após recarregar, retirar cartas ou embaralhar. A integração depende dessa confirmação e de acordo contratual se necessário. Preservar o deck e seus dados ocultos.

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem alteração de contrato, implementação, testes ou validações automatizadas.
