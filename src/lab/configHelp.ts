import type { LabConfig } from '../api/labConfig'

/** Chaves numéricas da configuração (REQ-06); o resto são listas (Comportamento). */
export type NumericKey = Exclude<
  keyof LabConfig['values'],
  | 'reserveDeck'
  | 'enemyAbilityPriorities'
  | 'enemyTargetPriorities'
  | 'aiPlayerPriorities'
>

/**
 * Grupos da aba "Valores do jogo" e a ordem dos campos (D-80, REQ-162).
 * Só organiza a tela: não carrega regra. Chave sem grupo não compila (abaixo).
 */
export const valueGroups = [
  {
    title: 'Partida e personagem',
    keys: [
      'minPlayers',
      'maxPlayers',
      'actionPointsPerTurn',
      'initialPeak',
      'initialVigor',
      'baseHealth',
      'initialGold',
      'initialHandSize',
    ],
  },
  {
    title: 'Atributos padrão',
    keys: [
      'defaultAttack',
      'defaultDefense',
      'defaultAccuracy',
      'defaultEvasion',
      'defaultCelerity',
      'defaultPiercing',
      'defaultReflection',
    ],
  },
  {
    title: 'Build e deck',
    keys: [
      'minDeckSize',
      'lockOneEssential',
      'lockTwoEssentials',
      'maxCopiesPerCard',
      'lockSpecializationAdditional',
      'lockSpecializationReinforcement',
      'techniqueDiscardCount',
      'techniqueVigorPercent',
      'techniqueUsesPerTurn',
    ],
  },
  {
    title: 'Combate',
    keys: [
      'maxCombatCycles',
      'combatEscapeThreshold',
      'combatEscapePeakLoss',
      'exhaustionPenaltyPercent',
      'projectileAccuracyBonusPercent',
      'areaDamagePercent',
      'shieldProjectileDamagePercent',
      'channelInterruptDamagePercent',
      'elementAdvantageBonusPercent',
      'elementDisadvantagePenaltyPercent',
      'boostMainPercent',
      'boostSecondaryPercent',
      'boostExtraMainPercent',
      'boostExtraSecondaryPercent',
      'boostQuantityPercent',
      'boostPairPercent',
      'boostTriplePercent',
      'boostQuadPercent',
      'boostQuintPercent',
      'boostMixedPairPercent',
      'boostMaxPercent',
    ],
  },
  {
    title: 'Recuperação, nocaute e fuga',
    keys: [
      'recoverHealthPercent',
      'recoverVigorPercent',
      'recoverHandSize',
      'escapeVigorPercent',
      'knockoutHealthPercent',
      'knockoutPeakLossPercent',
      'knockoutVigorCapPercent',
      'soloKnockoutGoldLossPercent',
      'soloKnockoutWaitRounds',
    ],
  },
  {
    title: 'Missões e progressão',
    keys: [
      'questBoardSize',
      'maxOpenQuests',
      'trialMinPeak',
      'trialRandomEventTarget',
      'trialCombatTarget',
      'mentorBaseGoldCost',
      'mentorRandomEventTarget',
      'mentorCombatTarget',
      'zoneQuestPeakGain',
      'genericQuestPeakGain',
      'bossPeakGain',
      'dimensionCompletionPeakGain',
    ],
  },
  {
    title: 'Armazenamento e cofre',
    keys: [
      'tcgFolderCapacity',
      'inventoryCapacity',
      'purseCapacity',
      'vaultCapacity',
      'vaultDeckSlots',
      'vaultGoldCapacity',
      'vaultExpansionSlots',
      'vaultExpansionBasePrice',
      'deckSlotExpansionSlots',
      'deckSlotExpansionBasePrice',
      'tcgFolderExpansionSlots',
      'tcgFolderExpansionBasePrice',
      'purseExpansionPricePercent',
      'vaultGoldExpansionPricePercent',
    ],
  },
  {
    title: 'Mercado e boosters',
    keys: [
      'singlesShowcaseSlots',
      'singlesDecayMax',
      'singlesPoolSize',
      'marketFactorMinPercent',
      'marketFactorMaxPercent',
      'singlesStockCommon',
      'singlesStockUncommon',
      'singlesStockRare',
      'singlesStockEpic',
      'singlesStockLegendary',
      'singlesPriceCommon',
      'singlesPriceUncommon',
      'singlesPriceRare',
      'singlesPriceEpic',
      'singlesPriceLegendary',
      'scarcityStepPercent',
      'treasureValueCommon',
      'treasureValueUncommon',
      'treasureValueRare',
      'treasureValueEpic',
      'treasureValueLegendary',
      'boosterPrice',
      'boosterCardCount',
      'boosterSalePrice',
      'boosterChanceCommon',
      'boosterChanceUncommon',
      'boosterChanceRare',
      'boosterChanceEpic',
      'boosterChanceLegendary',
    ],
  },
  {
    title: 'Ferreiro',
    keys: [
      'repairBaseGold',
      'repairGoldPerLevel',
      'repairMarkPercent',
      'realignGold',
      'realignThreshold',
      'refineGoldPerLevel',
      'refineThreshold1to3',
      'refineThreshold4to6',
      'refineThreshold7to9',
      'refineThreshold10',
      'refineBreakFromLevel',
      'refineBonusPercent',
      'enchantElementGold',
      'enchantEffectGold',
      'enchantElementThreshold',
      'enchantEffectThreshold',
      'saleRefinePercent',
      'saleEnchantPercent',
      'artificerRepairDiscountPercent',
      'artificerMaxRefineLevel',
      'artificerD20Bonus',
    ],
  },
  {
    title: 'Montarias',
    keys: [
      'mountPriceCommon',
      'mountPriceUncommon',
      'mountPriceRare',
      'mountPriceEpic',
      'mountPriceLegendary',
      'mountInventorySlots',
      'mountFolderCapacity',
    ],
  },
  { title: 'Mapa', keys: ['mapMaxAttempts'] },
] as const satisfies readonly { title: string; keys: readonly NumericKey[] }[]

