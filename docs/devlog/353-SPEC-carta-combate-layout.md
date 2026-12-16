# SPEC — Layout da carta de evento de combate

- ID: SPEC (planejamento de T-247 e T-248)
- FEAT: nenhuma
- Data: 2026-12-15
- Status: concluída (aprovada pelo autor em 2026-12-15)
- Spec: v2.39, com REQ-252, D-133, T-247 e T-248 · Contrato: sem mudança

## Objetivo

Aproximar a carta de evento de combate do layout da carta de evento aleatório (REQ-245). Os desfechos passam a usar os mesmos blocos. Os ícones de tipo, vida, comportamento e elemento ficam no canto superior direito. A faixa rolante de estatísticas sai, e os modificadores passam para uma grade de duas colunas no corpo.

## Decisões do autor (2026-12-15)

- O corpo fica sobre a arte, como no aleatório, sem caixa de texto.
- Com vários inimigos, cada inimigo tem um bloco no corpo e uma fileira no canto.
- Só a base da vida mostra número. As bases de tipo, comportamento e elemento não têm texto, e o tooltip informa o nome.
- A grade mostra os 7 modificadores, inclusive os de valor zero, e também o Vigor quando ele não for nulo.
- Cada tipo tem seu próprio ícone.
- O elemento fica ao lado dos ícones do canto.
- O subtítulo continua como "Criatura · Categoria".
- Até a entrega das artes, os ícones usam os emojis de [ICONES-DE-COMBATE](../ICONES-DE-COMBATE.md).

## Arquivos

- `docs/SPEC-FRONTEND.md`

## Próximo passo

Depois da aprovação, a implementação começa com `/tarefa T-247` e segue com `/tarefa T-248`.
