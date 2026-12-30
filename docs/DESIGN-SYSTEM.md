# Design system

Tokens e componentes compartilhados do frontend (spec REQ-363). A vitrine em `/lab/componentes` (só no build de dev) mostra todos eles. A direção de arte está no README II.5; movimento, resoluções e acessibilidade, nas decisões D-09, D-17 a D-19, D-21 e D-85 da spec.

## Como usar

1. Antes de escrever uma tela nova, procure aqui o componente que já faz o que ela precisa.
2. Cor, fonte, tamanho de texto, espaço e duração vêm só dos tokens de [`src/ui/tokens.css`](../src/ui/tokens.css).
3. Componente novo em `src/ui/` entra em [`src/lab/designSystem/catalog.tsx`](../src/lab/designSystem/catalog.tsx) e numa tabela abaixo. Token novo entra na tabela de tokens. O teste `catalog.test.tsx` falha sem isso.

O teste confere os componentes de `src/ui`. Componentes de uma área só, em `src/features/`, ficam fora do catálogo.

## Tokens

### Cor (tema escuro único, D-17)

| Token                 | Quando usar                                 |
| --------------------- | ------------------------------------------- |
| `--color-bg`          | Fundo da página.                            |
| `--color-surface`     | Painéis, cartas, tooltips.                  |
| `--color-border`      | Contorno decorativo, nunca informativo.     |
| `--color-text`        | Texto principal.                            |
| `--color-text-muted`  | Texto secundário.                           |
| `--color-accent`      | Destaque de termos do jogo e da zona atual. |
| `--color-danger`      | Erro e perigo.                              |
| `--color-focus`       | Contorno de foco.                           |
| `--color-interaction` | Contorno de interação disponível (REQ-296). |

### Tipografia (D-18)

| Token          | Quando usar                                              |
| -------------- | -------------------------------------------------------- |
| `--font-title` | Cinzel Decorative: títulos e rótulos curtos.             |
| `--font-body`  | IM Fell English: texto corrido, efeitos, dicas, valores. |
| `--text-sm`    | Apoio: legendas e explicações.                           |
| `--text-md`    | Texto corrido.                                           |
| `--text-lg`    | Destaque dentro de um painel.                            |
| `--text-title` | Título de tela.                                          |

A fonte raiz acompanha o monitor (`src/index.css`), então tudo em `rem` escala junto.

### Espaçamento (relativo à fonte raiz, D-19)

| Token       | Quando usar                      |
| ----------- | -------------------------------- |
| `--space-1` | Entre ícone e rótulo.            |
| `--space-2` | Entre controles do mesmo grupo.  |
| `--space-3` | Entre linhas de um bloco.        |
| `--space-4` | Padrão: preenchimento de painel. |
| `--space-6` | Entre blocos.                    |
| `--space-8` | Entre seções da tela.            |

### Movimento (D-21)

| Token               | Quando usar                         |
| ------------------- | ----------------------------------- |
| `--duration-micro`  | Resposta a ponteiro e foco.         |
| `--duration-screen` | Troca de tela e abertura de painel. |
| `--duration-max`    | Teto de qualquer animação.          |
| `--easing-standard` | Curva padrão das transições em CSS. |

## Componentes

A coluna "Arquivo" é o caminho a partir de `src/ui/`.

### Ícones, termos e imagens

