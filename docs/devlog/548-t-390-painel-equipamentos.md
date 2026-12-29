# 548 — T-390 — Estabilidade do painel de equipamentos

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.205 · Item 5 da revisão de voz · Tarefa aberta

O autor aprovou as dimensões do painel esquerdo na exploração e relatou que ele encolhe em eventos. A exploração em cada resolução é a referência para o painel, os slots e o título nas transições de ida e volta. A causa permanece desconhecida.

A [T-390](../SPEC-FRONTEND.md#critérios-da-t-390) complementa a T-388 do [registro 546](546-revisao-de-voz.md). A faixa acima dos slots deve conservar seu espaço mesmo quando as regras da tela ocultarem Inventário e Pasta TCG.

Na execução, comparar os contêineres em `PartySession.tsx`, os estilos calculados e as medidas durante as transições. Incluir eventos aleatórios, combate e demais telas com equipamentos, em diferentes resoluções.

Etapa restrita à spec, ao devlog, ao índice e à linha do tempo. Sem implementação, testes ou validações automatizadas.
