# 562 — T-406 e T-407 — Tela de evento aleatório e cartas dos desfechos

2026-12-29 · Horas `null` · SPEC-FRONTEND v2.218 · D-188 · Item 18 da revisão de voz · Tarefas abertas

O autor achou a tela de evento aleatório confusa, com o painel de fases feio e pouco visível. Pediu também que o texto da área de pagamento suma depois da primeira carta e que os itens ganhos possam ser consultados. Os critérios estão na [T-406](../SPEC-FRONTEND.md#critérios-da-t-406) e na [T-407](../SPEC-FRONTEND.md#critérios-da-t-407).

## Decisões aprovadas pelo autor

- Faixa de fases no topo, com três etapas, no mesmo estilo metálico.
- Carta à esquerda no encontro e no resultado, com ganhos ou perdas à direita.
- Texto da área de pagamento só enquanto ela está vazia.
- Miniaturas com destaque ao passar o mouse, popover no botão esquerdo e detalhe ampliado no direito. Vale para Coisa boa, Coisa ruim, combate e materiais de refino.
- Aviso "Fuga!" em tela cheia, ideia do autor, por cerca de 1,5 s, em evento e combate. É uma exceção ao teto de 500 ms da D-21.
- Bastante animação, transição e estilo próprio do jogo nas duas tarefas.

## Achados

Tela aberta com os dados do MSW em 1280×720 e 1920×1080, na antecipação, no encontro e no êxito. Revés e fuga foram vistos só no código.

- O painel de fases mede 306 × 40 px em 1280×720 e cobre a borda inferior do painel interno.
- O nome da carta aparece cortado, e o maior texto do encontro é "Evento aleatório".
- O que falta pagar aparece em três linhas, além da carta. `Receipts` imprime identificadores internos, como "attrs · Força (h2)".
- No êxito em 1280×720, a carta corta parte dos ganhos.
- Texto torto na área de pagamento, causa confirmada: `.event-drop:has(.carousel)`, em `interaction.css`, cria uma coluna para o texto e outra para as cartas.
- Miniatura sem resposta na partida, causa confirmada: `RewardThumbnail`, em `RandomEventFace.tsx`, só abre o popover no Editor. O devlog 339 já registrava que a partida manteve a exibição anterior.
- Na fuga bem-sucedida, `RandomEventResult` não desenha as fases.

## Problemas

O Vite recusa um segundo servidor de dev no mesmo projeto. As capturas usaram o servidor já aberto pelo autor, com o MSW ligado só no navegador de teste e o backend real bloqueado. Os arquivos temporários foram apagados.

## Backend

Nenhuma dependência: fase, desfecho e causa já vêm no estado da partida.

Somente planejamento e documentação. Sem implementação nem testes automatizados.

## Commit sugerido

`docs/t-406 and t-407 plan random event screen rework`
