# 333 — T-239 · Popover e menu das cartas

- Data 2026-12-11
- Horas da sessão `null`
- Requisito REQ-244, spec v2.26

O popover prioriza a lateral que comporta a largura e tem mais espaço. Quando a largura pede uma posição acima ou abaixo da carta, usa o lado com mais espaço. Se o espaço vertical disponível for menor que a altura do conteúdo e que 160 px, centraliza na janela. A altura disponível limita a rolagem vertical do detalhe. O tooltip acompanha a âncora durante a rolagem e é renderizado acima do detalhe em uma camada própria. Esc fecha primeiro a ajuda.

A raridade aparece em texto, com a moldura vazia da categoria removida do detalhe. Cada habilidade agrupa seus campos e efeitos em uma seção. As ações de zona reaproveitam a ajuda do formulário e ganham exemplos. Atributos ficam sem a opção de informações. A caixa de título aplica o vidro fosco da caixa de texto do frame. O clique esquerdo fixa a carta na mesa e o clique direito ou a tecla de contexto abre o menu.

Os componentes alterados estão em `src/ui/overlays/`, `src/ui/cards/`, `src/ui/CardFrame.tsx`, `src/ui/CardFrame.css`, `src/ui/Term.tsx`, `src/ui/Term.css` e `src/lab/editor/` (mesa, visualizador, prévia e formulário). Os textos de ações ficam em `src/ui/zoneActionHelp.ts`. Os seis [prints da revisão](../visual-references/correcoes-popover-cartas/) foram movidos com os hashes conferidos e a pasta `FIXES` foi removida.

## Verificação

- Vitest passou nos 20 arquivos afetados, com 414 testes na primeira rodada. A rodada final de cartas, frame, termos e overlays passou com 77 testes, incluindo agrupamento de habilidades, tooltip portado e centralização.
- Chromium com MSW passou nos 10 cenários de `tests/e2e/editor/card-enlarge.spec.ts`, incluindo as verificações em 1280×720 e 2560×1440. A checagem de tipos e o ESLint dos arquivos TypeScript alterados passaram. A porta 5173 foi liberada.

No Editor, abra as informações de Porto Cinzento pelo menu de contexto e pelo visualizador. A carta recebe foco ao sair do detalhe. Passe o cursor ou foque uma ação de zona. A ajuda mostra o impacto e um exemplo sem aumentar a área de rolagem. Em uma janela estreita, teste com a carta próxima das bordas. O detalhe deve continuar legível e o botão Fechar deve ficar acessível.

A pausa do Momento 2 continua vigente.

## Ajuste dos termos de mercado em 2026-12-11

- Horas da sessão `null`
- REQ-03, REQ-72 e REQ-244

O catálogo em `src/ui/terms.ts` ganhou as definições de Preço, Preço de estoque e Lote. Os rótulos em `src/ui/cards/parts.tsx`, `ItemCard.tsx` e `EquipmentCard.tsx` usam o componente `Term` no popover de informações.

`DetailCard.test.tsx` cobre mouse, foco, associação acessível e fechamento por Esc. `Term.test.tsx` cobre as entradas do catálogo. Passaram 124 testes de cartas, termos e overlays, além da checagem de tipos e do ESLint dos arquivos alterados. A rodada ampliada encontrou uma falha já reproduzida com o catálogo original em `TermText.test.tsx`, no destaque de Defesa na habilidade.

Para revisão visual no Editor, abra as informações de Fio de Seda e passe o mouse sobre Preço e Preço de estoque. A ajuda deve aparecer acima do popover e explicar o multiplicador e o preço base em ouro. Em uma carta com lote maior que um, como Flechas, foque Lote pelo teclado e pressione Esc. A ajuda deve fechar e o popover deve continuar aberto. A revisão visual deste ajuste está pendente.
