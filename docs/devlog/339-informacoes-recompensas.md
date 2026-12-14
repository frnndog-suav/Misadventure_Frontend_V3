# T-240 — Informações das recompensas no Editor

- Data 2026-12-14
- Horas da sessão `null`

O autor aprovou o novo critério do REQ-245 na spec 2.29. Em RandomEventFace.tsx e RandomEventFace.css, as miniaturas de receber e buscar carta no Editor abrem CardInfoPopover com os dados já carregados, inclusive rascunhos. O clique fica isolado do visualizador. Atributos seguem o REQ-244 e compras sem carta definida continuam sem detalhe.

Em RandomEventFace.test.tsx, o clique na arte falhou inicialmente por falta do diálogo. Após a implementação, passaram os 67 testes de RandomEventFace e EditorPage, a verificação de tipos e o ESLint dos componentes alterados. A partida mantém a exibição anterior.

O autor confirmou a revisão visual em Linha de Montagem Emperrada. As imagens do Pistão de Ferro e do Tubo de Latão abriram as informações correspondentes e o evento continuou fixado ao fechar.