/** Os 4 valores da aba "IA" (REQ-125). */
export const aiSimulationKeys = [
  'aiSimulationMaxRuns',
  'aiSimulationMaxRounds',
  'aiTargetMaxKnockoutsPer100Rounds',
  'aiTargetMaxRoundsToComplete',
] as const satisfies readonly NumericKey[]

/** O valor do quadro "Prioridades dos ajudantes" (REQ-106, D-168). */
export const aiPriorityKeys = [
  'aiPriorityTolerancePercent',
] as const satisfies readonly NumericKey[]

type Grouped =
  | (typeof valueGroups)[number]['keys'][number]
  | (typeof aiSimulationKeys)[number]
  | (typeof aiPriorityKeys)[number]
/** Falha a compilação se uma chave nova ficar sem grupo. */
export const everyKeyHasGroup: NumericKey extends Grouped ? true : never = true

/**
 * Ajuda de cada valor (REQ-162): o que é e onde pesa no jogo. Texto do
 * frontend (README II.4), redigido a partir do README (seção no comentário de
 * cada bloco); não calcula nada nem repete a regra por extenso.
 * Chave nova sem texto não compila.
 */
export const fieldHelp: Record<NumericKey, string> = {
  // README 1.3, 9.1, 11.1
  minPlayers:
    'Menor número de jogadores aceito para começar uma partida. Vale na criação do grupo.',
  maxPlayers:
    'Maior número de jogadores de uma partida. Limita também quantos ajudantes de IA cabem no grupo.',
  actionPointsPerTurn:
    'Pontos de ação que cada jogador recebe por vez. Define quantas ações de zona cabem numa vez.',
  initialPeak:
    'Pico com que o personagem começa. A vida máxima e os modificadores crescem com ele.',
  initialVigor:
    'Vigor com que o personagem começa. É a energia gasta em habilidades, na fuga e na Técnica de classe.',
  baseHealth:
    'Vida base do personagem, antes do efeito do Pico. A vida máxima parte dela.',
  initialGold:
    'Ouro na bolsa no início da partida. Pesa nas primeiras compras no mercado.',
  initialHandSize:
    'Cartas na mão ao começar a partida, compradas do deck de atributos.',
  // README 4.1, 7.1
  defaultAttack:
    'Valor de Ataque de um personagem sem modificadores. Entra no cálculo do dano em combate.',
  defaultDefense:
    'Valor de Defesa sem modificadores. Quanto resiste ao ataque inimigo; inimigos Agressivos miram a menor.',
  defaultAccuracy:
    'Valor de Precisão sem modificadores. Entra na chance de acertar um ataque.',
  defaultEvasion:
    'Valor de Esquiva sem modificadores. Entra na chance de escapar de um ataque.',
  defaultCelerity:
    'Valor de Celeridade sem modificadores. Pesa na ordem de ação dentro do combate.',
  defaultPiercing:
    'Valor de Perfuração sem modificadores. Pontos da Defesa do alvo ignorados no cálculo do dano.',
  defaultReflection:
    'Valor de Reflexão sem modificadores. Pontos do dano recebido devolvidos ao atacante.',
  // README 4.4, 8.2
  minDeckSize:
    'Menor número de cartas para uma build ser válida. Bloqueia o deck abaixo disso.',
  lockOneEssential:
    'Mínimo de cartas do atributo essencial na build para habilitar uma classe de 1 atributo essencial.',
  lockTwoEssentials:
    'Mínimo de cartas de cada atributo essencial na build para habilitar uma classe de 2 atributos essenciais.',
  maxCopiesPerCard:
    'Cópias máximas da mesma carta sinérgica ou aprimorada numa build.',
  lockSpecializationAdditional:
    'Mínimo de cartas de cada atributo adicional para habilitar a especialização.',
  lockSpecializationReinforcement:
    'Cartas a mais de cada atributo de reforço, somadas à trava da classe, para habilitar a especialização.',
  // README 8.9
  techniqueDiscardCount:
    'Cartas da mão que o jogador descarta para usar a Técnica de classe.',
  techniqueVigorPercent:
    'Vigor que a Técnica de classe custa, em parte do Pico.',
  techniqueUsesPerTurn:
    'Quantas vezes o jogador pode usar a Técnica de classe em cada vez dele, somando todas as classes. Com 0, ninguém usa.',
  // README 19.1, 7.3, 16.1, 17.4, 19.2, 15
  maxCombatCycles:
    'Limite de ciclos de um combate. Ao chegar nele, o combate termina sem esperar a vitória.',
  combatEscapeThreshold:
    'O D20 da fuga de combate precisa passar deste valor. Quanto maior, mais difícil fugir.',
  combatEscapePeakLoss:
    'Pico perdido ao fugir de um combate com sucesso. Pesa na progressão de quem foge.',
  exhaustionPenaltyPercent:
    'Redução em todos os modificadores de quem está Exausto (Vigor 0).',
  projectileAccuracyBonusPercent:
    'Bônus de Precisão das habilidades de forma Projétil.',
  areaDamagePercent:
    'Parte do dano que habilidades de área aplicam a cada alvo. Pesa em combates com vários inimigos ou jogadores.',
  shieldProjectileDamagePercent:
    'Parte do dano de projétil que passa contra um escudo. Pesa em quem se defende com escudo.',
  channelInterruptDamagePercent:
    'Dano num único golpe, em parte da vida ao começar a canalização, que interrompe uma habilidade Canalizada.',
  elementAdvantageBonusPercent:
    'Bônus de dano quando o elemento do atacante tem vantagem sobre o do alvo.',
  elementDisadvantagePenaltyPercent:
    'Redução de dano quando o elemento do atacante tem desvantagem sobre o do alvo.',
  // README 19.3 (Reforço)
  boostMainPercent:
    'Bônus no Ataque por carta principal descartada no Reforço, até a 5ª carta. Principal é a de um atributo essencial da classe.',
  boostSecondaryPercent:
    'Bônus no Ataque por carta secundária descartada no Reforço, até a 5ª carta. Secundária é a de um atributo adicional de uma especialização da classe.',
  boostExtraMainPercent:
    'Bônus por carta principal da 6ª em diante. Menor que o das primeiras, segura o ganho das mãos grandes.',
  boostExtraSecondaryPercent:
    'Bônus por carta secundária da 6ª em diante. Menor que o das primeiras, segura o ganho das mãos grandes.',
  boostQuantityPercent:
    'Bônus por carta além da 1ª no mesmo Reforço, até a 5ª.',
  boostPairPercent: 'Bônus por um grupo de 2 cartas do mesmo atributo.',
  boostTriplePercent: 'Bônus por um grupo de 3 cartas do mesmo atributo.',
  boostQuadPercent: 'Bônus por um grupo de 4 cartas do mesmo atributo.',
  boostQuintPercent:
    'Bônus por um grupo de 5 ou mais cartas do mesmo atributo.',
  boostMixedPairPercent:
    'Bônus por exatamente 1 carta de cada atributo essencial da mesma classe.',
  boostMaxPercent:
    'Limite do bônus total de um Reforço. Pesa no dano máximo de um único ataque.',
  // README 12.5, 15, 20.1, 20.2
  recoverHealthPercent:
    'Vida restaurada pela ação Recuperar, em parte da vida máxima. Pesa no ritmo de cura fora de combate.',
  recoverVigorPercent:
    'Vigor restaurado pela ação Recuperar, em parte do Pico. Pesa na reposição de energia entre combates.',
  recoverHandSize:
    'A opção de comprar do Recuperar repõe a mão até este número de cartas.',
  escapeVigorPercent:
    'Custo em Vigor do teste de fuga, em parte do Pico. Quem não tem Vigor não consegue tentar.',
  knockoutHealthPercent:
    'Vida com que o personagem volta do nocaute, em parte da vida máxima.',
  knockoutPeakLossPercent:
    'Parte do Pico perdida ao ser nocauteado. Pesa na punição por perder um combate.',
  knockoutVigorCapPercent:
    'Teto do Vigor ao voltar do nocaute, em parte do novo Pico.',
  soloKnockoutGoldLossPercent:
    'Parte do ouro da bolsa perdida ao ser nocauteado jogando sozinho.',
  soloKnockoutWaitRounds:
    'Rodadas que passam no lugar da vez perdida após um nocaute no jogo solo.',
  // README 21.1, 21.2, 8.3, 8.4, Apêndice A (Pico por fonte)
  questBoardSize:
    'Cartas de missão viradas no quadro. Define quantas missões ficam à escolha.',
  maxOpenQuests:
    'Missões em aberto por jogador, de todos os tipos. Bloqueia pegar outra acima do limite.',
  trialMinPeak: 'Pico mínimo para iniciar a provação de uma especialização.',
  trialRandomEventTarget:
    'Eventos aleatórios a resolver com sucesso para cumprir a provação.',
  trialCombatTarget: 'Combates a vencer de pé para cumprir a provação.',
  mentorBaseGoldCost:
    'Custo em ouro do primeiro mentor. Cada nova classe dobra o valor.',
  mentorRandomEventTarget:
    'Eventos aleatórios a resolver com sucesso para cumprir a missão do mentor.',
  mentorCombatTarget:
    'Combates a vencer de pé para cumprir a missão do mentor.',
  zoneQuestPeakGain: 'Pico ganho ao cumprir uma missão de zona.',
  genericQuestPeakGain:
    'Pico ganho ao cumprir uma missão genérica (provação ou mentor).',
  bossPeakGain: 'Pico ganho ao derrotar um Chefe, inclusive o chefe final.',
  dimensionCompletionPeakGain:
    'Pico ganho por todos os jogadores ao concluir a dimensão.',
  // README 5.3, 6.2, 6.3, 6.4, 24.5
  tcgFolderCapacity:
    'Cartas que cabem na pasta de TCG. Pesa em quanto o jogador pode guardar para trocar de build.',
  inventoryCapacity:
    'Espaços do inventário, iguais para todas as classes. Pesa no que se carrega e na falta de espaço em recompensas.',
  purseCapacity: 'Ouro máximo na bolsa. O que passa disso não é carregado.',
  vaultCapacity: 'Espaços de cartas no cofre.',
  vaultDeckSlots: 'Slots de decks do cofre. A build em uso ocupa um deles.',
  vaultGoldCapacity: 'Ouro máximo guardado no cofre.',
  vaultExpansionSlots: 'Espaços que cada expansão do cofre acrescenta.',
  vaultExpansionBasePrice:
    'Preço base da expansão do cofre, antes de aumentar a cada compra.',
  deckSlotExpansionSlots: 'Slots de deck que cada expansão acrescenta.',
  deckSlotExpansionBasePrice:
    'Preço base de um slot de deck extra, antes de aumentar a cada compra.',
  tcgFolderExpansionSlots:
    'Cartas que cada expansão da pasta de TCG acrescenta.',
  tcgFolderExpansionBasePrice:
    'Preço base da expansão da pasta de TCG, antes de aumentar a cada compra.',
  purseExpansionPricePercent:
    'Preço da expansão da bolsa, em parte da capacidade atual dela.',
  vaultGoldExpansionPricePercent:
    'Preço da expansão do ouro do cofre, em parte da capacidade atual dele.',
  // README 24.4, 24.2, 24.3, 24.1
  singlesShowcaseSlots:
    'Cartas expostas ao mesmo tempo na vitrine de singles do mercado.',
  singlesDecayMax:
    'No fim da rodada, cada slot da vitrine rola um D20; com resultado até este valor, a carta sai.',
  singlesPoolSize: 'Cartas no pool de onde a vitrine de singles é reposta.',
  marketFactorMinPercent:
    'Menor fator de preço do mercado, em %. Não pode passar do máximo.',
  marketFactorMaxPercent:
    'Maior fator de preço do mercado, em %. Não pode ficar abaixo do mínimo.',
  singlesStockCommon: 'Cópias em estoque de cada single Comum.',
  singlesStockUncommon: 'Cópias em estoque de cada single Incomum.',
  singlesStockRare: 'Cópias em estoque de cada single Rara.',
  singlesStockEpic: 'Cópias em estoque de cada single Épica.',
  singlesStockLegendary: 'Cópias em estoque de cada single Lendária.',
  singlesPriceCommon: 'Preço base de um single Comum, antes do mercado.',
  singlesPriceUncommon: 'Preço base de um single Incomum, antes do mercado.',
  singlesPriceRare: 'Preço base de um single Raro, antes do mercado.',
  singlesPriceEpic: 'Preço base de um single Épico, antes do mercado.',
  singlesPriceLegendary: 'Preço base de um single Lendário, antes do mercado.',
  scarcityStepPercent:
    'Alta no preço de um single a cada cópia vendida (comprada ou decaída). Pesa em comprar várias da mesma carta.',
  treasureValueCommon: 'Ouro pago ao vender um tesouro Comum.',
  treasureValueUncommon: 'Ouro pago ao vender um tesouro Incomum.',
  treasureValueRare: 'Ouro pago ao vender um tesouro Raro.',
  treasureValueEpic: 'Ouro pago ao vender um tesouro Épico.',
  treasureValueLegendary: 'Ouro pago ao vender um tesouro Lendário.',
  boosterPrice: 'Preço de um booster no mercado.',
  boosterCardCount: 'Cartas em cada booster aberto.',
  boosterSalePrice: 'Ouro pago ao vender um booster fechado.',
  boosterChanceCommon:
    'Chance de uma carta do booster ser Comum, em milésimos. As cinco somam 1000.',
  boosterChanceUncommon:
    'Chance de uma carta do booster ser Incomum, em milésimos. As cinco somam 1000.',
  boosterChanceRare:
    'Chance de uma carta do booster ser Rara, em milésimos. As cinco somam 1000.',
  boosterChanceEpic:
    'Chance de uma carta do booster ser Épica, em milésimos. As cinco somam 1000.',
  boosterChanceLegendary:
    'Chance de uma carta do booster ser Lendária, em milésimos. As cinco somam 1000.',
  // README 25.1 a 25.5, 5.1, 24.2
  repairBaseGold: 'Ouro base do conserto de um equipamento.',
  repairGoldPerLevel:
    'Ouro somado ao conserto por nível de refino do equipamento.',
  repairMarkPercent:
    'Quanto o equipamento perde de valor a cada marca de reparo.',
  realignGold: 'Ouro por tentativa de realinhar o equipamento.',
  realignThreshold:
    'Resultado mínimo no D20 para realinhar. 0 é automático e 21 é impossível.',
  refineGoldPerLevel:
    'Ouro do refino por nível a alcançar. Pesa no custo de subir o equipamento.',
  refineThreshold1to3: 'Resultado mínimo no D20 para refinar do +1 ao +3.',
  refineThreshold4to6: 'Resultado mínimo no D20 para refinar do +4 ao +6.',
  refineThreshold7to9: 'Resultado mínimo no D20 para refinar do +7 ao +9.',
  refineThreshold10: 'Resultado mínimo no D20 para refinar ao +10.',
  refineBreakFromLevel:
    'Nível de refino a partir do qual uma falha pode quebrar o equipamento.',
  refineBonusPercent:
    'Bônus no modificador principal do equipamento por nível de refino.',
  enchantElementGold: 'Ouro do encantamento de elemento.',
  enchantEffectGold: 'Ouro do encantamento de efeito.',
  enchantElementThreshold: 'Resultado mínimo no D20 para encantar um elemento.',
  enchantEffectThreshold: 'Resultado mínimo no D20 para encantar um efeito.',
  saleRefinePercent:
    'Valorização do preço de venda por nível de refino do equipamento.',
  saleEnchantPercent:
    'Valorização do preço de venda por encantamento ativo do equipamento.',
  artificerRepairDiscountPercent:
    'Desconto no conserto feito na Oficina do Artífice.',
  artificerMaxRefineLevel:
    'Maior nível de refino que a Oficina do Artífice alcança.',
  artificerD20Bonus:
    'Bônus somado ao D20 dos testes feitos na Oficina do Artífice.',
  // README 26
  mountPriceCommon: 'Preço base de uma montaria Comum.',
  mountPriceUncommon: 'Preço base de uma montaria Incomum.',
  mountPriceRare: 'Preço base de uma montaria Rara.',
  mountPriceEpic: 'Preço base de uma montaria Épica.',
  mountPriceLegendary: 'Preço base de uma montaria Lendária.',
  mountInventorySlots:
    'Espaços de inventário que a montaria acrescenta ao jogador.',
  mountFolderCapacity:
    'Cartas que a pasta extra da montaria acrescenta ao jogador.',
  // README 3.5
  mapMaxAttempts:
    'Tentativas do gerador de mapa antes de desistir. Pesa só na criação de uma dimensão.',
  // README II.7, 28.1
  aiSimulationMaxRuns:
    'Máximo de execuções que uma simulação da IA aceita. Limita o tempo de cada simulação.',
  aiSimulationMaxRounds:
    'Rodadas simuladas em cada execução da IA. Define até onde a simulação acompanha a partida.',
  aiTargetMaxKnockoutsPer100Rounds:
    'Meta de nocautes por 100 rodadas. A simulação compara a IA com ela nas métricas.',
  aiTargetMaxRoundsToComplete:
    'Meta de rodadas até concluir a dimensão. A simulação compara a IA com ela nas métricas.',
  // README II.7, B.30 (a)
  aiPriorityTolerancePercent:
    'Diferença entre duas opções que o ajudante trata como empate numa prioridade, passando à seguinte. Vale para campanhas novas.',
}

