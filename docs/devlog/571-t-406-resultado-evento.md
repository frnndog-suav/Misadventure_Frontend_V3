# 571 — T-406 — Painel direito do resultado do evento

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.227 · D-197 · Item 27 da revisão de voz · Implementação pendente

Complemento do [registro 562](562-t-406-t-407-tela-de-evento.md). No Êxito da Clareira do Musgo Fosforescente, o autor aprovou esquerda e centro. A [T-406](../SPEC-FRONTEND.md#critérios-da-t-406) prevê fontes maiores, hierarquia visual e ajudas independentes no painel direito.

`RandomEventPanel.tsx` apresenta `encounter.payments` e `result.payments` em pontos diferentes. A D-197 substitui a proposta de reformular a lista de cartas pagas. Remover sua apresentação, sem excluir dados de processamento, a área de pagamento ou as cartas consultáveis do desfecho da T-407.

Conforme README §14.4, a reposição compara cartas efetivamente compradas e previstas pelos requisitos pagos, inclusive na desistência parcial. Custos de efeitos ficam fora. Conforme §7.2, Pico é energia máxima, limita o Vigor e influencia os modificadores. O resultado mostra a mudança do Pico. Referências opcionais devem preservar a partida em sua aba.

Leitura da documentação e do componente. Sem implementação ou testes.
