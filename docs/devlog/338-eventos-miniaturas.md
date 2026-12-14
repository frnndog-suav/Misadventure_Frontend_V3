# T-240 — Miniaturas, rolagem e fundo dos eventos

- Data 2026-12-14
- Horas da sessão `null`

O autor aprovou o ajuste do REQ-245 em todas as visões. EditorPage delimita o contexto EditorRewards. RandomEventFace consulta a carta pelo ID no editor, inclusive rascunhos, e recorre ao catálogo em caso de erro. As outras telas continuam no catálogo. Contrato preservado.

Cada desfecho mantém título e descrição fora da fileira rolável. O CSS remove o desfoque do corpo e aplica uma camada escura sobre a arte.

Os dois novos testes de RandomEventFace falharam antes da correção. Depois passaram os 67 testes de RandomEventFace e EditorPage, a verificação de tipos e o ESLint dos arquivos alterados. Em montagem isolada no Chromium com o CSS real, a primeira fileira de 12 itens rolou 809 px sem mover a descrição ou a segunda fileira. Com um item não houve transbordamento.

Pendente revisão visual com a arte de Linha de Montagem Emperrada e os rascunhos Pistão de Ferro e Tubo de Latão do vídeo.