| Componente      | Arquivo             | Variantes                           | Quando usar                                                     |
| --------------- | ------------------- | ----------------------------------- | --------------------------------------------------------------- |
| `AnySymbolIcon` | `AnySymbolIcon.tsx` | `count`                             | Custo de "símbolos quaisquer".                                  |
| `AttributeIcon` | `AttributeIcon.tsx` | um por atributo                     | Atributo só pelo ícone, onde o nome não cabe.                   |
| `ModifierIcon`  | `ModifierIcon.tsx`  | com e sem `value`; `detail` na dica | Modificador de combate ou de equipamento.                       |
| `ResourceIcon`  | `ResourceIcon.tsx`  | `label`, `trend`, `inline`          | Ouro, vida, Vigor, Pico e outros recursos, com ganho ou perda.  |
| `HelpIcon`      | `HelpIcon.tsx`      | única                               | Imagem do "?" dentro de um botão de ajuda próprio.              |
| `HelpBadge`     | `HelpBadge.tsx`     | dica; popover quando cita o README  | Ajuda "?" ao lado de um campo ou ação.                          |
| `Term`          | `Term.tsx`          | `label` para outra flexão           | Um termo do glossário dentro de um texto da tela.               |
| `TermText`      | `TermText.tsx`      | única                               | Texto vindo de dados, para destacar os termos dele.             |
| `HintTerm`      | `HintTerm.tsx`      | `label`                             | Termo com dica em três partes: o que é, como funciona, exemplo. |
| `CardCategory`  | `CardCategory.tsx`  | com arte; arte pendente             | Categoria de carta: ícone, imagem e rótulo juntos.              |
| `BackButton` | `BackButton.tsx` | botão; link para o início | Voltar à tela de origem, numa tela aberta de vários lugares. |
| `RemoteImage`   | `RemoteImage.tsx`   | imagem; substituto                  | Qualquer imagem por URL recebida do backend.                    |

### Superfícies, listas e formulários

| Componente          | Arquivo                 | Variantes                        | Quando usar                                                         |
| ------------------- | ----------------------- | -------------------------------- | ------------------------------------------------------------------- |
| `GlassPanel`        | `GlassPanel.tsx`        | `className` soma estilo          | Painel de vidro fosco em formulários e no Novo jogo.                |
| `Carousel`          | `Carousel.tsx`          | com e sem botões, conforme caiba | Fileira de cartas que pode não caber (os botões falam em "cartas"). |
| `ClassSelector`     | `ClassSelector.tsx`     | classe inteira, parcial          | Escolher classes e especializações no Editor.                       |
| `EditableList`      | `EditableList.tsx`      | adicionar, editar, reordenar     | Lista curta de itens simples num formulário.                        |
| `ListTable`         | `ListTable.tsx`         | ver, editar, remover, ordenar    | Lista de itens com várias informações num formulário.               |
| `ReadOnlyFields`    | `ReadOnlyFields.tsx`    | valor; vazio como "—"            | Ver os campos de um item sem editar.                                |
| `OptionExplanation` | `OptionExplanation.tsx` | some sem explicação              | Explicar a opção escolhida num seletor.                             |
| `ZoneAction`        | `ZoneAction.tsx`        | atributos de `button`            | Ação do popover da zona, com o "?" no botão.                        |
| `ScrollToTop`       | `ScrollToTop.tsx`       | aparece após rolar               | Voltar ao topo em telas longas; já está no app.                     |
| `StepperModal`      | `StepperModal.tsx`      | avançar travado, concluir        | Fluxo em etapas dentro de um modal.                                 |
| `StepSection`       | `StepperModal.tsx`      | única                            | Seção com título dentro de uma etapa.                               |

### Sobreposições, avisos e regras

