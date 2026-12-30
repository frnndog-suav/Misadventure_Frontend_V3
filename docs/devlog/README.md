# Devlog

Registro de cada etapa do frontend, escrito para que **outra IA consiga replicar o projeto** lendo as entradas em ordem.

## Formato de uma entrada (`NNN-<ID>-<slug>.md`)

- **Cabeçalho:** ID (`FUND`, `T-xx`, `UX-nn`…), FEAT do roadmap, data (AAAA-MM-DD), status (`aguardando revisão` | `concluída`), versão da spec e do contrato.
- **Objetivo**
- **Decisões** (e onde estão: `D-xx`, `REQ-xx`, seção do contrato)
- **Passos e comandos** (comandos completos, instalações com versão)
- **Arquivos** (criados / alterados)
- **Como verificar** (o que o autor vê no produto e os comandos)
- **Problemas** (e como foram resolvidos)
- **Checks** (resultado real, com números)
- **Backend** (dependência do outro lado e o Aviso de backend dado, ou "nenhuma dependência")
- **Commit sugerido**

## Registro de tempo

O tempo gasto no desenvolvimento fica em [`tempo.html`](tempo.html): um arquivo só, com os dados (array `SESSOES` no topo) e a visualização (abrir no navegador — totais, dias, período e horas por etapa). Uma linha por sessão de trabalho: `{ data, horas, etapa, nota }`; `horas: null` enquanto não souber. Quem fecha a etapa registra a data, a etapa e a nota em `tempo.html`. Sem medição, deixe `horas` como `null`. O autor fecha as horas da sessão.

## Marcos jogáveis

- [Registro 151 — Pausa antes do multiplayer online](151-pausa-antes-do-multiplayer.md)

