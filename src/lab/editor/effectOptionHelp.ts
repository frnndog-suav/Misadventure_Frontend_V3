/**
 * Explicação da opção escolhida em cada seletor do efeito (REQ-202, D-87).
 * Textos do frontend, redigidos a partir do README 13 (partes do efeito),
 * 13.1 (gatilho), 13.2 (custo), 13.3 (ativação), 13.4 (duração) e 13.6
 * (bônus e penalidades) e B.Q2 (polaridade de zona e dimensão).
 */
export const effectOptionHelp = {
  trigger: {
    none: 'O efeito não depende de um acontecimento. Sem custo, fica sempre ligado enquanto a carta estiver ativa; com custo, o jogador o ativa nos momentos de uso (README 13).',
    onAbilityUsed:
      'Dispara quando o jogador usa uma habilidade. Se houver custo, o jogo pergunta se ele quer pagar (README 13.1, gatilho de habilidade).',
    onElementAbilityUsed:
      'Dispara quando o jogador usa uma habilidade de um elemento específico, como Fogo. Informe o elemento abaixo.',
    onCombatFleeAttempt:
      'Dispara quando o jogador tenta fugir de um combate (README 13.1, gatilho de evento de combate).',
    onEnemyDefeated:
      'Dispara ao derrotar inimigos. Informe quantos inimigos abaixo.',
    onEnemyCategoryDefeated:
      'Dispara ao derrotar um inimigo de uma categoria, como Elite. Informe a categoria abaixo.',
    onElementDamageTaken:
      'Dispara ao receber dano de um elemento. Informe o elemento abaixo.',
    onElementalAdvantageHit:
      'Dispara quando o jogador acerta um inimigo com vantagem elemental (README 13.1, gatilho de elemento).',
    onAttackedByEnemyBehavior:
      'Dispara quando o jogador é atacado por um inimigo com um comportamento, como Agressivo. Informe o comportamento abaixo.',
  },
  cost: {
    none: 'O efeito é gratuito: nada é pago para ativá-lo (README 13.2).',
    consumeSelf:
      'O custo é a própria carta: ela vai para o limbo ao usar o efeito. É o custo dos consumíveis (README 13).',
    spendVigor:
      'O jogador gasta vigor para ativar o efeito. Sem vigor suficiente, o efeito não pode ser ativado. Informe a quantidade abaixo.',
    payGold:
      'O jogador paga moedas de ouro para ativar o efeito. Sem ouro suficiente, o efeito não pode ser ativado. Informe a quantidade abaixo.',
    donateLife:
      'O jogador doa pontos de vida e pode ficar com 0 de vida e ser nocauteado; o jogo avisa antes. Informe a quantidade abaixo.',
    reducePeak:
      'O jogador reduz o Pico para ativar o efeito. É um custo raro, para efeitos muito fortes. Informe quanto abaixo.',
    discardFromHand:
      'O jogador descarta cartas de atributo da mão para a pilha de descarte de atributos. Informe a quantidade abaixo.',
  },
  activation: {
    none: 'O efeito não faz nada por si só; serve, por exemplo, para uma carta cujo texto é só descritivo.',
    heal: 'Recupera vida do jogador, nunca acima da vida máxima. Informe a quantidade abaixo.',
    gainGold: 'O jogador ganha moedas de ouro. Informe a quantidade abaixo.',
    restoreVigor:
      'Recupera vigor do jogador, nunca acima do Pico. Informe a quantidade abaixo.',
    modifierFlat:
      'Soma ou subtrai um valor fixo de um ou mais modificadores. Um efeito que fica ativo precisa de duração persistente e de marcação de bônus ou penalidade (README 13.6).',
    restrictPayment:
      'Limita com o que o jogador pode pagar custos enquanto o efeito durar. Escolha as restrições abaixo.',
    loseGold: 'O jogador perde moedas de ouro. Informe a quantidade abaixo.',
    loseLife: 'O jogador perde pontos de vida. Informe a quantidade abaixo.',
    gainPeak: 'Aumenta o Pico do jogador. Informe a quantidade abaixo.',
    drawCards:
      'O jogador compra cartas do deck de atributos para a mão. Informe a quantidade abaixo.',
    modifierPercent:
      'Soma ou subtrai uma porcentagem de um ou mais modificadores. Um efeito que fica ativo precisa de duração persistente e de marcação de bônus ou penalidade (README 13.6).',
    keepPeakOnKnockout:
      'Muda uma regra padrão: o jogador não perde Pico ao ser nocauteado enquanto o efeito durar (README 13.3, interação de regra).',
    removeBuffs:
      'Remove os bônus (buffs) que o jogador tem no momento (README 13.6).',
    removeDebuffs:
      'Remove as penalidades (debuffs) que o jogador tem no momento (README 13.6).',
    loseMount: 'O jogador perde a montaria que estiver usando.',
    revealEnemyInfo:
      'Mostra ao grupo informações ocultas do inimigo até o fim do combate. Só funciona em combate e com duração imediata (README 13.3).',
    forbidTrade:
      'Impede o comércio na zona enquanto o efeito durar. Só vale para efeitos de zona.',
    fleeTargetOverride:
      'Fixa o valor de sucesso da fuga, no lugar do valor padrão. Informe o valor abaixo (README 13.3, interação de regra).',
    fleeTargetModifier:
      'Aumenta ou diminui o valor de sucesso da fuga. Informe o ajuste abaixo (README 13.3, interação de regra).',
    diceResultModifier:
      'Soma ou subtrai um valor do resultado dos dados rolados (README 13.3, interação de dados). Informe o ajuste abaixo.',
  },
  duration: {
    immediate:
      'A ativação acontece na hora, uma só vez, e não se prolonga (README 13.4).',
    whileSourceActive:
      'O efeito vale enquanto a carta que o tem estiver ativa, e acaba quando ela sair de jogo.',
    forOwnTurns:
      'O efeito vale durante as próximas vezes do próprio jogador. Informe quantas abaixo.',
    forRounds:
      'O efeito vale durante um número de rodadas. Informe quantas abaixo.',
    infinite:
      'O efeito fica em vigor até que outra carta, efeito ou habilidade o desabilite (README 13.4).',
    untilEndOfTurn: 'O efeito vale até o fim da vez atual do jogador.',
    untilStartOfNextTurn:
      'O efeito vale até o início da próxima vez do jogador.',
    untilEndOfRound: 'O efeito vale até o fim da rodada atual.',
    untilLeaveZone: 'O efeito vale até o jogador sair da zona atual.',
    untilPartyEnd: 'O efeito vale até o fim da partida.',
    untilKnockout: 'O efeito vale até o jogador ser nocauteado.',
    untilEventEnd: 'O efeito vale até o fim do evento em andamento.',
    untilEventPhaseEnd:
      'O efeito vale até o fim da fase do evento em andamento (antecipação, encontro, êxito ou revés).',
    whileInThisZone:
      'O efeito vale enquanto o jogador estiver nesta zona, e acaba ao sair dela.',
  },
  mark: {
    '': 'Sem marca: o efeito é imediato e não fica registrado como bônus nem penalidade.',
    buff: 'Bônus (buff): o efeito permanece ativo e aparece como bônus do jogador (README 13.6).',
    debuff:
      'Penalidade (debuff): o efeito permanece ativo e aparece como penalidade do jogador (README 13.6).',
  },
  polarity: {
    positive:
      'Efeito positivo: o efeito da zona é marcado como bom para quem está nela (README B.Q2).',
    negative:
      'Efeito negativo: o efeito da zona é marcado como ruim para quem está nela (README B.Q2).',
  },
} as const satisfies Record<string, Record<string, string>>