| Componente        | Arquivo                     | Variantes                                                   | Quando usar                                          |
| ----------------- | --------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| `Modal`           | `overlays/Modal.tsx`        | `narrow`, `medium`, `wide`; `dismissible`, `bare`           | Escolha ou leitura que para o resto da tela.         |
| `CloseButton`     | `overlays/CloseButton.tsx`  | única                                                       | O "X" de modais e popovers.                          |
| `Popover`         | `overlays/Popover.tsx`      | `preferSide`, `towardCenter`                                | Conteúdo com controles preso a um elemento.          |
| `Tooltip`         | `overlays/Tooltip.tsx`      | junto do controle; `nearPointer`, com `avoid`               | Texto curto sem controles, por ponteiro ou foco.     |
| `ToastStack`      | `toast/ToastStack.tsx`      | `normal`, `attention`; `icon`, `detail`, `sticky`; `others`; `memory` de `useToastMemory`, em quem não desmonta | Resultado de uma ação na partida.                    |
| `DeckPile` | `src/features/party/DeckPile.tsx` | sem variantes | Pilha do deck na etapa Build. |
| `DiscardViewer` | `src/features/party/DiscardViewer.tsx` | sem variantes | Cartas do descarte em carrossel. |
| `FoundCard` | `src/features/party/FoundCard.tsx` | sem variantes | Carta achada em Vasculhar, no centro da mesa. |
| `WatchBar` | `src/features/party/WatchBar.tsx` | sem variantes | Pular e velocidade na vez dos outros. |
| `HelperSheet` | `src/features/party/HelperSheet.tsx` | sem variantes | Ficha de consulta do ajudante de IA. |
| `EscapeBanner` | `src/features/party/EscapeBanner.tsx` | sem variantes | "Fuga!" sobre a tela, no evento e no combate. |
| `HighlightedText` | `toast/HighlightedText.tsx` | única                                                       | Destacar nomes e números numa mensagem.              |
| `RulesModal`      | `rules/RulesModal.tsx`      | por seção                                                   | Abrir as regras na seção citada.                     |
| `RulesText`       | `rules/RulesText.tsx`       | com e sem `section`                                         | Texto das regras, carregado sob demanda.             |
| `RulesBody`       | `rules/RulesBody.tsx`       | com e sem `section`                                         | Só por dentro de `RulesText`, que o carrega à parte. |

### Cartas inteiras

| Componente             | Arquivo                          | Variantes                                    | Quando usar                                           |
| ---------------------- | -------------------------------- | -------------------------------------------- | ----------------------------------------------------- |
| `FullCard`             | `cards/FullCard.tsx`             | simples, `expanded` (atributo), `framed`     | Mostrar uma carta de qualquer tipo.                   |
| `FramedCard`           | `cards/FramedCard.tsx`           | edição; na partida                           | Carta no frame PSX.                                   |
| `CardFrame`            | `CardFrame.tsx`                  | completo, `compact`, `body`, `enemyCarousel` | Só a partir de dados já montados pelo `cardFace`.     |
| `DetailCard`           | `cards/DetailCard.tsx`           | `framed`; com menu de ações                  | Carta que abre o detalhe.                             |
| `DetailEventCard`      | `cards/DetailEventCard.tsx`      | antes e depois do desfecho                   | Carta do encontro na partida.                         |
| `CardStage`            | `cards/CardStage.tsx`            | com e sem explicações                        | Conteúdo do detalhe ampliado.                         |
| `CardInfoPopover`      | `cards/CardInfoPopover.tsx`      | `hideOutcomes`                               | Explicações da carta junto de um elemento.            |
| `AttributeCardPreview` | `cards/AttributeCardPreview.tsx` | única                                        | Carta de atributo em lista, ao lado de controles.     |
| `AttributeCard`        | `cards/AttributeCard.tsx`        | `expanded`                                   | Carta de atributo sem o frame. Prefira `FullCard`.    |
| `EquipmentCard`        | `cards/EquipmentCard.tsx`        | refino e encantamento                        | Carta de equipamento sem o frame. Prefira `FullCard`. |
| `ItemCard`             | `cards/ItemCard.tsx`             | consumível, ferramenta, receita              | Carta de item sem o frame. Prefira `FullCard`.        |
| `MountCard`            | `cards/MountCard.tsx`            | única                                        | Carta de montaria sem o frame. Prefira `FullCard`.    |
| `ZoneCard`             | `cards/ZoneCard.tsx`             | mercado, ferreiro                            | Carta de zona sem o frame. Prefira `FullCard`.        |
| `DimensionCard`        | `cards/DimensionCard.tsx`        | com e sem conclusão                          | Carta de Dimensão sem o frame. Prefira `FullCard`.    |
| `RandomEventCard`      | `cards/RandomEventCard.tsx`      | única                                        | Carta de evento aleatório sem o frame.                |
| `CombatEventCard`      | `cards/CombatEventCard.tsx`      | única                                        | Carta de evento de combate sem o frame.               |