O [painel de tempo e progresso](tempo.html#titulo-marcos) mostra o avanço do frontend nos três marcos jogáveis e as [estimativas do trabalho restante](tempo.html#titulo-estimativas). Ao validar uma feature, atualize a data, as contagens e os destaques com base no roadmap. Revise as horas restantes em `ESTIMATIVAS` quando uma tarefa fechar ou o escopo mudar. O critério de progresso está no [registro 134](134-marcos-jogaveis.md) e as premissas de estimativa estão no [registro 135](135-estimativas-de-desenvolvimento.md).

## Índice

| Nº  | ID       | Título                                                                            | Status    |
| --- | -------- | --------------------------------------------------------------------------------- | --------- |
| 000 | FUND     | [Fundação: agentes, skills, specs, roadmap e contrato](000-FUND-fundacao.md)      | concluída |
| 001 | T-01     | [Ferramentas de qualidade](001-T-01-ferramentas-de-qualidade.md)                  | concluída |
| 002 | AUDIT    | [Vulnerabilidades do npm audit](002-AUDIT-vulnerabilidades-npm.md)                | concluída |
| 003 | T-02     | [Guarda de `src/`](003-T-02-guarda-de-src.md)                                     | concluída |
| 004 | T-03     | [Esqueleto do app](004-T-03-esqueleto-do-app.md)                                  | concluída |
| 005 | CONTRATO | [FEAT-01, endpoint mínimo proposto](005-CONTRATO-feat-01-endpoint-minimo.md)      | concluída |
| 006 | TEMPO    | [Registro de tempo de desenvolvimento](006-TEMPO-registro-de-tempo.md)            | concluída |
| 007 | T-04     | [Consumo do GET /health na rota inicial](007-T-04-consumo-do-health.md)           | concluída |
| 008 | T-05     | [Tokens, tema escuro e tipografia](008-T-05-tokens-tema-e-tipografia.md)          | concluída |
| 009 | T-06     | [Termo do jogo com destaque e tooltip](009-T-06-termo-com-tooltip.md)             | concluída |
| 010 | T-07     | [Carta com categoria e convenção de imagens](010-T-07-carta-com-categoria.md)     | concluída |
| 011 | CONTRATO | [FEAT-03 acordado](011-CONTRATO-feat-03-acordado.md)                              | concluída |
| 012 | SPEC     | [FEAT-03 planejada](012-SPEC-feat-03-planejada.md)                                | concluída |
| 013 | T-08     | [Cliente da configuração do laboratório](013-T-08-cliente-lab-config.md)          | concluída |
| 014 | T-09     | [Rota do laboratório só no dev](014-T-09-rota-lab-so-dev.md)                      | concluída |
| 015 | T-10     | [Tela de configuração do laboratório](015-T-10-tela-config-lab.md)                | concluída |
| 016 | RETORNO  | [FEAT-03 validada contra o backend real](016-RETORNO-feat-03-validada.md)         | concluída |
| 017 | RETORNO  | [FEAT-04 planejada e contrato acordado](017-RETORNO-feat-04-contrato-acordado.md) | concluída |
| 018 | T-11     | [Cliente do catálogo](018-T-11-cliente-do-catalogo.md)                            | concluída |
| 019 | T-12 | [Categorias e rótulos](019-T-12-categorias-e-rotulos.md) | concluída |
| 020 | T-13 | [Cartas de atributo, equipamento e item](020-T-13-cartas-atributo-equipamento-item.md) | concluída |
| 021 | T-14 | [Cartas de zona e de evento](021-T-14-cartas-zona-evento.md) | concluída |
| 022 | T-15 | [Seção Catálogo no laboratório](022-T-15-catalogo-no-laboratorio.md) | concluída |
| 023 | RETORNO | [FEAT-04 validada contra o backend real](023-RETORNO-feat-04-validada.md) | concluída |
| 024 | T-16 | [Cliente da campanha](024-T-16-cliente-da-campanha.md) | concluída |
| 025 | T-17 | [Menu inicial e abandonar](025-T-17-menu-inicial-e-abandonar.md) | concluída |
| 026 | T-18 | [Novo jogo](026-T-18-novo-jogo.md) | concluída |
| 027 | T-19 | [Grupo em sessão](027-T-19-grupo-em-sessao.md) | concluída |
| 028 | RETORNO | [FEAT-05 validada contra o backend real](028-RETORNO-feat-05-validada.md) | concluída |
| 029 | FUND | [FEAT-30: acabamento visual](029-FUND-feat-30-acabamento-visual.md) | concluída |
| 030 | T-20 | [Cliente do editor](030-T-20-cliente-do-editor.md) | concluída |
| 031 | T-21 | [Rota do editor e coleções](031-T-21-editor-colecoes.md) | concluída |
| 032 | T-22 | [Lista de cartas](032-T-22-lista-de-cartas.md) | concluída |
| 033 | T-23 | [Formulário de carta: base, zona e atributo](033-T-23-formulario-de-carta.md) | concluída |
| 034 | T-24 | [Formulários de equipamento e item](034-T-24-formularios-equipamento-item.md) | concluída |
| 035 | T-25 | [Formulários de evento aleatório e de combate](035-T-25-formularios-de-evento.md) | concluída |
| 036 | T-26 | [Publicar, duplicar e excluir carta](036-T-26-publicar-duplicar-excluir.md) | concluída |
| 037 | T-27 | [Validar como dimensão, exportar e importar](037-T-27-validar-exportar-importar.md) | concluída |
| 100 | T-73 | [Abrir booster no Preparar e no cofre](100-T-73-abrir-booster.md) | concluída |
| 038 | RETORNO | [FEAT-31 validada contra o backend real](038-RETORNO-feat-31-validada.md) | concluída |
| 039 | T-28 | [Cliente alinhado à FEAT-06](039-T-28-cliente-feat-06.md) | concluída |
| 040 | T-29 | [Laboratório e catálogo alinhados à FEAT-06](040-T-29-laboratorio-catalogo-feat-06.md) | concluída |
| 041 | T-30 | [Escolha de classe no "Novo jogo"](041-T-30-escolha-de-classe.md) | concluída |
| 042 | T-31 | [Partida preparada na tela do grupo](042-T-31-partida-preparada.md) | concluída |
| 043 | T-32 | [Cliente do editor: classes e Carta de Dimensão](043-T-32-cliente-editor-classes.md) | concluída |
| 044 | T-33 | [Editor: Carta de Dimensão e forma das setas](044-T-33-editor-dimensao-setas.md) | concluída |
| 045 | T-34 | [Classes no editor](045-T-34-classes-no-editor.md) | concluída |
| 046 | RETORNO | [FEAT-06 validada contra o backend real](046-RETORNO-feat-06-validada.md) | concluída |
| 047 | T-35 | [Cliente da FEAT-07](047-T-35-cliente-feat-07.md) | concluída |
| 048 | T-36 | [Mapa na tela do grupo](048-T-36-mapa-tela-grupo.md) | concluída |
| 049 | T-37 | [Movimentar](049-T-37-movimentar.md) | concluída |
| 050 | RETORNO | [FEAT-07 validada contra o backend real](050-RETORNO-feat-07-validada.md) | concluída |
| 051 | T-38 | [Cliente da FEAT-08](051-T-38-cliente-feat-08.md) | concluída |
| 052 | T-39 | [A vez e Encerrar a vez](052-T-39-a-vez-encerrar.md) | concluída |
| 053 | T-40 | [Alinhar Movimentar às ações disponíveis](053-T-40-movimentar-acoes-disponiveis.md) | concluída |
| 054 | RETORNO | [FEAT-08 validada contra o backend real](054-RETORNO-feat-08-validada.md) | concluída |
| 055 | T-41 | [Cliente da FEAT-09](055-T-41-cliente-feat-09.md) | concluída |
| 056 | T-42 | [Laboratório, build e pasta](056-T-42-build-e-pasta.md) | concluída |
| 057 | T-43 | [Recuperar](057-T-43-recuperar.md) | concluída |
| 058 | T-44 | [Ajustar deck](058-T-44-ajustar-deck.md) | concluída |
| 059 | RETORNO | [FEAT-09 validada contra o backend real](059-RETORNO-feat-09-validada.md) | concluída |
| 060 | T-45 | [Cliente da FEAT-10](060-T-45-cliente-feat-10.md) | concluída |
| 061 | T-46 | [Inventário, equipamentos e bolsa](061-T-46-inventario-equipamentos-bolsa.md) | concluída |
| 062 | T-47 | [Preparar](062-T-47-preparar.md) | concluída |
| 063 | T-48 | [Doação do laboratório](063-T-48-doacao-do-laboratorio.md) | concluída |
| 064 | RETORNO | [FEAT-10 validada contra o backend real](064-RETORNO-feat-10-validada.md) | concluída |
| 065 | T-49 | [Cliente da FEAT-32](065-T-49-cliente-feat-32.md) | concluída |
| 066 | T-50 | [Laboratório e catálogo da FEAT-32](066-T-50-laboratorio-catalogo-feat-32.md) | concluída |
| 067 | T-51 | [Editor: ferramentas e decks de recompensas](067-T-51-editor-ferramentas-decks.md) | concluída |
| 068 | T-52 | [Cofre na tela do grupo e Vasculhar](068-T-52-cofre-e-vasculhar.md) | concluída |
| 069 | T-53 | [Usar cofre](069-T-53-usar-cofre.md) | concluída |
| 070 | RETORNO | [FEAT-32 validada contra o backend real](070-RETORNO-feat-32-validada.md) | concluída |
| 071 | RETORNO | [FEAT-11 recebida, validação integrada pendente](071-RETORNO-feat-11-pendente.md) | concluída |
| 072 | T-54 | [Cliente e fixtures de efeitos](072-T-54-cliente-efeitos.md) | concluída |
| 073 | T-55 | [Cartas e editor de efeitos](073-T-55-cartas-e-editor-de-efeitos.md) | concluída |
| 074 | T-56 | [Status e ativação na partida](074-T-56-status-e-ativacao.md) | concluída |
| 075 | T-57 | [FEAT-11 validada contra o backend real](075-T-57-feat-11-validada.md) | concluída |
| 076 | T-58 | [Cliente e fixtures de eventos aleatórios](076-T-58-cliente-eventos-aleatorios.md) | concluída |
| 077 | T-59 | [Catálogo, editor e configuração de eventos aleatórios](077-T-59-catalogo-editor-configuracao-eventos.md) | concluída |
| 078 | T-60 | [Encontro de evento aleatório na tela do grupo](078-T-60-encontro-evento-aleatorio.md) | concluída |
| 079 | T-61 | [Recompensas pendentes e Vasculhar](079-T-61-recompensas-e-vasculhar.md) | concluída |
| 080 | T-62 | [Primeira rodada contra o backend real](080-T-62-validacao-parcial-feat-12.md) | validação parcial |
| 081 | T-62 | [FEAT-12 validada contra o backend real](081-T-62-feat-12-validada.md) | concluída |
| 082 | T-63 | [Cliente e fixtures da FEAT-13](082-T-63-cliente-feat-13.md) | concluída |
| 083 | T-64 | [Catálogo, editor e laboratório da FEAT-13](083-T-64-catalogo-editor-laboratorio-feat-13.md) | concluída |
| 084 | T-65 | [Tela e ações de combate solo](084-T-65-tela-acoes-combate-solo.md) | concluída |
| 085 | T-66 | [Escolha de efeitos disparados](085-T-66-escolha-efeitos-disparados.md) | concluída |
| 086 | T-67 | [Validação parcial da FEAT-13](086-T-67-validacao-integrada-feat-13.md) | validação parcial |
| 087 | T-68 | [Cliente e fixtures MSW da FEAT-14](087-T-68-cliente-feat-14.md) | concluída |
| 088 | FEAT-14 | [Interface de nocaute e respawn](088-feat-14-interface-nocaute-respawn.md) | concluída |
| 089 | FEAT-15 | [Planejamento e proposta de contrato](089-feat-15-planejamento.md) | acordo confirmado na v0.73 |
| 090 | T-69 | [Cliente e fixtures MSW da FEAT-15](090-T-69-cliente-feat-15.md) | concluída |
| 091 | FEAT-15 | [Interface de missões e progressão de classes](091-feat-15-interface-missoes.md) | concluída |
| 092 | FEAT-15 | [Pico de conclusão de missão](092-feat-15-pico-conclusao.md) | concluída |
| 093 | RETORNO | [FEAT-15 validada contra o backend real](093-feat-15-validacao-integrada.md) | concluída |
| 094 | RETORNO | [FEAT-16: contrato acordado](094-RETORNO-feat-16-contrato-acordado.md) | acordado na v0.80 |
| 095 | RETORNO | [FEAT-16: implementado no backend](095-RETORNO-feat-16-implementado-be.md) | v0.81; validação aguarda o FE |
| 096 | FEAT-16 | [Planejamento do Mercado na spec](096-feat-16-planejamento.md) | aprovada |
| 097 | FEAT-16 | [T-70: cliente e fixtures MSW do Mercado](097-T-70-cliente-feat-16.md) | concluída |
| 098 | T-71 | [Laboratório, catálogo e editor do Mercado](098-T-71-laboratorio-catalogo-editor-feat-16.md) | concluída |
| 099 | T-72 | [Ir ao Mercado na tela do grupo](099-T-72-ir-ao-mercado-tela-do-grupo.md) | concluída |
| 100 | T-73 | [Abrir booster no Preparar e no cofre](100-T-73-abrir-booster.md) | concluída |
| 101 | T-74 | [Validação integrada da FEAT-16](101-T-74-validacao-integrada-feat-16.md) | concluída |
| 102 | FEAT-16 | [Fechamento da FEAT-16](102-feat-16-fechamento.md) | concluída |
| 103 | FEAT-17 | [Planejamento do ferreiro na spec](103-feat-17-planejamento.md) | concluída |
| 104 | T-75 | [Cliente e fixtures MSW do ferreiro](104-T-75-cliente-feat-17.md) | concluída |
| 105 | T-76 | [Laboratório, catálogo e editor do ferreiro](105-T-76-laboratorio-catalogo-editor-feat-17.md) | concluída |
| 106 | T-77 | [Estado do equipamento e venda por cópia](106-T-77-estado-equipamento-venda-feat-17.md) | concluída |
| 107 | T-78 | [Ir ao Ferreiro e Oficina: seção e lote](107-T-78-ferreiro-oficina-feat-17.md) | concluída |
| 108 | T-79 | [Validação integrada da FEAT-17](108-T-79-validacao-integrada-feat-17.md) | concluída |
| 109 | SPEC | [Planejamento da FEAT-18](109-feat-18-planejamento.md) | aprovada pelo autor |
| 110 | T-80 | [Cliente e fixtures MSW da montaria](110-T-80-cliente-feat-18.md) | concluída |
| 111 | T-81 | [Laboratório, catálogo e editor da montaria](111-T-81-laboratorio-catalogo-editor-feat-18.md) | concluída |
| 112 | T-82 | [Montaria na tela do grupo e Transferir](112-T-82-montaria-grupo-transferir-feat-18.md) | concluída |
| 113 | T-83 | [Movimentar com montaria](113-T-83-movimentar-montaria-feat-18.md) | concluída |
| 114 | T-84 | [Estábulo](114-T-84-estabulo-feat-18.md) | concluída |
| 115 | T-85 | [Destinos prontos e descarte com montaria](115-T-85-destinos-descarte-montaria-feat-18.md) | concluída |
| 116 | T-86 | [Efeitos e habilidades da montaria](116-T-86-efeitos-habilidades-montaria-feat-18.md) | concluída |
| 117 | T-88 | [Alinhar o cliente ao CONTRATO v0.92](117-T-88-alinhar-contrato-v092-feat-18.md) | concluída |
| 118 | T-87 | [Validação integrada da FEAT-18](118-T-87-validacao-integrada-feat-18.md) | concluída |
| 119 | T-89 | [Cliente e fixtures MSW da conclusão da dimensão](119-T-89-cliente-feat-19.md) | concluída |
| 120 | T-90 | [Laboratório, catálogo e editor da conclusão](120-T-90-laboratorio-catalogo-editor-feat-19.md) | concluída |
| 121 | T-91 | [Itens de conclusão e requisito na tela do grupo](121-T-91-conclusao-tela-do-grupo-feat-19.md) | concluída |
| 122 | T-92 | [Ação e painel de conclusão da dimensão](122-T-92-acao-painel-conclusao-feat-19.md) | concluída |
| 123 | T-93 | [Resultado do combate do chefe final](123-T-93-resultado-chefe-final-feat-19.md) | concluída |
| 124 | T-94 | [Save congelado](124-T-94-save-congelado-feat-19.md) | concluída |
| 125 | T-95 | [Validação integrada da FEAT-19](125-T-95-validacao-integrada-feat-19.md) | concluída |
| 126 | FEAT-33 | [Planejamento aprovado e contrato proposto](126-feat-33-planejamento.md) | concluída |
| 127 | T-96 | [Cliente e fixtures MSW da FEAT-33](127-T-96-cliente-msw-feat-33.md) | concluída |
| 128 | T-97 | [Carta de Dimensão no catálogo e no editor](128-T-97-dimensao-catalogo-editor-feat-33.md) | concluída |
| 129 | T-98 | [Mercado e abertura com múltiplas coleções](129-T-98-mercado-abertura-feat-33.md) | concluída |
| 130 | T-99 | [Validação integrada da FEAT-33](130-T-99-validacao-integrada-feat-33.md) | concluída |
| 131 | FEAT-20 | [Planejamento aprovado e contrato proposto](131-feat-20-planejamento.md) | concluída |
| 132 | FEAT-20 | [Revisão da contraproposta do backend](132-feat-20-revisao-contrato.md) | concluída |
| 133 | FEAT-20 | [Aceite do contrato e liberação da T-100](133-feat-20-contrato-acordado.md) | concluída |
| 134 | DOC | [Progresso dos três marcos jogáveis](134-marcos-jogaveis.md) | concluída |
| 135 | DOC | [Estimativas de desenvolvimento e detalhes das etapas](135-estimativas-de-desenvolvimento.md) | concluída |
| 136 | T-104 | [Validação integrada da FEAT-20](136-t-104-validacao-integrada-feat-20.md) | cenários verificados, versão da API divergente |
| 137 | T-100 | [Cliente e fixtures MSW da FEAT-20](137-t-100-cliente-msw-feat-20.md) | concluída |
| 138 | T-101 | [Ajudantes de IA em Novo jogo](138-t-101-ajudantes-novo-jogo.md) | concluída |
| 139 | T-102 | [Composição e avanço automático dos ajudantes](139-t-102-composicao-avanco-ajudantes.md) | concluída |
| 140 | T-103 | [Prioridades dos ajudantes no laboratório](140-t-103-prioridades-ajudantes.md) | concluída |
| 141 | FEAT-21 | [P-02 aprovada e contrato proposto](141-feat-21-planejamento.md) | concluída |
| 142 | T-105 | [Contrato v1.13 e cliente com MSW](142-t-105-cliente-msw-feat-21.md) | cliente verificado com MSW |
| 143 | T-106 | [Apresentação sequencial das vezes dos ajudantes](143-t-106-apresentacao-sequencial-feat-21.md) | concluída com MSW |
| 144 | T-107 | [Recuperação e reenvio das vezes dos ajudantes](144-t-107-recuperacao-reenvio-feat-21.md) | concluída com MSW |
| 145 | T-108 | [Validação integrada da FEAT-21](145-t-108-validacao-integrada-feat-21.md) | concluída |
| 146 | FEAT-22 | [Planejamento e contrato proposto](146-feat-22-planejamento.md) | concluída |
| 147 | DOC | [Jogabilidade e situação das funcionalidades na timeline](147-timeline-jogabilidade.md) | concluída |
| 148 | T-109 | [Cliente e fixtures MSW da FEAT-22](148-t-109-cliente-msw-feat-22.md) | concluída com MSW |
| 149 | T-110 | [Recrutamento e pausa da IA na FEAT-22](149-t-110-recrutamento-e-pausa-feat-22.md) | concluída com MSW |
| 150 | T-111 | [Combate e recompensas em grupo na FEAT-22](150-t-111-combate-e-recompensas-feat-22.md) | concluída com MSW |
| 151 | T-112 | [Validação integrada parcial da FEAT-22](151-t-112-validacao-parcial-feat-22.md) | concluída |
| 152 | FEAT-30 | [Entrega visual da campanha solo](152-feat-30-entrega-visual-solo.md) | T-116 concluída com API real |
| 153 | FEAT-30 | [Referências para a revisão visual com IA](153-feat-30-referencias-visuais-ia.md) | referências registradas |
| 154 | FEAT-23 | [Planejamento aprovado da negociação](154-feat-23-planejamento.md) | concluída |
| 155 | T-117 | [Cliente HTTP e fixtures MSW da FEAT-23](155-t-117-cliente-msw-feat-23.md) | concluída com MSW |
| 156 | T-118 | [Oferta do humano na FEAT-23](156-t-118-oferta-humana-feat-23.md) | concluída com MSW |
| 157 | T-119 | [Decisão de negociação e retomada na FEAT-23](157-t-119-decisao-e-retomada-feat-23.md) | concluída com MSW |
| 158 | T-120 | [Validação da FEAT-23 com API real](158-t-120-api-real-feat-23.md) | concluída |
| 159 | FEAT-24 | [Planejamento aprovado das métricas da IA](159-feat-24-planejamento.md) | concluída |
| 160 | T-121 | [Cliente HTTP e fixtures MSW da FEAT-24](160-t-121-cliente-msw-feat-24.md) | concluída com MSW |
| 161 | T-122 | [Seção "Métricas da IA" no laboratório](161-t-122-tela-metricas-ia.md) | concluída com MSW |
| 162 | T-123 | [Validação da FEAT-24 com API real](162-t-123-api-real-feat-24.md) | concluída |
| 163 | T-124 | [Mesa, detalhe da carta e inventário recolhido](163-t-124-mesa-e-detalhe-da-carta.md) | concluída |
| 164 | T-125 | [Acabamento da criação e das vezes da IA](164-t-125-acabamento-criacao-e-vezes-ia.md) | concluída |
| 165 | T-126 | [Acabamento do recrutamento, do combate em grupo e da negociação](165-t-126-acabamento-combate-grupo-e-negociacao.md) | concluída |
| 166 | T-127 | [Acabamento das métricas no laboratório](166-t-127-acabamento-metricas-lab.md) | concluída |
| 167 | T-128 | [Campanha com IA validada e pausa obrigatória](167-t-128-campanha-ia-e-pausa.md) | concluída |
| 168 | T-129 | [Camadas sobrepostas](168-t-129-camadas-sobrepostas.md) | concluída |
| 169 | T-130 | [Detalhe da carta em tela inteira](169-t-130-detalhe-da-carta-tela-inteira.md) | concluída |
| 170 | T-131 | [Popover da zona com as ações](170-t-131-popover-da-zona.md) | concluída |
| 171 | T-132 | [Câmera do mapa](171-t-132-camera-do-mapa.md) | concluída |
| 172 | T-133 | [Estrutura do HUD e faixa de status](172-t-133-estrutura-do-hud.md) | concluída |
| 173 | T-134 | [Menu e Objetivo](173-t-134-menu-e-objetivo.md) | concluída |
| 174 | T-135 | [Relógio da vez](174-t-135-relogio-da-vez.md) | concluída |
| 175 | T-136 | [Ficha do jogador](175-t-136-ficha-do-jogador.md) | concluída |
| 176 | T-145 | [Arte da carta pelo id](176-t-145-arte-da-carta.md) | concluída |
| 177 | T-137 | [Botões de painel](177-t-137-botoes-de-painel.md) | concluída |
| 178 | T-138 | [Modificadores e equipamentos](178-t-138-modificadores-e-equipamentos.md) | concluída |
| 179 | T-139 | [Cofre em modal](179-t-139-cofre-em-modal.md) | concluída |
| 180 | T-140 | [Tooltip das ações](180-t-140-tooltip-das-acoes.md) | concluída |
| 181 | T-141 | [Contrato da composição e do avatar](181-t-141-contrato-composicao-avatar.md) | concluída |
| 182 | FEAT-34 | [FEAT-34 acordada](182-feat-34-acordado.md) | concluída |
| 183 | T-142 | [Composição e avatar com MSW](183-t-142-composicao-avatar-msw.md) | concluída |
| 184 | T-143 | [FEAT-34 contra a API real](184-t-143-feat-34-api-real.md) | concluída |
| 185 | UX-01 | [T-144 Visual do editor de conteúdo](185-ux-01-t-144-visual-do-editor.md) | concluída |
| 186 | T-67 | [Validação integrada da FEAT-13 (registro)](186-t-67-feat-13-registro.md) | concluída |
| 187 | FEAT-35 | [Planejamento aprovado das imagens do conteúdo](187-feat-35-planejamento.md) | concluída |
| 188 | T-146 | [Cliente e MSW das imagens (FEAT-35)](188-t-146-cliente-msw-imagens.md) | concluída |
| 189 | T-147 | [Arte e avatar pela URL (FEAT-35)](189-t-147-arte-avatar-pela-url.md) | concluída |
| 190 | T-148 | [Seção "Imagens" no editor](190-t-148-secao-imagens-editor.md) | concluída |
| 191 | T-149 | [Arte no formulário de carta (FEAT-35)](191-t-149-arte-formulario-carta.md) | concluída |
| 192 | T-150 | [Seção "Avatares" no editor (FEAT-35)](192-t-150-secao-avatares-editor.md) | concluída |
| 193 | T-151 | [Exportar e importar com imagens (FEAT-35)](193-t-151-exportar-importar-imagens.md) | concluída |
| 194 | T-152 | [Validar a FEAT-35 com API real](194-t-152-validar-feat-35.md) | concluída |
| 195 | — | [Arte padrão "?" para carta sem imagem (FEAT-35)](195-arte-padrao-carta.md) | concluída |
| 196 | T-153 | [Atalho para o laboratório na tela inicial](196-t-153-atalho-laboratorio.md) | concluída |
| 197 | T-154 | [Abas e barra fixa do laboratório](197-t-154-abas-barra-laboratorio.md) | concluída |
| 198 | T-155 | [Grupos, busca e ajuda dos valores](198-t-155-grupos-busca-ajuda.md) | concluída |
| 199 | UX-02 | [Acabamento dos grupos e do "?" no laboratório](199-ux-02-grupos-ajuda-laboratorio.md) | concluída |
| 200 | T-156 | [Abas e páginas de edição do editor](200-t-156-abas-paginas-editor.md) | concluída |
| 201 | T-157 | [Barra e divisão da tela de coleções](201-t-157-barra-divisao-colecoes.md) | concluída |
| 202 | T-158 | [Cliente e MSW da FEAT-36](202-t-158-cliente-msw-feat-36.md) | concluída |
| 203 | T-159 | [Mesa de cartas](203-t-159-mesa-de-cartas.md) | concluída |
| 204 | T-160 | [Visualizador](204-t-160-visualizador.md) | concluída |
| 205 | T-161 | [Ampliar a carta](205-t-161-ampliar-carta.md) | concluída |
| 206 | T-162 | [Filtros customizáveis](206-t-162-filtros-customizaveis.md) | concluída |
| 207 | T-163 | [Visual da mesa](207-ux-t-163-visual-da-mesa.md) | concluída |
| 208 | T-164 | [Validar a FEAT-36 com a API real](208-t-164-validar-feat-36.md) | concluída |
| 209 | T-165 | [Cabeçalho e barra compacta](209-t-165-cabecalho-e-barra-compacta.md) | concluída |
| 210 | T-166 | [Ajudas em popover](210-t-166-ajudas-em-popover.md) | concluída |
| 211 | T-167 | [Organizar a mesa](211-t-167-organizar-a-mesa.md) | concluída |
| 212 | T-168 | [Ações rápidas e ampliação no visualizador](212-t-168-acoes-rapidas-e-ampliacao.md) | concluída |
| 213 | T-169 | [Imagem enviada que não aparece](213-t-169-imagem-enviada.md) | concluída |
| 214 | T-170 | [Cabeçalho do Editor e edição compacta de coleção](214-t-170-cabecalho-edicao-colecao.md) | concluída |
| 215 | FEAT-37 | [Planejamento da revisão do laboratório e do editor](215-feat-37-revisao-laboratorio-editor.md) | planejada |
| 216 | T-176 | [Revisão da proposta de contrato da FEAT-37](216-t-176-revisao-contrato-feat-37.md) | concluída |
| 217 | T-171 | [Toasts das operações do laboratório](217-t-171-toasts-laboratorio.md) | concluída |
| 218 | T-172 | [Roda da mesa e visualizador](218-t-172-roda-mesa-visualizador.md) | concluída |
| 219 | T-173 | [Formulário de carta e arte](219-t-173-formulario-arte.md) | concluída |
| 220 | T-174 | [Modais de efeitos e habilidades](220-t-174-modais-efeitos-habilidades.md) | concluída |
| 221 | T-175 | [Hub e navegação do laboratório](221-t-175-hub-laboratorio.md) | concluída |
| 222 | T-177 | [Busca de arte e importação em lote](222-t-177-busca-arte-importacao-lote.md) | concluída com MSW |
| 223 | T-178 | [Guia de geração e validação real da FEAT-37](223-t-178-guia-validacao-feat-37.md) | concluída com API real |
| 224 | REQ-181 | [Revisão do prompt de geração de cartas](224-revisao-prompt-geracao-de-cartas.md) | concluída |
| 225 | FEAT-38 | [Planejamento das cartas de atributo e edição de build](225-feat-38-cartas-de-atributo.md) | planejada |
| 226 | T-179 | [Face e detalhe das cartas de atributo](226-t-179-face-detalhe-atributo.md) | concluída com fixtures locais |
| 227 | T-180 | [Editor e contrato das cartas de atributo](227-t-180-editor-cartas-atributo.md) | concluída com MSW |
| 228 | T-181 | [Disponibilidade e aquisição na build](228-t-181-disponibilidade-aquisicao-build.md) | concluída com MSW |
| 229 | T-182 | [Validação da FEAT-38 com API real](229-t-182-validacao-feat-38.md) | concluída |
| 230 | T-183 a T-188 | [Planejamento da revisão dos formulários e do guia de cartas](230-planejamento-formularios-guia-cartas.md) | aprovado |
| 231 | T-183 | [Guia autossuficiente de geração de cartas](231-t-183-guia-autossuficiente.md) | concluída |
| 232 | T-184 | [Notificações, arte e retorno à coleção](232-t-184-notificacoes-arte-retorno.md) | concluída com MSW |
| 233 | T-185 | [Zona, vínculos e serviços](233-t-185-zona-vinculos-servicos.md) | fluxo de missões validado na API real |
| 234 | T-186 | [Atributos, equipamento e fluxo de efeitos](234-t-186-atributos-equipamento-efeitos.md) | implementada |
| 235 | T-187 | [Requisitos e resultados de evento](235-t-187-requisitos-resultados-evento.md) | implementada |
| 236 | T-188 | [Revisão transversal dos formulários de cartas](236-t-188-revisao-transversal-formularios.md) | validado com API real |
| 237 | T-189 a T-194 | [Planejamento dos ajustes do Laboratório e Editor](237-planejamento-ajustes-laboratorio-editor.md) | planejado, REQ-195 depende de contrato |
| 238 | T-194 | [Sincronização do contrato de restrições de pagamento](238-t-194-contrato-restricoes-pagamento.md) | contrato acordado |
| 239 | T-194 | [Validação HTTP das restrições de pagamento](239-t-194-validacao-http-restricoes-pagamento.md) | partida e autoria validadas |
| 240 | T-189 | [Toasts e modal de problemas do Laboratório](240-t-189-toasts-modal-problemas.md) | implementada com MSW, revisão integrada na T-193 |
| 241 | T-190 | [Formulário, arte e miniaturas](241-t-190-formulario-arte-miniaturas.md) | implementada com MSW, revisão integrada na T-193 |
| 242 | T-191 | [Zona e formulários de serviços](242-t-191-zona-formularios-servicos.md) | implementada com MSW, revisão integrada na T-193 |
| 243 | T-192 | [Modal e auditoria dos efeitos](243-t-192-modal-auditoria-efeitos.md) | editor verificado com MSW, revisão integrada na T-193 |
| 244 | T-193 | [Revisão integrada do Laboratório e Editor](244-t-193-revisao-integrada-laboratorio-editor.md) | validada com MSW e API real |
| 245 | T-192 | [Auditoria dos efeitos embutidos](245-t-192-auditoria-efeitos-embutidos.md) | cobertura atualizada até o devlog 263; durações por ataque concluídas no 266; untilCombatWon concluída no 267; untilNextCombatEnd e forCombats concluídas no 268; untilAbilityUsed e forAbilitiesUsed concluídas no 269; durações de vez e de rodada concluídas no 270; zona e partida liberadas pelo backend (devlogs 182 e 183), concluídas no 272; enquanto a fonte ou a habilidade estiver ativa: auditoria em 2026-12-07, evidência recebida (devlog 184 do backend), decisões do autor registradas; whileAbilityActive liberada no arranjo provado, recusa de whileSourceActive pedida ao backend |
| 246 | T-192 | [Cura imediata na autoria guiada](246-t-192-cura-imediata-autoria-guiada.md) | autoria e reabertura verificadas com MSW |
| 247 | T-192 | [Cura imediata em partida com a API real](247-t-192-cura-imediata-api-real.md) | três curas confirmadas e máximo de PV do revés conferido |
| 248 | T-192 | [Durações de desfecho na API real](248-t-192-duracoes-api-real.md) | aditivo de durações validado na API real |
| 249 | T-192 | [Reabertura de habilidade legada de montaria](249-t-192-reabertura-habilidade-legada-montaria.md) | regressão verificada com MSW |
| 250 | T-192 | [Edição guiada dos desfechos de combate](250-t-192-edicao-guiada-desfechos-combate.md) | salvamento e reabertura verificados com MSW e API real |
| 251 | T-192 | [Edição guiada das recompensas de missão](251-t-192-edicao-guiada-recompensas-missao.md) | salvamento e reabertura verificados com MSW e API real |
| 252 | T-192 | [Edição guiada dos custos por efeito de habilidade](252-t-192-custos-por-efeito-de-habilidade.md) | salvamento, reabertura e execução verificados com API real |
| 253 | T-192 | [Edição guiada dos gatilhos de habilidade](253-t-192-gatilhos-de-habilidade.md) | salvamento e reabertura com MSW, teclado no Chromium |
| 254 | T-192 | [Autoria guiada das ativações de habilidade](254-t-192-ativacoes-de-habilidade.md) | teclado no Chromium e dois cenários validados na API real |
| 255 | T-192 | [Autoria guiada do ganho de ouro em Preparar](255-t-192-ganho-de-ouro-em-preparar.md) | salvamento, reabertura e execução verificados na API real |
| 256 | T-192 | [Autoria guiada da cura reativa a Água](256-t-192-autoria-cura-reativa-agua.md) | salvamento e reabertura verificados com MSW e API real |
| 257 | T-192 | [Autoria guiada do dano por vantagem elemental](257-t-192-dano-por-vantagem-elemental.md) | salvamento, reabertura e combate verificados na API real |
| 258 | T-192 | [Autoria guiada da cura reativa a Fogo com ouro opcional](258-t-192-cura-reativa-fogo-com-ouro.md) | Editor e cinco cenários verificados no Chromium com API real |
| 259 | T-192 | [Autoria guiada da Defesa por contagem de inimigos vivos](259-t-192-defesa-passiva-contagem-de-inimigos.md) | Três combates e texto inicial da autoria guiada conferidos na API real |
| 260 | T-192 | [Defesa de passiva inimiga por histórico elemental](260-t-192-defesa-passiva-historico-elemental.md) | modal e três combates validados na API real |
| 261 | T-192 | [Ataque por turnos de combate próprios na arma](261-t-192-ataque-por-turnos-de-combate.md) | modal e dois combates validados na API real |
| 262 | T-192 | [Escolha do modificador no bônus por turnos de combate próprios](262-t-192-escolha-do-modificador-por-turnos.md) | 7 modificadores; validado na API real (Defesa e Precisão). Próximo recorte (durações de combate) no 245, evidência do backend recebida |
| 263 | T-192 | [Ciclos de combate e fim do turno próprio no modificador temporário](263-t-192-duracoes-de-combate-no-modificador.md) | duas durações com MSW e validadas na API real |
| 264 | T-192 | [«Até fazer um ataque» no modificador temporário](264-t-192-ate-fazer-um-ataque-no-modificador.md) | `untilAttackMade` com MSW e validado na API real |
| 265 | T-192 | [«Até errar» e «até receber dano» terminam com o combate](265-t-192-duracoes-ate-errar-e-ate-dano-terminam-no-combate.md) | decisão do autor (README B.24); backend confirmou no 266 |
| 266 | T-192 | [«Até errar um ataque» e «Até receber dano» no modificador temporário](266-t-192-ate-errar-e-ate-receber-dano-no-modificador.md) | duas durações com MSW e validadas na API real |
| 267 | T-192 | [«Até vencer o combate» no modificador temporário](267-t-192-ate-vencer-o-combate-no-modificador.md) | `untilCombatWon` com MSW e validada na API real |
| 268 | T-192 | [Durações entre combates no modificador temporário](268-t-192-duracoes-entre-combates-no-modificador.md) | `untilNextCombatEnd` e `forCombats` com MSW e validadas na API real |
| 269 | T-192 | [Durações por habilidade no modificador temporário](269-t-192-duracoes-por-habilidade-no-modificador.md) | `untilAbilityUsed` e `forAbilitiesUsed` com MSW e validadas na API real |
| 270 | T-192 | [Durações de vez e de rodada no modificador temporário](270-t-192-duracoes-de-vez-e-rodada-no-modificador.md) | cinco durações com MSW e validadas na API real |
| 271 | T-192 | [Renascer em outra zona conta como sair da zona](271-t-192-renascer-em-outra-zona-sai-da-zona.md) | decisão do autor (README B.25); backend aplicou no 183 |
| 272 | T-192 | [Durações de zona e de partida no modificador temporário](272-t-192-duracoes-de-zona-e-partida-no-modificador.md) | três durações com MSW e validadas na API real |
| 273 | T-192 | [`whileSourceActive` em habilidade validado](273-t-192-while-source-active-em-habilidade-validado.md) | 14 conferências HTTP na API real; contrato v1.71 |
| 274 | T-192 | [«Enquanto esta habilidade contínua estiver ativa» no modificador temporário](274-t-192-enquanto-a-habilidade-continua-estiver-ativa.md) | opção condicional com MSW e teclado; validada na API real (Contínua criada pela API) |
| 275 | T-192 | [Duração da habilidade Contínua validada na API real](275-t-192-duracao-da-continua-validada.md) | 11 conferências HTTP contra o backend v1.74; contrato v1.75 |
| 276 | T-192 | [Duração da habilidade Contínua no editor](276-t-192-duracao-da-continua-no-editor.md) | campo com MSW e teclado; API real fora do ar, formato já validado no 275 |
| 277 | T-192 | [Encerramento da T-192](277-t-192-encerramento.md) | tarefa marcada [x]; quatro lacunas viram pendências do REQ-194 |
| 278 | T-185 | [Auditoria e fechamento da T-185](278-t-185-auditoria-e-fechamento.md) | REQ-188 classificado; 2 testes novos, sem código de produção; tarefa [x] |
| 279 | T-186 | [Auditoria e fechamento da T-186](279-t-186-auditoria-e-fechamento.md) | REQ-189 classificado; seletor de valor sem ajuda corrigido; tarefa [x] |
| 280 | T-187 | [Auditoria e fechamento da T-187](280-t-187-auditoria-e-fechamento.md) | REQ-190 classificado; seletores de estatística, duração e tipo sem ajuda corrigidos; tarefa [x] |
| 281 | — | [Planejamento da revisão do autor (FIXES)](281-planejamento-revisao-fixes.md) | REQ-196 a REQ-217, T-195 a T-212; FEAT-39 e FEAT-40 propostas (CONTRATO v1.76) |
| 282 | T-195 | [Fundação da revisão](282-t-195-fundacao.md) | libs React Spring e dnd-kit, imagens da D-89, 6 componentes de `src/ui/` com testes; tarefa [x] |
| 283 | T-196 | [Frame de carta PSX](283-t-196-frame-de-carta.md) | `CardFrame`, adaptador `cardFace`, aplicado no Editor e na mão; D-92 |
| 284 | T-197 | [Carta de atributo e mão](284-t-197-carta-de-atributo-e-mao.md) | ampliação só com a arte, "Visualizar arte" no menu da mesa, tipo do atributo; mão ampliada inteira; D-93 |
| 285 | T-198 | [Etiquetas e modificadores](285-t-198-etiquetas-e-modificadores.md) | `TagsList` e `ModifiersList` sobre `EditableList` no equipamento e no item; D-94 |
| 286 | T-199 | [Steppers do Editor](286-t-199-steppers-do-editor.md) | habilidade e efeito no `StepperModal`, "?" nos campos, descrição sem alça; D-95 |
| 287 | T-200 | [Modal de efeito e importação](287-t-200-modal-de-efeito-e-importacao.md) | configuração e resumo lado a lado, explicação da opção escolhida em cada seletor; "Como importar" abre modal; D-96 |
| 288 | T-201 | [Encantamento e efeitos do equipamento](288-t-201-encantamento-e-efeitos-do-equipamento.md) | "?" e frases de abertura no encantamento e efeitos do equipamento; ajuda de Ajuste de preço e Coletada com; D-97 |
| 289 | T-202 | [Replicação nos formulários](289-t-202-replicacao-nos-formularios.md) | listas de texto no padrão do REQ-199, explicação da opção nos seletores, seção "Regras executáveis" no evento aleatório; D-98 |
| 290 | T-203 | [Auditoria das requisições](290-t-203-auditoria-das-requisicoes.md) | sem refetch ao focar ou remontar, catálogo invalidado pelo Editor, doação grava o cache; "Voltar ao início" no laboratório; D-99 |
| 291 | T-204 | [Cabeçalho e controles da partida](291-t-204-cabecalho-e-controles-da-partida.md) | painel digital de pontos e rodada, membros em acordeão, modificadores com ícone, painéis à direita, "Encerrar a vez" flutuante; D-100 |
| 292 | T-205 | [Equipamentos em uso](292-t-205-equipamentos-em-uso.md) | silhueta com os 8 espaços na gaveta, arte, popover de resumo, detalhe no frame PSX; substitui a coluna do REQ-148; D-101 |
| 293 | T-206 | [Mapa como tabuleiro](293-t-206-mapa-como-tabuleiro.md) | zonas como peças de madeira com a arte de pé, fichas redondas com avatar ou inicial, mesa mais inclinada; D-102 |
| 294 | T-207 | [Evento em sobreposição](294-t-207-evento-em-sobreposicao.md) | sobreposição no palco com equipamentos, carta oculta clicável, inventário e linha do tempo das fases em painel metálico; D-103 |
| 295 | T-208 | [Imagens leves no frontend](295-t-208-imagens-leves.md) | arte remota com carregamento sob demanda e decodificação assíncrona; carta fora da tela não renderizada (`content-visibility`); D-104 |
| 296 | T-209 | [Novo jogo em etapas](296-t-209-novo-jogo-em-etapas.md) | identidade com avatar em modal, classe com afinidades e especializações, build em círculo conferida pelo backend, builds salvas no navegador; D-105 |
| 297 | T-210 | [Configurações e fundo do mapa](297-t-210-configuracoes-e-fundo-do-mapa.md) | rota /configuracoes (padrão, capas e imagens enviadas), fundo desfocado com paralaxe atrás das peças do mapa; D-106 |
| 298 | T-211 | [Editor da FEAT-39](298-t-211-editor-da-feat-39.md) | descrição, ambientação, afinidades e arte da classe, textos das especializações e capa da coleção no Editor; o PUT não apaga mais os textos; D-107 |
| 299 | FEAT-39 | [Validação da FEAT-39](299-feat-39-validacao.md) | cenários contra a API real; contrato v1.80 `validado` |
| 300 | FEAT-40 | [Validação da FEAT-40](300-feat-40-validacao.md) | miniatura contra a API real; contrato v1.82 `validado` |
| 301 | T-212 | [Fecha a revisão de 2026-12-07](301-t-212-fecha-a-revisao.md) | FEAT-39 e FEAT-40 validadas; pasta FIXES/ apagada; spec v2.01 |
| 302 | T-213 | [Ícones da interface](302-t-213-icones-da-interface.md) | revisão de 2026-12-09 planejada (REQ-219 a REQ-227, D-108); ícones em `src/assets/abilities/` e `ui/help.webp`; "?" em imagem; Criatura em tooltip |
| 303 | T-214 | [Frame da carta](303-t-214-frame-da-carta.md) | carrossel da direita para a esquerda (inclui modificadores), medalhão do pico, raridade só em losangos com tooltip, blocos de habilidade com ícones de forma e recarga; D-109 |
| 304 | T-215 | [Carta de atributo e visualizador](304-t-215-carta-de-atributo.md) | atributo só com arte e ícones empilhados com tooltip; visualizador sem "Dados completos", id e situação abaixo do frame; commit sugerido em inglês; D-110 |
| 305 | T-216 | [Mesa do Editor](305-t-216-mesa-do-editor.md) | frame compacto na mesa; menu de contexto em coluna; MSW da `fixture` filtra por tipo; D-111 |
| 306 | T-217 | [Termos na caixa de texto](306-t-217-termos-na-caixa-de-texto.md) | termos do catálogo com destaque e tooltip em portal no texto das habilidades e dos efeitos; `vigor` e `power` no catálogo; D-112 |
| 307 | T-218 | [Formulário da carta](307-t-218-formulario-da-carta.md) | formulário em coluna única com a arte dentro, prévia ao vivo fixa à direita (`CardPreview`), equipamento reordenado com Encantamento por último, "?" com README e exemplo; D-113 |
| 308 | T-219 | [Tabela de listas](308-t-219-tabela-de-listas.md) | `ListTable` (colunas, Ver/Editar/Remover com confirmação, alça dnd-kit) em Habilidades e Efeitos; "?" de como importar; D-114 |
| 309 | T-220 | [Refino e encantamento em tabela](309-t-220-refino-e-encantamento-em-tabela.md) | `TableField`: Materiais do refino e Slots em tabela com Ver/Editar/Remover e modais; frase do Refino e "?" nos campos; D-115 |
| 310 | T-221 | [Regras do jogo](310-t-221-regras-do-jogo.md) | rota `/regras` com a Parte I do README (marked), sumário e âncoras; citações dos "?" viram links para o modal das regras; FIXES apagada; D-116 |
| 311 | REQ-181 | [Revisão do guia de geração de cartas](311-revisao-guia-geracao-de-cartas.md) | guia alinhado ao contrato v1.82 e ao README; ordem de criação, ficha de tema, checklist de arte e vocabulário com chaves JSON |
| 312 | T-222 | [Frame e ícones de ajuda](312-t-222-frame-e-icones-de-ajuda.md) | "?" com a imagem no Editor, letreiro com fonte única, texto da carta do topo com rolagem, mesa sem título, arte padrão do atributo; D-118 |
| 313 | T-223 | [Erros legíveis](313-t-223-erros-legiveis.md) | nomes em pt-BR dos campos no detalhe do toast e só a mensagem no campo do formulário; D-119 |
| 314 | T-224 | [Telas de criação divididas](314-t-224-telas-de-criacao-divididas.md) | duas colunas em todos os tipos de carta e prévia sempre visível com textos provisórios (`previewInput`); D-120 |
| 315 | T-225 | [Modal de habilidade e tabelas](315-t-225-modal-de-habilidade-e-tabelas.md) | habilidade em quatro etapas (Uso, Números e custo, Efeitos), custo no formulário, textos das opções, "Ver" de leitura e tabelas compactas; D-121 |
| 316 | T-226 | [Missão de zona](316-t-226-missao-de-zona.md) | etapas e recompensas em tabela com modal, "?" e textos do tipo e dos campos; modal dentro de `<dialog>` nativo; auditoria dos "?"; D-122 |
| 317 | T-227 | [Id da coleção](317-t-227-id-da-colecao.md) | id em `<code>` no seletor, painel e cabeçalho da coleção, com "Copiar id"; D-123 |
| 318 | T-228 | [Lados das setas (contrato)](318-t-228-lados-das-setas-contrato.md) | concluída |
| 319 | T-228 | [Lados das setas](319-t-228-lados-das-setas.md) | `arrowSides` no schema, fixtures, prévia e editor; D-124; validado com o backend (CONTRATO v1.86) |
| 320 | T-228 | [Lados das setas (validação)](320-t-228-validacao-lados-das-setas.md) | cenários contra o backend real; contrato v1.86 `validado` |
| 321 | — | [Guia de cartas: lados das setas](321-guia-cartas-lados-das-setas.md) | guia de geração de cartas alinhado ao contrato v1.86 (`arrowSides`) |
| 322 | T-229 | [Ícones das cartas com frame](322-t-229-icones-do-frame.md) | REQ-235 concluído; revisão visual em conjunto na T-237 |
| 323 | T-230 | [Prévia e tabelas do editor](323-t-230-previa-e-tabelas.md) | REQ-236 concluído; revisão visual em conjunto na T-237 |
| 324 | T-231 | [Destaques, Vigor e Pico](324-t-231-destaques-vigor-e-pico.md) | REQ-237 concluído; revisão visual em conjunto na T-237 |
| 325 | T-232 | [Ampliação no visualizador](325-t-232-ampliacao-no-visualizador.md) | REQ-238 concluído, com verificação no Chromium |
| 326 | T-233 | [Lista de ações da zona](326-t-233-lista-de-acoes-da-zona.md) | REQ-239 concluído, com verificação de rolagem no Chromium |
| 327 | T-234 | [Toasts e upload de capa](327-t-234-toasts-e-upload-de-capa.md) | REQ-240 concluído, com busca e envio verificados com MSW |
| 328 | T-235 | [Proposta de origem da arte](328-t-235-proposta-origem-da-arte.md) | proposta v1.87 aceita pelo backend na v1.88 |
| 329 | T-235 | [Origem da arte com MSW e API real](329-t-235-origem-da-arte-msw.md) | concluída com API real; CONTRATO v1.90 validado |
| 330 | T-236 | [Fundos e ajuda dos itens](330-t-236-fundos-e-ajuda-dos-itens.md) | REQ-242 concluído com composição verificada no Chromium |
| 331 | T-237 | [Revisão visual e roteiro da campanha com IA](331-t-237-revisao-visual-e-pausa.md) | concluída |
| 332 | T-238 | [Revisão visual das cartas](332-t-238-revisao-visual-das-cartas.md) | REQ-243 concluído com MSW |
| 333 | T-239 | [Popover e menu das cartas](333-t-239-popover-e-menu-das-cartas.md) | REQ-244 concluído com MSW |
| 334 | REQ-167 | [Animação do item fixado](334-item-fixado.md) | concluída |
| 335 | REQ-169 | [Filtros mantidos ao voltar da carta](335-filtros-ao-voltar-da-carta.md) | concluída |
| 336 | T-240 | [Carta de evento aleatório e símbolos quaisquer](336-t-240-carta-de-evento-aleatorio.md) | concluída |
| 337 | REQ-223, REQ-156 | [Testes desatualizados](337-testes-req-223-e-req-156.md) | concluída |
| 338 | T-240, REQ-245 | [Miniaturas, rolagem e fundo dos eventos](338-eventos-miniaturas.md) | concluída |
| 339 | T-240, REQ-245 | [Informações das recompensas no Editor](339-informacoes-recompensas.md) | concluída |
| 340 | T-240, REQ-245 | [Texto repetido nos desfechos](340-texto-desfechos.md) | concluída |
| 341 | SEGURANCA | [Vite 8.4.4 (CVE-2026-140097)](341-SEGURANCA-vite-cve-2026-140097.md) | concluída |
| 342 | TESTES | [8 testes e2e desatualizados](342-TESTES-e2e-desatualizados.md) | concluída |
| 343 | T-241, REQ-249 | [Ícones de recurso](343-T-241-icones-recurso.md) | concluída |
| 344 | T-242, REQ-247 | [Ícones nos efeitos](344-T-242-icones-efeitos.md) | concluída |
| 345 | T-243, REQ-248 | [Ícones de recurso pela interface](345-T-243-icones-interface.md) | concluída |
| 346 | T-244, REQ-249 | [Textos dos tooltips de recurso](346-T-244-textos-tooltips-recurso.md) | concluída |
| 347 | SEGURANCA, TESTES | [Dependências indiretas e e2e instáveis](347-SEGURANCA-dependencias-e-e2e-instaveis.md) | concluída |
| 348 | CONFIG | [`.gitattributes` com LF](348-CONFIG-gitattributes-lf.md) | concluída |
| 349 | UX | [Evento aleatório: rolagem e requisitos](349-UX-evento-rolagem-requisitos.md) | concluída |
| 350 | T-245, REQ-250 | [Rodada e Limiar de fuga com destaque](350-T-245-rodada-limiar-fuga.md) | concluída |
| 351 | DOCS | [Status pendentes do devlog](351-DOCS-status-pendentes-devlog.md) | concluída |
| 352 | T-246, REQ-251 | [Regras dos eventos em tabela com etapas](352-T-246-regras-evento-tabela-etapas.md) | concluída |
| 353 | SPEC, REQ-252 | [Layout da carta de evento de combate](353-SPEC-carta-combate-layout.md) | concluída |
| 354 | T-247, REQ-252 | [Corpo da carta de combate no layout do evento](354-T-247-carta-combate-corpo.md) | concluída |
| 355 | T-248, REQ-252 | [Ícones de inimigo no cabeçalho da carta de combate](355-T-248-icones-inimigo-carta-combate.md) | concluída |
| 356 | DOCS | [Índice do devlog numa tabela só](356-DOCS-indice-devlog-tabela-unica.md) | concluída |
| 357 | T-249, REQ-253 | [Carta de combate no painel e no relatório](357-T-249-carta-combate-painel.md) | concluída |
| 358 | SPEC, REQ-254, D-135, D-136 | [Planejamento do carrossel de inimigos e dos ícones de descarte e seleção](358-SPEC-carrossel-inimigos-icones-acoes.md) | aprovado |
| 359 | T-250, REQ-254 | [Carrossel de inimigos e ícone de Vigor na carta de combate](359-T-250-carrossel-inimigos.md) | concluída |
| 360 | T-251, REQ-247, D-136 | [Ícones de descarte e de seleção de atributo](360-T-251-icones-descarte-selecao.md) | concluída |
| 361 | README B.26, REQ-255, REQ-256, D-137, D-138 | [Nocaute encerra buffs temporários e desfechos opcionais no combate](361-B26-nocaute-buffs-desfechos-opcionais.md) | validado (CONTRATO 1.95) |
| 362 | T-253, REQ-256, D-138 | [Ícones compostos com selo no canto da carta de combate](362-T-253-icones-compostos.md) | concluído |
| 363 | T-252, REQ-255, D-137 | [Desfechos opcionais na carta de combate](363-T-252-desfechos-opcionais.md) | validado (CONTRATO 1.95) |
| 364 | T-250, REQ-254, REQ-243 | [Setas no visualizador](364-T-250-setas-visualizador.md) | corrigido |
| 365 | T-250, T-253, REQ-254, REQ-256 | [Ícones ao trocar de carta ou inimigo](365-icones-troca-inimigo.md) | corrigido |
| 366 | T-250, REQ-238, REQ-254 | [Setas na carta ampliada](366-T-250-setas-ampliacao.md) | corrigido |
| 367 | T-254, REQ-257, D-139 | [Ícones na linha do inimigo, margem da rolagem e popover da carta](367-T-254-icones-linha-inimigo-popover.md) | concluído |
| 368 | T-255, REQ-258, D-140 | ["Vez" com destaque](368-T-255-vez-com-destaque.md) | concluído |
| 369 | T-256, REQ-259, D-140 | [Popover de informações horizontal](369-T-256-popover-horizontal.md) | concluído |
| 370 | T-257, REQ-260, D-141 | [Legibilidade dos desfechos](370-T-257-legibilidade-desfechos.md) | concluído |
| 371 | T-258, REQ-261, D-141 | [Subtítulo do evento de combate sem tooltip](371-T-258-subtitulo-combate-sem-tooltip.md) | concluído |
| 372 | T-259, REQ-254 | [Estabilizar o e2e do carrossel de inimigos](372-T-259-estabilizar-e2e-carrossel.md) | concluído |
| 373 | T-260, REQ-262 | [Ajustes do evento de combate e dos desfechos](373-T-260-ajustes-combate-desfechos.md) | concluído |
| 374 | visual, REQ-260 | [Ícone do deck de recompensas e espaço dos desfechos](374-visual-icone-deck-recompensas.md) | concluído |
| 375 | DOC, REQ-258 | [Guia de geração de cartas: contrato 1.95, "vezes suas" e "Limiar de fuga"](375-DOC-guia-cartas-contrato-1-95.md) | concluída |
| 376 | DOC | [Guia de geração de cartas: etapas de missão](376-DOC-guia-cartas-etapas-de-missao.md) | concluída |
| 377 | REQ-188, REQ-191 | [Consultas de referências da zona](377-consultas-zona.md) | verificada com MSW e confirmada pelo autor |
| 378 | — | [UX: seções da carta de equipamento](378-visual-carta-equipamento-secoes.md) | aprovada pelo autor em 2026-12-17 |
| 379 | — | [UX: caixas separadas e slots na carta de equipamento](379-visual-carta-equipamento-caixas.md) | aguardando o autor |
| 380 | T-261 | [Classes, efeitos e descrição na face](380-t-261-classes-efeitos-e-descricao-na-face.md) | frase de classes, efeitos sem [Buff]/[Debuff] com valor colorido, descrição da habilidade de volta; D-144 |
| 381 | T-262 | [Materiais de refino em miniatura](381-t-262-materiais-de-refino-em-miniatura.md) | miniatura das recompensas na caixa Refino, "1× nome", nome do rascunho no Editor |
| 382 | T-263 | [Ícones de modificador e tabelas do editor](382-t-263-icones-de-modificador-e-tabelas.md) | coluna lateral sem quadro, glifo 1,5×; "Materiais" e "Slots" na largura toda |
| 383 | FEAT-41 | [Planejamento de Realinhar](383-feat-41-planejamento.md) | spec v2.60, REQ-264 a REQ-266, D-145, T-264 a T-268 |
| 384 | T-264 | [Contrato e MSW de Realinhar](384-t-264-realinhar.md) | estado da cópia, ofertas, operação, resultado, laboratório e recusas |
| 385 | T-265 | [Laboratório e principal por cópia](385-t-265-principal.md) | controles de Realinhar, grupo, mercado e ferreiro |
| 386 | T-266 | [Escolha e lote do ferreiro](386-t-266-escolha-ferreiro.md) | seletor Novo principal e Realinhar no lote |
| 387 | T-267 | [Resultado e recusas](387-t-267-resultado-recusas.md) | textos de resultado e dos 4 motivos de Realinhar |
| 388 | T-268 | [Validação da FEAT-41](388-t-268-validacao-feat-41.md) | sete cenários contra a API real; MSW com `required` |
| 389 | CONTEÚDO | [Texto das habilidades com os valores](389-conteudo-texto-habilidades.md) | guia de geração §5.2; 46 textos corrigidos no backend e revisados no Chromium |
| 390 | T-269 | [Termos de resistência e imunidade a elemento](390-t-269-termos-resistencia-imunidade.md) | duas entradas no catálogo com formas geradas dos rótulos de elemento |
| 391 | T-270 | [Correções de leitura da carta de equipamento](391-t-270-correcoes-carta-equipamento.md) | ordem das caixas, valor e Esquiva nos modificadores, escudo, alvo, % colorido, termos novos |
| 392 | FEAT-42 | [Planejamento: Amplificar e efeitos que olham a mão](392-feat-42-planejamento-amplificar.md) | README B.28, CONTRATO v1.101 proposto, REQ-269 a REQ-271, T-271 a T-276, guia de cartas, prompt de revisão para o backend |
| 393 | T-271 | [Contrato e MSW da FEAT-42](393-t-271-contrato-msw-amplificar.md) | `amplify` nos schemas, `amplifiedUnits`, motivos novos, `fixture.rune-axe`, cenário de combate com Amplificar |
| 394 | T-272 | [Amplificar na face da carta](394-t-272-amplificar-face.md) | `amplifyText` no bloco da habilidade, parágrafo na face e no popover, termo `amplify` |
| 395 | T-273 | [Usar habilidade amplificada](395-t-273-usar-amplificar.md) | Unidades e cópias no combate e no Preparar, registro e recusas |
| 396 | T-274 | [Amplificar no editor](396-t-274-amplificar-editor.md) | Configuração por unidade, prévia e recusa no campo |
| 397 | T-275 | [Amplificar na API real](397-t-275-validacao-amplificar.md) | FEAT-42 validada com MSW desligado |
| 398 | T-276 | [Revisão dos equipamentos](398-t-276-equipamentos.md) | 12 faces aprovadas na T-203 e conferidas no Chromium |
| 399 | T-277 | [Leitura das cartas](399-t-277-leitura-cartas.md) | validação integrada concluída com a API 1.106 |
| 400 | T-278 | [Títulos das caixas do equipamento](400-ux-titulo-refino.md) | concluída: [Efeitos] em destaque, "[Refino] Até +N" e nota "Materiais por tentativa" |
| 401 | DOC | [Revisão do guia de geração de cartas](401-doc-guia-geracao-cartas.md) | aguardando revisão: guia alinhado ao contrato 1.106, exemplo JSON reordenado e dossiê mínimo na §9 |

## Como replicar

O que um projeto novo precisa para ter o mesmo sistema:

1. Seguir `docs/PROMPT-AGENTES-E-SKILLS.md` (fases 1 a 4), adaptando o "núcleo" ao papel do projeto. Neste frontend, o núcleo é a **camada de cliente** (`src/api/`, `src/mocks/`), porque o backend é autoritativo e não existe motor de regras aqui.
2. Documentar a ponte entre repositórios no contrato e roadmap compartilhados e o Aviso de backend no `AGENTS.md`.
3. Registrar as instruções operacionais obrigatórias no `AGENTS.md`.
4. Hook de guarda e regras de lint entram na primeira tarefa de código (aqui, T-02), quando já existe `src/` a proteger.
5. Registro de tempo: copiar `docs/devlog/tempo.html` com o array `SESSOES` zerado e acrescentar o passo correspondente na skill de registrar etapa. Fica em `docs/`, nunca dentro do app (nenhum painel de desenvolvimento fora do laboratório).
| 402 | UX | [Caixa de Habilidades do equipamento](402-ux-caixa-habilidades.md) | concluída: caixa [Habilidades] com título e cada habilidade num subcard mais escuro |
| 403 | T-279 | [Amplificar no parágrafo da habilidade](403-t-279-amplificar-no-paragrafo.md) | concluída: texto da habilidade e Amplificar num só parágrafo; termo "amplificar" em minúscula |
| 404 | T-278 | [Títulos das caixas do equipamento](404-t-278-titulos-caixas-equipamento.md) | concluída: teste do refino sem materiais e e2e de [Refino], nota dos materiais e [Efeitos] |
| 405 | UX | [Tooltip no título Habilidades](405-ux-tooltip-habilidades.md) | concluída: título da caixa vira termo do glossário com tooltip |
| 406 | T-280 | [Desvantagem elemental com destaque](406-t-280-desvantagem-elemental.md) | concluída: "desvantagem elemental" vira termo com tooltip em todo texto com destaque |
| 407 | FEAT-43 | [Planejamento da lista global de habilidades](407-feat-43-planejamento-habilidades-globais.md) | planejada: README B.29, contrato v1.109 `acordado`, REQ-273 a REQ-278, T-281 a T-288 |
| 408 | T-281 | [Cliente da lista de habilidades](408-t-281-cliente-habilidades.md) | cliente, MSW e verifica??o parcial da fixture v1.111 |
| 409 | T-282 | [Aba Habilidades](409-t-282-aba-habilidades.md) | tabela global, filtros, paginação e ações, com leitura na fixture v1.111 |
| 410 | T-283 | [Página da habilidade](410-t-283-pagina-habilidade.md) | edição global, prévia, restrições e impacto dos e2e na fixture |
| 411 | T-284 | [Seletor de classes e especializações](411-t-284-seletor-classes.md) | seletor compartilhado, formulário e face de equipamento |
| 412 | T-285 | [Lista suspensa de habilidades](412-t-285-lista-habilidades.md) | escolha por referência no equipamento, inimigo e ferreiro; e2e de criação na página |
| 413 | DOC | [Acordo do aditivo FEAT-43](413-doc-aditivo-feat-43.md) | T-289 liberada com MSW |
| 414 | T-289 | [Duração relativa à carta de origem](414-t-289-duracao-relativa.md) | aditivo validado na API real, prévia corrigida |
| 415 | T-286 | [Slot de habilidade](415-t-286-slot-habilidade.md) | editor, cartas e ferreiro verificados com MSW |
| 416 | T-288 | [Habilidades e cartas afetadas](416-t-288-habilidades-cartas-afetadas.md) | montaria, missão, chefe e importação com MSW. T-287 pendente |
| 417 | T-287 | [FEAT-43 na fixture real](417-t-287-fase-1.md) | fase 1 sem divergências observadas. Migração na API pendente |
| 418 | T-287 | [Migração na API real](418-t-287-fase-2.md) | 206 referências conferidas, FEAT-43 validada |
| 419 | UX | [Coletada com](419-ux-coletada-com.md) | destaque e tooltip na face da carta |
| 420 | FEAT-11 | [Redação de efeitos que recuperam atributos](420-redacao-descarte-mao.md) | orientação aprovada, levantamento no backend pendente |
| 421 | DOC | [Montaria sempre ativa no guia de geração](421-doc-montaria-sempre-ativa.md) | aguardando revisão: §6.7 proíbe "enquanto montada"; cartas da 123-123-123 a corrigir pelo Editor |
| 422 | T-290 | [Fundo da carta de montaria](422-t-290-fundo-da-montaria.md) | concluída: revisada pelo autor em 2026-12-21 |
| 423 | FIX | [Testes do CardForm após a FEAT-43](423-testes-cardform-feat-43.md) | concluída: texto da ajuda aprovado em 2026-12-21 |
| 424 | T-291 | [Bloco do inimigo no popover](424-t-291-bloco-do-inimigo-no-popover.md) | concluída: textos dos tooltips aprovados em 2026-12-21 |
| 425 | SPEC | [Saves em tabela paginada com filtros](425-spec-saves-paginados.md) | aguardando aprovação do autor e aditivo no backend |
| 426 | T-292 | [Cliente da lista paginada de saves](426-t-292-cliente-saves-paginados.md) | concluída: `useParties(query)`, `PartyPage`, `PARTY_QUERY_INVALID` e páginas do MSW; Doação com `pageSize=50` |
| 427 | T-293 | [Tabela, ordenação e paginação dos saves](427-t-293-tabela-ordenacao-paginacao.md) | concluída |
| 428 | T-294 | [Filtros dos saves](428-t-294-filtros-dos-saves.md) | concluída |
| 429 | T-295 | [Volta a `/` com a mesma consulta](429-t-295-volta-com-a-mesma-consulta.md) | concluída |
| 430 | T-296 | [Validação dos saves paginados contra o backend real](430-t-296-validacao-saves-paginados.md) | aguardando revisão: 16/16 cenários HTTP; CONTRATO v1.120 `validado` |
| 431 | SPEC | [Correções do Novo jogo](431-spec-correcoes-novo-jogo.md) | aguardando aditivo FEAT-39 no backend (CONTRATO v1.121) |
| 432 | T-298 | [Cliente: pontos fortes e fracos da classe](432-t-298-pontos-fortes-fracos-cliente.md) | concluída |
| 433 | T-297 | [Fundo em movimento, troca de etapa e modal do avatar](433-t-297-fundo-etapa-modal-avatar.md) | concluída |
| 434 | T-299 | [Classe e arte dos atributos](434-t-299-classe-atributos.md) | concluída |
| 435 | T-300 | [Pontos fortes e fracos no Editor](435-t-300-pontos-classe.md) | concluída |
| 436 | T-301 | [Ajuda, ícones e restauração na Build](436-t-301-build.md) | concluída |
| 437 | T-302 | [Validação real dos pontos da classe](437-t-302-pontos-classe.md) | concluída |
| 439 | T-306 | [Classe enxuta e modal do avatar](439-t-306-classe-enxuta.md) | concluída |
| 438 | T-303 a T-305 | [Galeria padrão e upload no Novo jogo](438-galeria-avatar.md) | T-303 a T-305 concluídas. Catálogo, vínculos e uploads conferidos. PNG ausente restaurado pelo backend e revalidado com API real |
| 440 | D-160 | [Conteúdo padrão das classes](440-d-160-conteudo-classes.md) | concluída (T-307 e T-308) |
| 441 | T-307 | [Nome embaixo dos ícones da especialização](441-t-307-nome-icones-especializacao.md) | concluída |
| 442 | T-308 | [Validação do conteúdo padrão das classes](442-t-308-validacao-conteudo-classes.md) | concluída |
| 443 | T-309 | [Especializações só com ícones e ajuda no título](443-t-309-especializacoes-so-icones.md) | aguardando revisão |
| 444 | T-310 | [Ordem alfabética, divisores e proporção dos ícones](444-t-310-ordem-divisores-icones.md) | aguardando revisão |
| 445 | T-311 | [Tipografia por classe e cabeçalho na Build](445-t-311-tipografia-classes.md) | aguardando revisão |
| 446 | T-312 | [Grafo da Build, química, trava e "Como montar"](446-t-312-grafo-build.md) | aguardando revisão |
| 447 | T-313 | [Peças maiores e "onde estou"](447-t-313-pecas-onde-estou.md) | aguardando revisão |
| 448 | T-314 | [Destaque de interação e mini menu](448-t-314-destaque-interacao.md) | aguardando revisão |
| 449 | T-315 | [Destaque nas cartas da mão](449-t-315-destaque-mao.md) | aguardando revisão |
| 450 | T-315 | [Aditivo da mão validado no backend real](450-t-315-validacao-backend.md) | validado |
| 451 | T-316 a T-321 | [Revisão da partida na Costa Velha](451-revisao-costa-velha.md) | planejamento aprovado |
| 452 | T-316 | [Saldo inicial de 1 PA](452-t-316-saldo-inicial.md) | concluída |
| 453 | T-317 | [Artes das zonas](453-t-317-artes-das-zonas.md) | concluída |
| 454 | T-318 | [Desfecho no encontro](454-t-318-desfecho-no-encontro.md) | concluída |
| 455 | T-319 | [Mapa no palco e arrasto](455-t-319-mapa-no-palco.md) | concluída |
| 456 | T-320 | [Composição e transições da mão](456-t-320-mao.md) | concluída |
| 457 | T-321 | [Auditoria dos objetivos da coleção](457-t-321-objetivos-auditoria.md) | concluída |
| 458 | T-321 | [Popover de objetivos da coleção](458-t-321-objetivos-popover.md) | concluída |
| 459 | T-321 | [Objetivos validados contra o backend real](459-t-321-validacao-backend.md) | concluída |
| 460 | T-322 | [Popover da zona na passagem de dimensão](460-t-322-popover-na-passagem.md) | concluída |
| 461 | T-323 | [E2E do teclado e ordem das classes](461-t-323-e2e-teclado-classes.md) | concluída |
| 462 | CONTRATO | [Tolerância nas prioridades da IA (FEAT-45)](462-contrato-feat-45-tolerancia-ia.md) | concluída |
| 463 | T-324 | [Tolerância das prioridades no laboratório](463-t-324-tolerancia-prioridades-ia.md) | concluída |
| 464 | T-325 | [Tolerância validada contra o backend real](464-t-325-validacao-backend.md) | concluída |
| 465 | ROADMAP | [Situações da FEAT-44 e da FEAT-11](465-roadmap-1-106-situacoes.md) | concluída |
| 466 | CONTRATO | [Critérios extras dos inimigos (FEAT-46)](466-contrato-feat-46-criterios-inimigos.md) | concluída |
| 467 | T-326 | [Critérios extras dos inimigos no cliente](467-t-326-criterios-inimigos.md) | concluída |
| 468 | T-327 | [Critérios dos inimigos validados contra o backend real](468-t-327-validacao-backend.md) | concluída |
| 469 | CONTRATO | [Fases e ataque anunciado dos inimigos (FEAT-47)](469-contrato-feat-47-fases-e-anuncio.md) | concluída |
| 470 | T-328 | [Fases e ataque anunciado no cliente](470-t-328-fases-e-anuncio.md) | concluída |
| 471 | T-329 | [Fases e ataque anunciado na API real](471-t-329-validacao-feat-47.md) | concluída |
| 472 | SPEC | [Planejamento da revisão da partida (pasta FIXES)](472-spec-revisao-fixes.md) | concluída |
| 473 | T-330 | [Resultado do combate no palco, equipamentos e cabeçalho maiores](473-t-330-palco-e-lateral.md) | concluída |
| 474 | T-331 | [Detalhe da carta em tamanho grande](474-t-331-detalhe-grande.md) | concluída |
| 475 | T-332 | [Popover horizontal da zona e setas do autor](475-t-332-popover-e-setas.md) | concluída |
| 476 | T-333 | [Fluidez da mão](476-t-333-fluidez-da-mao.md) | concluída |
| 477 | T-334 | [Inventário em grade e largura dos modais](477-t-334-inventario-em-grade.md) | concluída |
| 478 | T-335 | [Pasta TCG como pasta de cartas](478-t-335-pasta-em-bolsos.md) | concluída |
| 479 | CONTRATO | [Carta no convite de combate (aditivo FEAT-22)](479-contrato-feat-22-carta-no-convite.md) | concluída |
| 480 | T-336 | [Palco do combate e convite](480-t-336-palco-do-combate.md) | concluída |
| 481 | T-337 | [Contrato de um inimigo por bloco](481-t-337-um-inimigo-por-bloco.md) | concluída |
| 482 | CONTRATO | [Um inimigo por bloco acordado](482-contrato-um-inimigo-por-bloco-acordado.md) | concluída |
| 483 | T-338 | [Um inimigo por bloco no cliente e no Editor](483-t-338-um-inimigo-por-bloco-no-cliente.md) | concluída |
| 484 | T-339 | [Conferir os pontos e apagar FIXES](484-t-339-conferir-pontos-fixes.md) | concluída |
| 485 | T-340 | [Prévia estável e decks da dimensão](485-t-340-previa-decks.md) | concluída |
| 486 | FEAT-48 | [Planejamento do modo de jogo, tempo e início da vez](486-spec-feat-48-modo-de-jogo.md) | concluída |
| 487 | T-342 | [Overlay de início da vez](487-t-342-overlay-inicio-da-vez.md) | concluída |
| 488 | T-341 | [Contrato da FEAT-48 acordado](488-t-341-contrato-feat-48-acordado.md) | concluída |
| 489 | T-343 | [Cliente e fixtures da FEAT-48](489-t-343-cliente-feat-48.md) | concluída          |
| 490 | T-344 | [Tela Modo de jogo](490-t-344-tela-modo-de-jogo.md) | concluída |
| 491 | T-345 | [Tela da campanha](491-t-345-tela-da-campanha.md) | concluída |
| 492 | T-346 | [Tempo da partida](492-t-346-tempo-da-partida.md) | concluída |
| 493 | T-347 | [Validação da FEAT-48 na API real](493-t-347-validacao-feat-48.md) | aguardando revisão |
| 494 | T-348 | [Revisão solo e construção da build](494-t-348-build.md) | aguardando revisão |
| 495 | T-350 | [Acordo da FEAT-49](495-feat-49-acordo.md) | acordo recebido |
| 496 | T-349 | [Fundo de Modo de jogo](496-t-349-modo.md) | aguardando revisão |
| 497 | T-05 | [Revisão da tipografia geral](497-t-05-tipografia.md) | aguardando revisão |
| 498 | T-350 | [Campanha com paginação por altura](498-t-350-campanha.md) | validada na API real |
| 499 | T-351 | [Classe sem rolagem](499-t-351-classe.md) | validada com MSW |
| 500 | T-352 | [Ampliação imediata na mão](500-t-352-mao.md) | validada com MSW |
| 501 | T-353 | [Objetivos por membro](501-t-353-objetivos.md) | validada com MSW |
| 502 | T-354 | [Setas e peças do mapa](502-t-354-mapa.md) | validada com MSW |
| 503 | T-355 | [Encontro e inventário lateral](503-t-355-encontro.md) | validada com MSW |
| 504 | T-356 | [Ativação e pagamento](504-t-356-ativacao.md) | validada com MSW |
| 505 | T-348 a T-356 | [Revisão dos oito pontos solo](505-revisao-solo.md) | aprovação pendente |
| 506 | T-348 | [Dicas dos atributos da build](506-dicas-build.md) | validado com MSW |
| 507 | T-353 | [Membros e pontos de ação](507-cabecalho-mesa.md) | validado com MSW |
| 508 | REQ-16 e REQ-152 | [Isolamento do avatar](508-isolamento-avatar.md) | 565 testes passaram |
| 509 | T-348 a T-356 | [Revisão final dos oito pontos](509-revisao-final-solo.md) | pendências no teste de campanha e no mapa |
| 510 | T-345 | [Retorno à campanha independente da paginação](510-retorno-campanha.md) | REQ-317 validado nas duas alturas |
| 511 | REQ-34 e REQ-139 | [Chaves do popover do mapa](511-chaves-mapa.md) | console sem avisos ao abrir zonas e voltar ao mapa |
| 512 | T-348 a T-356 | [Conclusão da revisão solo](512-conclusao-revisao-solo.md) | oito pontos prontos para aprovação integral |
| 513 | T-355 | [Avatar na API real e fechamento da FIXES](513-fechamento-fixes.md) | aguardando revisão |
| 514 | T-357 | [Fonte, botão "X" e retomada](514-t-357-fonte-fechar-retomada.md) | fonte 12% maior, "X" único para fechar, sem "Reenviar/Retomar" indevidos |
| 515 | T-358 | [Novo jogo: classe e build](515-t-358-novo-jogo-classe-build.md) | painel da classe na altura livre e modificadores no alto à direita |
| 516 | T-359 | [Cabeçalho, mapa e popover da zona](516-t-359-cabecalho-mapa-zona.md) | avatar e recursos no cabeçalho, mapa maior, zona com termos |
| 517 | T-360 | [Evento aleatório, Desistir, Fugir e voltar ao mapa](517-t-360-evento-desistir-fugir.md) | área de soltar alta, "Pagar com esta carta", popover explicativo |
| 518 | T-361 | [Carta do inimigo e Objetivos](518-t-361-carta-inimigo-objetivos.md) | nome em linha própria, informações ocultas na partida, dica flutuante |
| 519 | T-362 | [Arena do combate e menu do inimigo](519-t-362-arena-combate.md) | carta, linha do tempo, participantes em esferas e menu por alvo |
| 520 | T-363 | [Apresentação das transições do combate](520-t-363-apresentacao-combate.md) | golpes, balões, dano e ciclo em sequência, com "Pular" |
| 521 | T-366 | [Conferência dos pontos e arquivo da FIXES](521-t-366-fechamento-fixes.md) | imagens arquivadas; pontos de backend na T-364 |
| 522 | FEAT-50 | [Contrato da FEAT-50 acordado](522-feat-50-contrato-acordado.md) | seis ajustes do backend aceitos; T-364 liberada; ordem de entrega |
| 523 | T-364 | [FEAT-50 no cliente](523-t-364-feat-50-cliente.md) | concluída |
| 524 | T-364 | [Fixtures da FEAT-50 no contrato v1.169](524-feat-50-fixtures-v1-169.md) | ordem cura → revelação, cura paga com transição e alvo em si mesmo |
| 525 | T-367 | [Sete e2e antigos corrigidos](525-t-367-e2e-antigos.md) | concluída |
| 526 | T-368 | [E2E do REQ-193 estável](526-t-368-e2e-req-193.md) | concluída |
| 527 | T-365 | [FEAT-50 contra a API real](527-t-365-feat-50-api-real.md) | concluída |
| 528 | T-369 | [Motivo da fuga indisponível em pt-BR](528-t-369-motivo-da-fuga.md) | concluída |
| 529 | T-370 | [Nome em pt-BR para todo campo do Editor](529-t-370-nomes-dos-campos.md) | concluída |
| 530 | T-371 | [E2E do REQ-306, do REQ-338 e do REQ-138 estáveis](530-t-371-e2e-instaveis.md) | concluída |
| 531 | T-372 | [E2E do REQ-304 estável](531-t-372-e2e-req-304.md) | concluída |
| 532 | T-362 / T-363 | [Ataque e tipografia das cartas de evento](532-ataque-cartas-evento.md) | correção visual |
| 533 | T-373 a T-379 | [Segunda revisão da partida: avisos, tapete, telas cheias e inventário](533-t-373-t-379-revisao-da-partida.md) | concluída |
| 534 | T-380 | [Contrato acordado e "Só recuperar"](534-t-380-so-recuperar.md) | concluída |
| 535 | T-381 | [Reforço de ataque](535-t-381-reforco-de-ataque.md) | concluída |
| 536 | T-382 | [Técnica de classe e resumo do jogador](536-t-382-tecnica-de-classe.md) | concluída |
| 537 | T-384 | [Preparo da validação da FEAT-52 na API real](537-t-384-preparo-feat-52.md) | concluída |
| 538 | T-384 | [FEAT-52 contra a API real](538-t-384-feat-52-api-real.md) | concluída |
| 539 | T-383 | [Design system](539-t-383-design-system.md) | concluída |
| 540 | T-384 | [FEAT-51 contra a API real](540-t-384-feat-51-api-real.md) | concluída |
| 541 | T-384 | [FEAT-53 contra a API real](541-t-384-feat-53-api-real.md) | concluída |
| 542 | T-384 | [Revisão dos textos de ajuda](542-t-384-textos-de-ajuda.md) | concluída |
| 543 | FEAT-54 | [Calibragem na API real](543-feat-54-api-real.md) | concluída |
| 544 | T-385 | [Recusa por pagamento restringido](544-t-385-pagamento-restringido.md) | concluída |
| 545 | CONFIG | [Permissões e escopo do Claude Code](545-config-permissoes-claude-code.md) | aguardando revisão |
| 546 | T-386 a T-388 | [Revisão de voz e planejamento do lote](546-revisao-de-voz.md) | três tarefas abertas |
| 547 | T-389 | [Duplicação e intermitência de avisos](547-t-389-avisos.md) | investigação inicial, correção pendente |
| 548 | T-390 | [Estabilidade do painel de equipamentos](548-t-390-painel-equipamentos.md) | planejamento aprovado, implementação pendente |
| 549 | T-391 | [Dissolução das cartas na resolução de eventos](549-t-391-cartas-eventos.md) | planejamento aprovado, implementação pendente |
| 550 | T-392, T-388 e T-390 | [Mapa e painéis laterais](550-t-392-inventario-evento.md) | planejamento revisado, três tarefas abertas |
| 551 | T-393 | [Cabeçalho da partida e identidade do participante da vez](551-t-393-cabecalho-partida.md) | planejamento aprovado, implementação pendente |
| 552 | T-394 | [Carrossel da pilha de descarte](552-t-394-carrossel-descarte.md) | aberta, dados ordenados a confirmar |
| 553 | PROC | [Skill `/ajustes-voz`: dinâmica dos ajustes por voz](553-ajustes-voz.md) | concluída |
| 554 | T-395 a T-397 | [Revisão da etapa Build do Novo jogo](554-t-395-t-397-build.md) | planejamento aprovado, implementação pendente |
| 555 | T-398 | [Avisos da partida mais curtos e com flutuação suave](555-t-398-avisos-flutuantes.md) | planejamento aprovado, implementação pendente |
| 556 | T-393 e T-399 | [Tambor de quem joga e ficha do ajudante de IA](556-t-393-t-399-tambor-e-ficha.md) | planejamento aprovado, implementação pendente |
| 557 | T-400 | [Abrir o resumo pela moeda no mapa](557-t-400-moeda-no-mapa.md) | planejamento aprovado, implementação pendente |
| 558 | T-401 | [Onde estou e para onde posso ir no mapa](558-t-401-onde-estou-no-mapa.md) | planejamento aprovado, implementação pendente |
| 559 | T-402 | [Painel de Objetivos com o visual do jogo](559-t-402-painel-de-objetivos.md) | planejamento aprovado, implementação pendente |
| 560 | T-403 | [Mapa como tapete da mesa](560-t-403-mapa-como-tapete.md) | planejamento aprovado, implementação pendente |
| 561 | T-404 e T-405 | [Assistir à vez dos outros pelo mapa](561-t-404-t-405-plateia-no-mapa.md) | planejamento aprovado, implementação pendente (T-405 depende do backend) |
| 562 | T-406 e T-407 | [Tela de evento aleatório e cartas dos desfechos](562-t-406-t-407-tela-de-evento.md) | planejamento aprovado, implementação pendente |
| 563 | T-408 e T-386 | [Barra da classe sempre visível](563-t-408-barra-da-classe.md) | planejamento aprovado, implementação pendente |
| 564 | T-409 a T-412 | [Reforço e brilho da vez no combate](564-t-409-t-412-reforco-no-combate.md) | planejamento aprovado, implementação pendente (T-412 depende do backend) |
| 565 | T-387 e T-413 | [Etapa Classe: arranjo, textos e travas](565-t-387-t-413-etapa-classe.md) | planejamento aprovado, implementação pendente (T-413 depende do backend) |
| 566 | T-414 a T-418 | [Movimento e reordenação da mão](566-t-414-t-418-mao.md) | cinco tarefas abertas, implementação pendente |
| 567 | T-419 | [Leitura do aviso de troca de vez](567-t-419-aviso-vez.md) | planejamento registrado, implementação pendente |
| 568 | T-393 | [Pontos restantes e rodada no cabeçalho](568-t-393-pontos-rodada.md) | complemento do item 24, implementação pendente |
| 569 | T-420 a T-425 | [Fluxo inicial e estabilidade das tabelas](569-t-420-t-425-fluxo-inicial.md) | seis tarefas abertas, diagnóstico inicial por leitura |
| 570 | T-426 | [Fundo do material no detalhe em partida](570-t-426-fundo-material.md) | planejamento registrado, implementação pendente |
| 571 | T-406 e T-407 | [Painel direito do resultado do evento](571-t-406-resultado-evento.md) | complemento do item 27, implementação pendente |
| 572 | T-427 a T-432 | [Modelos 3D pontuais](572-feat-55-modelos-3d.md) | FEAT-55 planejada para o futuro, implementação não autorizada |
| 573 | CHORE | [Rodar só os testes afetados](573-chore-testes-afetados.md) | aguardando revisão |
| 574 | CHORE | [Desenvolvimento mais rápido e reutilização primeiro](574-chore-instrucoes-ageis.md) | aguardando revisão |
| 575 | CHORE | [Documentos compartilhados em texto neutro](575-chore-documentos-neutros.md) | aguardando revisão |
| 576 | T-409 e propostas | [Pacote de pedidos ao backend da revisão de voz](576-pacote-backend-revisao-voz.md) | aguardando revisão |
| 577 | T-386, T-405 e T-412 | [Acordo das FEAT-56 a 59 e alinhamento do cliente](577-feat-56-58-59-alinhamento.md) | aguardando revisão |
| 578 | T-409 | [Motivo da recusa do Reforço](578-t-409-motivo-da-recusa.md) | aguardando revisão |
| 579 | T-411 | [Brilho da vez no combate](579-t-411-brilho-da-vez.md) | aguardando revisão |
| 580 | T-410 | [Reforço pelas cartas da mão](580-t-410-reforco-pela-mao.md) | aguardando o teste do autor |
| 581 | T-414 a T-418 | [Movimento e ordem da mão](581-t-414-t-418-mao.md) | aguardando o teste do autor |
| 582 | CHORE | [Planejamento e verificação por escopo](582-chore-fluxo.md) | aguardando revisão |
| 583 | T-388, T-390, T-392 e T-403 | [Mesa da partida](583-t-388-t-403-mesa.md) | aguardando o teste do autor |
| 584 | T-389, T-393, T-398 e T-400 a T-402 | [Cabeçalho, avisos, Objetivos e mapa](584-t-389-t-402-cabecalho-avisos-mapa.md) | aguardando o teste do autor |
| 585 | T-391, T-406 a T-408 e T-419 | [Evento, Técnica e aviso de vez](585-t-391-t-419-evento-tecnica.md) | aguardando o teste do autor |
| 586 | T-387, T-395 a T-397 e T-413 | [Novo jogo: classe e build](586-t-387-t-413-novo-jogo.md) | aguardando o teste do autor |
| 587 | T-394 e T-399 | [Descarte em carrossel e ficha do ajudante](587-t-394-t-399-descarte-e-ficha.md) | aguardando o teste do autor |
| 588 | T-404 e T-405 | [Assistir à vez dos outros pelo mapa](588-t-404-t-405-assistir-a-vez-dos-outros.md) | aguardando o teste do autor |
| 589 | T-386 e T-412 | [Técnica no combate e inimigo que impede o Reforço](589-t-386-t-412-tecnica-e-reforco-no-combate.md) | aguardando o teste do autor |
| 590 | FEAT-39 e FEAT-56 a FEAT-59 | [Validação no Chromium com a API real](590-integracao-navegador.md) | aguardando cenários |
| 591 | FEAT-39 e FEAT-56 a FEAT-59 | [Validação adicional no Chromium](591-integracao-adicional.md) | validação parcial |
| 592 | FEAT-57 | [Busca de atributo no descarte](592-busca-descarte.md) | aguardando revisão |
| 593 | FEAT-57 | [Busca no descarte na API real](593-feat-57-api-real.md) | aguardando revisão |
| 594 | FEAT-57 | [Motivo na recusa da busca no descarte](594-motivo-busca-descarte.md) | aguardando revisão |
| 595 | FEAT-59 | [Presença Opressora revelada na API real](595-feat-59-api-real.md) | aguardando revisão |
| 596 | UX | [Título inteiro na carta do combate](596-titulo-carta-combate.md) | aguardando revisão |
| 597 | T-420 e T-424 a T-426 | [Entrada do jogo, saves e fundo do material](597-t-420-t-424-a-t-426-entrada-saves-e-material.md) | aguardando o teste do autor |
| 598 | T-421 a T-423 | [Modo de jogo, configurações e regras](598-t-421-a-t-423-telas-de-leitura.md) | aguardando o teste do autor |