type Choice = readonly [string, string]

/** Tipos de cada parte do efeito e seus nomes, como aparecem nos seletores. */
export const basicParts = {
  trigger: [
    ['none', 'Sem gatilho'],
    ['onAbilityUsed', 'Ao usar habilidade'],
    ['onElementAbilityUsed', 'Ao usar habilidade de um elemento'],
    ['onCombatFleeAttempt', 'Ao tentar fugir'],
    ['onEnemyDefeated', 'Ao derrotar inimigos'],
    ['onEnemyCategoryDefeated', 'Ao derrotar inimigo de uma categoria'],
    ['onElementDamageTaken', 'Ao receber dano elemental'],
    ['onElementalAdvantageHit', 'Ao acertar com vantagem elemental'],
    [
      'onAttackedByEnemyBehavior',
      'Ao sofrer ataque de inimigo com um comportamento',
    ],
  ],
  cost: [
    ['none', 'Sem custo'],
    ['consumeSelf', 'Consumir a carta'],
    ['spendVigor', 'Gastar vigor'],
    ['payGold', 'Pagar ouro'],
    ['donateLife', 'Doar vida'],
    ['reducePeak', 'Reduzir o Pico'],
    ['discardFromHand', 'Descartar cartas da mão'],
  ],
  activation: [
    ['none', 'Sem ativação'],
    ['heal', 'Recuperar vida'],
    ['gainGold', 'Ganhar ouro'],
    ['restoreVigor', 'Recuperar vigor'],
    ['modifierFlat', 'Alterar modificador'],
    ['restrictPayment', 'Restringir pagamentos'],
    ['loseGold', 'Perder ouro'],
    ['loseLife', 'Perder vida'],
    ['gainPeak', 'Ganhar Pico'],
    ['drawCards', 'Comprar cartas de atributo'],
    ['modifierPercent', 'Alterar modificadores em porcentagem'],
    ['keepPeakOnKnockout', 'Preservar Pico no nocaute'],
    ['removeBuffs', 'Remover bônus próprios'],
    ['removeDebuffs', 'Remover penalidades próprias'],
    ['loseMount', 'Perder a montaria'],
    ['revealEnemyInfo', 'Revelar informação do inimigo'],
    ['forbidTrade', 'Impedir comércio'],
    ['fleeTargetOverride', 'Fixar alvo de fuga'],
    ['fleeTargetModifier', 'Alterar alvo de fuga'],
    ['diceResultModifier', 'Alterar resultado do dado'],
  ],
  duration: [
    ['immediate', 'Imediata'],
    ['whileSourceActive', 'Enquanto a carta estiver ativa'],
    ['forOwnTurns', 'Por turnos próprios'],
    ['forRounds', 'Por rodadas'],
    ['infinite', 'Indefinida'],
    ['untilEndOfTurn', 'Até o fim da vez'],
    ['untilStartOfNextTurn', 'Até o início da próxima vez'],
    ['untilEndOfRound', 'Até o fim da rodada'],
    ['untilLeaveZone', 'Até sair da zona'],
    ['untilPartyEnd', 'Até o fim da partida'],
    ['untilKnockout', 'Até o nocaute'],
    ['untilEventEnd', 'Até o fim do evento'],
    ['untilEventPhaseEnd', 'Até o fim da fase do evento'],
  ],
} as const