### Partes de carta

Usadas por dentro das cartas. Numa tela nova, prefira a carta inteira.

| Componente         | Arquivo                     | Variantes                                         | Quando usar                                                                |
| ------------------ | --------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------- |
| `AbilityBlockView` | `CardFrame.tsx`             | executável; de texto                              | Bloco de habilidade dentro do frame.                                       |
| `EnemyIconList`    | `CardFrame.tsx`             | única                                             | Fileira de ícones de um inimigo.                                           |
| `Marquee`          | `CardFrame.tsx`             | `focusable`, `reduced`                            | Título de uma linha que pode não caber. A animação vem do CSS de quem usa. |
| `EffectIcons`      | `cards/EffectIcons.tsx`     | com rótulo e seta                                 | Efeito mostrado por ícones.                                                |
| `EnemyBlock`       | `cards/CombatEventCard.tsx` | completo; na partida, com `block` e só o revelado | Ficha impressa de um inimigo.                                              |
| `EnemyPhaseList`   | `cards/CombatEventCard.tsx` | some sem fases                                    | Fases de um inimigo.                                                       |
| `CombatEventFace`  | `cards/CombatEventFace.tsx` | `edit`, `inGame`; carrossel                       | Corpo do evento de combate no frame.                                       |
| `RandomEventFace`  | `cards/RandomEventFace.tsx` | `edit`, `inGame`                                  | Corpo do evento aleatório no frame.                                        |
| `OutcomeBlock`     | `cards/RandomEventFace.tsx` | `good`, `bad`                                     | Um desfecho com as recompensas.                                            |
| `EventFaceBlocks`  | `cards/RandomEventFace.tsx` | `edit`, `inGame`                                  | Blocos do corpo do evento, com entrada em cascata.                         |
| `RewardCard`       | `cards/RandomEventFace.tsx` | `search`, `alwaysCount`                           | Miniatura de uma carta recebida.                                           |
| `CardFrame`        | `cards/parts.tsx`           | com e sem raridade e flavor                       | Moldura simples, com o nome como título.                                   |
| `InfoColumns`      | `cards/parts.tsx`           | uma ou duas colunas                               | Corpo da carta no popover de informações.                                  |
| `LabeledList`      | `cards/parts.tsx`           | some quando vazia                                 | Lista rotulada dentro da carta.                                            |
| `ScavengeTool`     | `cards/parts.tsx`           | some sem ferramenta                               | "Coletada com".                                                            |
| `PriceAdjust`      | `cards/parts.tsx`           | única                                             | Ajuste de preço.                                                           |
| `MarketFieldLabel` | `cards/parts.tsx`           | texto; termo no popover                           | Rótulo de campo do mercado.                                                |
| `CardName`         | `cards/parts.tsx`           | "…", nome, id em erro                             | Nome de uma carta a partir do id.                                          |
| `CollectionName`   | `cards/parts.tsx`           | nome; id                                          | Nome de uma coleção a partir do id.                                        |
| `Tags`             | `cards/parts.tsx`           | some quando vazia                                 | Etiquetas da carta.                                                        |
| `Abilities`        | `cards/parts.tsx`           | resumo, ficha no popover                          | Lista de habilidades.                                                      |
| `RuleBlock`        | `cards/parts.tsx`           | `terms`                                           | Texto de regra com título.                                                 |
| `EventOutcomes`    | `cards/parts.tsx`           | `noEscape`                                        | Coisa boa, coisa ruim e "Sem fuga".                                        |
| `Effects`          | `cards/parts.tsx`           | some quando vazia                                 | Lista de efeitos.                                                          |
| `Materials`        | `cards/parts.tsx`           | some quando vazia                                 | Materiais como "2× nome".                                                  |
