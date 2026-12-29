# 570 — T-426 — Fundo do material no detalhe em partida

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.226 · D-196 · Item 26 da revisão de voz · Tarefa aberta

O autor recebeu Pedra Musgo em evento aleatório e observou que o fundo ficava parado ao inspecionar a carta com o botão direito. A T-130 e a T-331 já concluíram o trabalho anterior do detalhe. A [T-426](../SPEC-FRONTEND.md#critérios-da-t-426) cobre a diferença visual específica dos materiais.

## Evidências por leitura

- Em `src/lab/editor/EditorPage.css`, a carta selecionada da tabela, o visualizador e a prévia do laboratório recebem `item-background-spin 60s linear infinite` com movimento permitido. O fundo quadrado centralizado tem largura de 190% para cobrir a diagonal. O zoom de 12 segundos em `.ma-item-art` é independente e fica fora da tarefa.
- Em `src/ui/cards/cardDetail.tsx`, `useCardDetail` abre `CardStage`, que renderiza `FramedCard` em `.card-detail__card`. Esse contêiner não consta nos seletores de animação do editor.
- `src/ui/cards/cardFace.ts` fornece o fundo por categoria e também para montarias. `src/ui/CardFrame.tsx` separa `.ma-item-background` e `.ma-item-art`. Animar a classe de fundo globalmente atingiria outras cartas. Restringir a futura aplicação ao contexto e à categoria.

Somente investigação estática e planejamento. Sem reprodução em navegador, testes ou implementação.