export type Part = keyof typeof basicParts

/** Tipos sem campos guiados, editados só pelo JSON (FEAT-60, D-210). */
const fileKindLabels: Record<string, string> = {
  whileHealthPercent: 'Enquanto a vida estiver numa porcentagem',
  whileEquipped: 'Enquanto tiver o equipamento em uso',
  onBasicAttack: 'Ao fazer um ataque básico',
  onCombatCycleEnd: 'Ao fim de cada ciclo de combate',
  whileTargetEnemyType: 'Ao atacar um inimigo de um dos tipos indicados',
  onElementAbilityDamage:
    'Ao causar dano com uma habilidade do elemento indicado',
  whileTargetHealthPercent: 'Ao atacar um inimigo com a vida numa porcentagem',
  whileFirstStrike: 'No primeiro ataque, se o alvo ainda não agiu',
  whileSlotEmpty: 'Enquanto não houver equipamento nos slots indicados',
  onLifeCostPaid: 'Ao pagar um custo com vida',
  enemyAuraFlat: 'Penalidade para todos os inimigos no combate',
  combatAuraFlat: 'Bônus para si e aliados no combate',
  extraEnchantment: 'Encantamento extra',
  whileUsingAbility: 'Ao usar uma habilidade com os filtros indicados',
  onCombatWon: 'Ao vencer um combate',
  abilityVigorCostModifier: 'Alterar o custo em Vigor da habilidade',
  channelChargeModifier: 'Alterar as cargas da habilidade Canalizada',
  enemyDebuffBoost: 'Efeitos negativos mais fortes nos inimigos',
  chooseNextAbilityElement: 'Escolher o elemento da próxima habilidade',
  restoreVigorInZone: 'Recuperar Vigor para si e aliados na zona',
  ignoreZoneEntryHarm: 'Ignorar efeitos negativos ao entrar numa zona',
  healingBonus: 'Curas mais fortes',
  consumableBonus: 'Consumíveis com a etiqueta indicada mais fortes',
  damageConsumableBonus: 'Consumíveis de dano mais fortes',
  refinedEquipmentBonus: 'Bônus por equipamento refinado',
  craftMaterialDiscount: 'Menos materiais ao Criar',
  extraScavenge: 'Carta extra ao Vasculhar',
  freeScavenge: 'Vasculhar sem gastar ponto de ação',
  marketPriceModifier: 'Alterar os preços do mercado',
  rollGold: 'Rolar um dado por ouro',
  sanityWildcard: 'Sanidade vale qualquer atributo em custos',
  inspectEvent: 'Ver a próxima carta de evento',
  orderDeck: 'Reordenar o topo do deck de atributos',
  chooseRoll: 'Rolar dois dados e escolher um',
  silenceEnemy: 'Impedir as habilidades do inimigo',
  poisonOnAttack: 'Envenenar ao causar dano com ataque',
  rollCombatBonus: 'Rolar um bônus no início do combate',
  combatPact: 'Ataque em troca de vida no combate',
  charismaWildcard: 'Carisma vale qualquer atributo em eventos',
  transmuteMaterials: 'Trocar materiais da mesma raridade',
  onZoneActionUsed: 'Ao usar uma ação de zona',
  onEnterZoneFilter: 'Conforme o tipo da zona',
  whileHandCount: 'Conforme as cartas na mão',
  whileInventoryResourceCount: 'Conforme as cartas no inventário',
  gainBaseHealth: 'Aumentar a vida base',
  extraAttack: 'Ataque básico a mais',
  elementalAdvantageOverride: 'Alterar o bônus da vantagem elemental',
  untilNextCombatEnd: 'Até o fim do próximo combate',
  untilCombatOrTurnEnd: 'Até o fim do próximo combate ou da vez',
  forCombatCycles: 'Por ciclos de combate',
}

/** Nome do tipo escolhido numa parte do efeito, para o resumo (REQ-202). */
export function partKindLabel(part: Part, kind: string): string {
  const options: readonly Choice[] =
    part === 'duration'
      ? [
          ...basicParts.duration,
          ['whileInThisZone', 'Enquanto estiver nesta zona'],
        ]
      : basicParts[part]
  return (
    options.find(([key]) => key === kind)?.[1] ?? fileKindLabels[kind] ?? kind
  )
}
