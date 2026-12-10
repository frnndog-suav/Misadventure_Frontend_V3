/** Textos de ajuda da Missão de Zona (REQ-233, README 21). Só descrevem; as regras ficam no backend. */

export const questSummaryHelp =
  'O que a missão pede, em uma ou duas frases, como o jogador lê no quadro de missões da zona (README 21.2). Exemplo: “Um viajante ferido pede ajuda para chegar ao Porto.”'

export const questStagesHelp =
  'Passos que o jogador cumpre depois de pegar a missão, cada um numa zona indicada (README 21.1). A ordem da tabela é a ordem de cumprimento: o jogador só chega à etapa seguinte depois de concluir a anterior. Arraste pela alça para mudar a ordem. Exemplo: 1. falar com o guarda; 2. vencer os bandidos na estrada.'

export const questRewardsHelp =
  'O que o jogador recebe ao finalizar a missão (README 21.1). A ordem da tabela é a ordem de entrega. Sem ganho explícito de Pico, a missão usa o ganho padrão de missão de zona (README, Apêndice A, “Pico por fonte”). Exemplo: 1. ganhar 20 de ouro; 2. comprar 1 recompensa.'

export const questStageTypeHelp: Readonly<Record<string, string>> = {
  interaction:
    'Interação: o jogador chega à zona de destino e usa Continuar (ou Finalizar, na última etapa) para cumpri-la, sem teste. Exemplo: entregar uma carta ao guarda do Porto.',
  objectives:
    'Objetivos: a etapa só se cumpre depois de um número de êxitos em eventos aleatórios e de vitórias de pé em combate, contados a partir do momento em que ela se torna a atual. Exemplo: 2 êxitos e 1 vitória.',
  randomEvent:
    'Evento aleatório: na zona de destino, Continuar inicia o evento indicado; o êxito conclui a etapa, e o revés permite tentar de novo. Exemplo: o evento “Viajante ferido”.',
  combatEvent:
    'Combate: na zona de destino, Continuar inicia o combate descrito na etapa; a vitória conclui a etapa, mesmo com o dono nocauteado; derrota ou fuga permitem tentar de novo (README 21.1). Exemplo: dois bandidos na estrada.',
}

export const questStageFieldHelp = {
  type: 'Como a etapa é cumprida. Escolha um tipo para ver o que ele faz.',
  text: 'Texto que o jogador lê para saber o que fazer nesta etapa. Exemplo: “Leve o remédio ao curandeiro do Porto.”',
  locationType:
    'Como a zona de destino é indicada: por um tipo de zona (qualquer zona desse tipo serve) ou pelo título de uma zona específica (README 21.1).',
  title:
    'Título da zona onde a etapa acontece; precisa existir nesta coleção. Exemplo: Porto.',
  zoneType:
    'Tipo de zona onde a etapa acontece; qualquer zona desse tipo serve. Exemplo: Urbana.',
  randomEventSuccesses:
    'Quantos êxitos em eventos aleatórios a etapa exige. Exemplo: 2.',
  combatVictories:
    'Quantas vitórias em combate, terminadas de pé, a etapa exige. Exemplo: 1.',
  eventCardId:
    'Identificador do evento aleatório desta coleção que o jogador enfrenta na etapa. Exemplo: fixture.wounded-traveler.',
  combat:
    'Combate da etapa em JSON: inimigos, desfechos bom e ruim e as regras de fuga. Exemplo: o formato de um evento de combate, sem identificador.',
} as const

export const questLocationHelp: Readonly<Record<string, string>> = {
  zoneType:
    'Tipo da zona: a etapa vale em qualquer zona do tipo escolhido. Exemplo: qualquer zona Urbana.',
  zoneTitle:
    'Título da zona: a etapa vale só na zona com esse título. Exemplo: Porto.',
}

/** Tipo de passo da recompensa e campos complementares. */
export const questRewardTypeHelp: Readonly<Record<string, string>> = {
  effect:
    'Aplicar efeito: concede ouro ou Pico na hora, sem duração nem marca. Exemplo: ganhar 20 de ouro.',
  drawRewards:
    'Comprar recompensas: o jogador compra cartas do deck de recompensas da zona (README 3.4). Exemplo: comprar 1 recompensa.',
  searchReward:
    'Buscar recompensa por ID: procura a carta indicada no deck de recompensas e a entrega ao jogador. Exemplo: fixture.iron-sword.',
  grantReward:
    'Conceder cópias de uma carta: entrega cópias da carta indicada, sem passar pelo deck de recompensas. Exemplo: 2 cópias de fixture.potion.',
}

export const questRewardFieldHelp: Readonly<Record<string, string>> = {
  type: 'O que este passo da entrega faz. Escolha um tipo para ver o efeito no jogo.',
  count: 'Quantas cartas o jogador compra do deck de recompensas. Exemplo: 1.',
  cardId:
    'Identificador da carta entregue ao jogador. Exemplo: fixture.iron-sword.',
  copies: 'Quantas cópias da carta o jogador recebe. Exemplo: 2.',
  text: 'Texto que o jogador lê sobre este ganho. Exemplo: “Recebe 20 de ouro.”',
  amount: 'Quanto o jogador ganha. Exemplo: 20.',
  activation:
    'Ganhos aplicados na ordem da lista. Exemplo: ganhar ouro e depois ganhar Pico.',
}
