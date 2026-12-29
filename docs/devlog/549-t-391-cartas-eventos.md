# 549 — T-391 — Dissolução das cartas na resolução de eventos

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.206 · Item 6 da revisão de voz · Tarefa aberta

Em um evento aleatório, o autor observou um voo para o descarte ao arrastar uma carta de atributo da mão para a área de resolução. A causa permanece em aberto.

Os [critérios da T-391](../SPEC-FRONTEND.md#critérios-da-t-391) abrangem todos os eventos que usam essa área. As cartas ficam visíveis até a resolução efetiva e se dissolvem juntas no lugar. Preservar a contagem real do descarte e as animações de compra e dos demais descartes.

Na execução, retomar o [registro 533](533-t-373-t-379-revisao-da-partida.md). Rastrear a comparação de estados e os voos em `Playmat`, `handMoves` e `handFlights` (T-374) e o ciclo de exibição das cartas no carrossel de pagamento (T-376, REQ-354).

Somente planejamento na spec, neste registro, no índice e na linha do tempo. Sem implementação, testes ou validações automatizadas.