/** Ajuda dos quadros da aba "Comportamento" (REQ-162). README 3.4, 19.6, II.7. */
export const behaviorHelp = {
  reserveDeck:
    'Cartas que o deck de reserva sorteia quando o deck de recompensas de uma zona acaba. Ele nunca esvazia; peso maior sai mais.',
  enemyAbilityPriorities:
    'Ordem em que cada Comportamento de inimigo escolhe a habilidade a usar. Vale para todos os inimigos daquele perfil.',
  enemyTargetPriorities:
    'Ordem dos critérios com que cada Comportamento de inimigo escolhe quem atacar. Uma carta com lista própria usa a dela; vale para campanhas novas.',
  aiPlayerPriorities:
    'Ordem de prioridades dos ajudantes de IA ao agir. A primeira vence as demais; vale para campanhas novas.',
  aggressive: 'Ordem de escolha de habilidade dos inimigos Agressivos.',
  defensive: 'Ordem de escolha de habilidade dos inimigos Defensivos.',
  support:
    'Ordem de escolha de habilidade dos inimigos de Suporte. Priorizam ajudar um aliado ferido.',
  hunter: 'Ordem de escolha de habilidade dos inimigos Caçadores.',
} as const

/** Ajuda dos campos de alvo (REQ-60, FEAT-46). README 19.6, B.30 (b). */
export const targetHelp = {
  aggressive:
    'Ordem de escolha do alvo dos inimigos Agressivos. Por padrão, miram a menor Defesa.',
  defensive:
    'Ordem de escolha do alvo dos inimigos Defensivos. Por padrão, miram quem os atacou por último e, sem ele, a menor Defesa.',
  support:
    'Ordem de escolha do alvo dos inimigos de Suporte quando atacam. Por padrão, miram a menor Defesa.',
  hunter:
    'Ordem de escolha do alvo dos inimigos Caçadores. Por padrão, miram a menor vida atual.',
} as const
