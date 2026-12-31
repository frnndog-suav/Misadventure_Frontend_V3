// Catálogo de termos do jogo (spec D-20, REQ-03). Ids do glossário do
// docs/CONTRATO.md §2; nome e texto em pt-BR, aprovados pelo autor.
// O texto descreve o termo; não calcula nem decide regra.
import type { Attribute, Modifier } from '../api/catalog'
import type { Element, EnemyBehavior } from '../api/vocabulary'
import { elementLabels } from './labels'

// `forms`: outras formas que também ganham destaque, com o mesmo tooltip (D-131).
export type TermEntry = {
  name: string
  description: string
  forms?: readonly string[]
}

// REQ-267: "resistência a Gélido", "Imunidade ao Fogo", "resistência à Água".
// Uma forma por rótulo de elemento do glossário, com "a", "ao" e "à".
function elementForms(words: readonly [string, string]): readonly string[] {
  return words.flatMap((word) =>
    ['a', 'ao', 'à'].flatMap((preposition) =>
      Object.values(elementLabels).map(
        (label) => `${word} ${preposition} ${label}`,
      ),
    ),
  )
}

// REQ-268: cada elemento pelo rótulo, com a descrição de README 16.2.
const elementDescriptions = {
  earth:
    'Rochas, minerais, areia, cristais e manifestações geológicas. Resistência, estabilidade e força.',
  water: 'Água, líquidos, correntes, pressão e manipulação de fluidos.',
  fire: 'Chamas, calor, combustão, explosões e energia térmica.',
  air: 'Ventos, pressão atmosférica, tempestades e manipulação de gases.',
  frost: 'Gelo, congelamento, baixas temperaturas e cristalização.',
  electric: 'Eletricidade, raios, magnetismo e descargas energéticas.',
  organic:
    'Vegetação, raízes, fungos, flores e manifestações biológicas da natureza.',
  toxic: 'Venenos, toxinas, ácidos, contaminação e substâncias nocivas.',
  arcane:
    'Energia mágica, feitiços, runas, encantamentos e forças sobrenaturais.',
  dark: 'Sombras, maldições, corrupção, trevas e energia negativa.',
  celestial:
    'Luz divina, bênçãos, energia sagrada, purificação e manifestações celestiais.',
  draconic: 'Poderes de dragões, sangue dracônico, sopros e energia ancestral.',
  cosmic:
    'Estrelas, gravidade, energia astral, dimensões, espaço e fenômenos cósmicos.',
  sonic: 'Vibrações, frequências, ondas sonoras e ressonância.',
  psychic: 'Telepatia, telecinese, ilusões e manipulação mental.',
  blood: 'Sangue, vitalidade, sacrifícios e manipulação biológica.',
  spiritual: 'Espíritos, almas, aparições e manifestações espectrais.',
} satisfies Record<Element, string>

const elementTerms = Object.fromEntries(
  (Object.keys(elementDescriptions) as Element[]).map((id) => [
    id,
    {
      name: elementLabels[id],
      description: `Elemento: ${elementDescriptions[id]}`,
    },
  ]),
) as Record<Element, TermEntry>

export const termCatalog = {
  ...elementTerms,
  priceMultiplier: {
    name: 'Preço',
    description:
      'Multiplicador sobre o preço base da raridade na compra de singles e na revenda baseada em raridade. ×1 mantém esse preço base.',
  },
  stockPrice: {
    name: 'Preço de estoque',
    description:
      'Preço base em ouro por lote no estoque. O mercado pode ajustar o valor cobrado na compra.',
  },
  stockQuantity: {
    name: 'Lote',
    description:
      'Quantidade de cópias por compra no estoque ou por lote na revenda.',
  },
  strength: {
    name: 'Força',
    description:
      'Potência física: levantar, empurrar, carregar, quebrar objetos e causar impacto.',
  },
  dexterity: {
    name: 'Destreza',
    description:
      'Agilidade, coordenação e precisão: esquiva, equilíbrio e armas que exigem técnica.',
  },
  endurance: {
    name: 'Resistência',
    description:
      'Capacidade física de suportar esforço, dano e desgaste: vitalidade, fôlego e tolerância à dor.',
  },
  intelligence: {
    name: 'Inteligência',
    description:
      'Raciocínio e aprendizado: conhecimento, memória, investigação e resolução de problemas.',
  },
  wisdom: {
    name: 'Sabedoria',
    description:
      'Percepção e intuição: discernimento, leitura do ambiente e reconhecimento de padrões.',
  },
  charisma: {
    name: 'Carisma',
    description:
      'Capacidade de influenciar pessoas: persuasão, liderança, negociação e intimidação.',
  },
  spirit: {
    name: 'Espírito',
    description:
      'Força interior e vontade: exercer ou resistir a influências sobrenaturais e poderes místicos.',
  },
  sanity: {
    name: 'Sanidade',
    description:
      'Estabilidade mental diante do horror, do desconhecido e do que desafia a realidade.',
  },
  luck: {
    name: 'Sorte',
    description:
      'Influência do acaso: encontrar oportunidades, evitar o pior e se beneficiar do imprevisível.',
  },
  // Modificadores (README 7.1), T-13.
  attack: {
    name: 'Ataque',
    description: 'O valor do ataque desferido no oponente.',
  },
  defense: {
    name: 'Defesa',
    description: 'Quanto se resiste ao ataque do oponente.',
  },
  accuracy: {
    name: 'Precisão',
    description: 'Se o ataque acerta o alvo.',
  },
  evasion: {
    name: 'Esquiva',
    description: 'Se o alvo escapa do ataque.',
  },
  celerity: {
    name: 'Celeridade',
    description:
      'A ordem de ação no combate: quanto maior, mais cedo a parte age.',
  },
  piercing: {
    name: 'Perfuração',
    description: 'Quantos pontos da defesa do oponente são ignorados.',
  },
  reflection: {
    name: 'Reflexão',
    description: 'Quantos pontos do dano recebido são devolvidos ao atacante.',
  },
  // Energia (README 7.2) e habilidade (README 17), T-217.
  vigor: {
    name: 'Vigor',
    description:
      'A energia atual: é gasta em habilidades, efeitos, recursos e na Técnica de classe, e nunca passa do Pico.',
  },
  power: {
    name: 'Poder',
    description: 'Valor somado ao Ataque quando a habilidade causa dano.',
  },
  abilityForm: {
    name: 'Forma',
    description:
      'Define como a habilidade é executada e como alcança os alvos.',
  },
  cooldown: {
    name: 'Recarga',
    description:
      'Espera até usar a habilidade de novo. Conta em turnos de combate de quem usou, em combate, e nas vezes dessa pessoa fora de combate.',
  },
  abilityTiming: {
    name: 'Momento de uso',
    description:
      'Indica se a habilidade pode ser usada em combate, fora de combate ou em ambos.',
  },
  // A vez (README 11.1), T-39.
  actionPoints: {
    name: 'Pontos de ação',
    description:
      'O que o jogador pode gastar na vez com ações de zona, como Movimentar. Renovam a cada vez.',
  },
  // Rodada (README 2.1) e limiar de fuga, T-245.
  round: {
    name: 'Rodada',
    description: 'Termina quando todos os jogadores jogaram sua vez uma vez.',
    forms: ['Rodadas', 'rodada', 'rodadas'],
  },
  // Vez do jogador (README 2.1, 13.4), T-255. Sem o nome solto "Vez", para não
  // marcar "duas vezes" ou "na vez dele" (D-140).
  turn: {
    name: 'Vezes suas',
    description:
      'Conta as vezes de jogar de quem recebeu o efeito: ele dura esse número de vezes dessa pessoa.',
    forms: ['Vez sua', 'vez sua', 'vezes suas'],
  },
  // Deck de recompensas (README 3.4; CONTRATO §2.2 rewardDeck), T-257.
  rewardDeck: {
    name: 'Deck de recompensas',
    description:
      'Deck da zona com as cartas de recompensa. Cada tipo de zona tem o seu, e os efeitos compram dele.',
    // REQ-262: "recompensa(s) da zona" usa o mesmo termo.
    forms: ['deck de recompensas', 'recompensas da zona', 'recompensa da zona'],
  },
  // Deck de atributos (README 2; CONTRATO §2 attributeDeck), T-260.
  attributeDeck: {
    name: 'Deck de atributos',
    description:
      'Deck de cada jogador com as cartas de atributo. Você compra dele para a mão, e as cartas da mão pagam requisitos e custos e reforçam ataques.',
    forms: ['deck de atributos'],
  },
  escapeThreshold: {
    name: 'Limiar de fuga',
    description:
      'Valor que o total da rolagem de fuga precisa superar para escapar do evento.',
  },
  // Inimigo (README 18.1, 18.3, 16) e habilidade (README 17), T-254. Textos
  // aprovados pelo autor em 2026-12-16.
  creature: {
    name: 'Criatura',
    description:
      'O que o inimigo é. Pode ser qualquer ser ou mistura de seres, e alguns efeitos e habilidades agem só contra uma criatura específica.',
  },
  enemyCategory: {
    name: 'Categoria',
    description:
      'O porte do inimigo: Comum, Elite ou Chefe. Define onde ele aparece e o que acontece depois que é derrotado.',
  },
  element: {
    name: 'Elemento',
    description:
      'A natureza de um inimigo ou de uma habilidade. A relação entre o elemento do ataque e o do alvo deixa o dano mais ou menos efetivo.',
  },
  usesPerTurn: {
    name: 'Usos por turno',
    description:
      'Quantas vezes a habilidade pode ser usada num mesmo turno de combate.',
  },
  abilityTarget: {
    name: 'Alvo',
    description:
      'Quem recebe o efeito da habilidade: você, um aliado, um oponente ou todos os oponentes.',
  },
  behavior: {
    name: 'Comportamento',
    description:
      'O perfil do inimigo no combate: define quem ele ataca e quando usa as habilidades.',
  },
  // Termos da carta de equipamento (README 5.1, 8, 25.2, 25.3);
  // textos aprovados pelo autor em 2026-12-17.
  playerClass: {
    name: 'Classes',
    description:
      'As classes que podem usar o equipamento. Sem essa linha, qualquer classe pode.',
    forms: ['Classe'],
  },
  refinement: {
    name: 'Refino',
    description:
      'Nível máximo a que o equipamento pode ser refinado no ferreiro. Cada nível aumenta o modificador principal (o primeiro listado).',
  },
  enchantment: {
    name: 'Encantamento',
    description:
      'Espaço para encantar o equipamento no ferreiro com um elemento ou um efeito. Alguns só ficam disponíveis a partir de um nível de refino.',
    forms: ['Encantamentos'],
  },
  // Título da caixa [Habilidades] do equipamento (REQ-272); texto aprovado
  // pelo autor em 2026-12-18.
  ability: {
    name: 'Habilidade',
    description:
      'Ação especial que um equipamento ou montaria concede. A carta indica quando pode ser usada (em combate, fora dele ou nos dois), o custo, a recarga e os usos por turno.',
    forms: ['Habilidades'],
  },
  // Resistência e imunidade do jogador a elemento (README 19.2, Apêndice E17),
  // T-269. Textos aprovados pelo autor em 2026-12-17.
  elementResistance: {
    name: 'Resistência a elemento',
    description: 'O dano desse elemento recebido é reduzido pela metade.',
    forms: elementForms(['resistência', 'Resistência']),
  },
  elementImmunity: {
    name: 'Imunidade a elemento',
    description: 'Nenhum dano desse elemento é recebido.',
    forms: elementForms(['imunidade', 'Imunidade']),
  },
  // Correções da carta de equipamento (REQ-268, T-270); textos aprovados pelo
  // autor em 2026-12-17. Turno e ciclo só existem dentro do combate (README 2.1).
  combatTurn: {
    name: 'Turno de combate',
    description:
      'A vez de uma parte do combate (um jogador ou um inimigo) agir.',
    forms: [
      'turno',
      'turnos',
      'Turno',
      'Turnos',
      'turno de combate',
      'turnos de combate',
      'Turnos de combate',
    ],
  },
  combatCycle: {
    name: 'Ciclo de combate',
    description:
      'Termina quando todas as partes do combate jogaram seu turno uma vez.',
    forms: [
      'ciclo',
      'ciclos',
      'Ciclo',
      'Ciclos',
      'ciclo de combate',
      'ciclos de combate',
      'Ciclos de combate',
    ],
  },
  elementVulnerability: {
    name: 'Vulnerabilidade a elemento',
    description:
      'Todo dano desse elemento recebido conta como vantagem elemental.',
    forms: elementForms(['vulnerabilidade', 'Vulnerabilidade']),
  },
  areaHalfDamage: {
    name: 'Metade do dano',
    description:
      'Habilidade de Área: atinge todos os oponentes sem rolar acerto, e cada alvo recebe metade do dano normal.',
    forms: ['metade do dano'],
  },
  amplify: {
    name: 'Amplificar',
    description:
      'Custo opcional de algumas habilidades: ao usá-las, você paga o custo de uma unidade uma ou mais vezes, até o máximo indicado, e cada unidade paga reforça a habilidade. Pagar zero unidades usa a habilidade normalmente.',
    forms: ['amplificar'],
  },
  // Desvantagem elemental (README 16.1), D-151. Sem o percentual: o valor é
  // regra e pode mudar na configuração do backend.
  elementalDisadvantage: {
    name: 'Desvantagem elemental',
    description:
      'O elemento do ataque é fraco contra o elemento do alvo, e o dano fica menos efetivo.',
    forms: ['desvantagem elemental'],
  },
  scavengeTool: {
    name: 'Coletada com',
    description:
      'Tenha a ferramenta indicada no inventário para poder encontrar esta carta ao vasculhar.',
    forms: ['coletada com'],
  },
  // T-395. Só na etapa Build; não são destacados em outros textos (splitTerms).
  classAffinity: {
    name: 'Afinidade',
    description:
      'O quanto um atributo combina com a classe. Essencial: é a base da classe e faz parte da trava dela. Alta: combina muito bem. Média: ajuda em algumas jogadas. Baixa: combina pouco, mas você ainda pode usar as cartas dele.',
  },
  classLock: {
    name: 'Trava',
    description:
      'Quantidade mínima de cartas de certos atributos que o deck precisa ter para ativar a classe. Você pode jogar sem cumprir a trava, mas fica sem os benefícios da classe: efeitos, modificadores base, Técnica de classe e habilidades restritas a ela. As outras cartas do deck são livres.',
  },
} as const satisfies Record<
  | Attribute
  | Modifier
  | 'actionPoints'
  | 'vigor'
  | 'power'
  | 'abilityForm'
  | 'cooldown'
  | 'abilityTiming'
  | 'priceMultiplier'
  | 'stockPrice'
  | 'stockQuantity'
  | 'round'
  | 'turn'
  | 'rewardDeck'
  | 'attributeDeck'
  | 'escapeThreshold'
  | 'creature'
  | 'enemyCategory'
  | 'element'
  | 'usesPerTurn'
  | 'abilityTarget'
  | 'behavior'
  | 'playerClass'
  | 'refinement'
  | 'enchantment'
  | 'ability'
  | 'elementResistance'
  | 'elementImmunity'
  | 'combatTurn'
  | 'combatCycle'
  | 'elementVulnerability'
  | 'areaHalfDamage'
  | 'amplify'
  | 'classAffinity'
  | 'classLock'
  | 'elementalDisadvantage'
  | 'scavengeTool'
  | Element,
  TermEntry
>

export type TermId = keyof typeof termCatalog

// Perfis de comportamento do inimigo (REQ-280, D-155; README 19.6), só no
// valor do campo "Comportamento"; textos aprovados pelo autor em 2026-12-21. Fora do `termCatalog` para o destaque
// automático não marcar "Caçador" (especialização, README 8.8) nem "Suporte" (palavra comum).
export const behaviorDescriptions = {
  aggressive:
    'Ataca o jogador com menor Defesa e usa a habilidade de maior Poder disponível.',
  defensive:
    'Ataca quem o atacou por último (se ninguém atacou, o jogador com menor Defesa) e prioriza buffs em si e habilidades Contínuas.',
  support:
    'Ataca o jogador com menor Defesa e prioriza curar ou fortalecer um inimigo aliado ferido; sem isso, age como o Agressivo.',
  hunter:
    'Ataca o jogador com menor vida atual e usa a habilidade de maior Poder disponível.',
} satisfies Record<EnemyBehavior, string>

// Descrição das ações da partida (REQ-150, D-77 item 8), por tipo de ação do
// contrato e opção do Recuperar. Textos aprovados pelo autor em 2026-12-01;
// sem números, porque custos e valores são do backend. `move` é proposta do
// agente, sujeita à revisão do autor (D-172).
export const actionCatalog = {
  move: 'Leva o personagem até outra zona do mapa.',
  startEvent:
    'Revela um evento na zona; resolvê-lo dá recompensas, falhar traz penalidades.',
  recover:
    'Recupera vida e Vigor e deixa escolher entre comprar cartas, devolver a mão ou o descarte ao deck, ou não mexer nas cartas.',
  drawToHand: 'Compra cartas até completar a mão.',
  shuffleHand: 'Reembaralha a mão no deck de atributos.',
  shuffleDiscard: 'Reembaralha a pilha de descarte no deck de atributos.',
  recoverOnly: 'Recupera vida e Vigor sem mexer nas cartas.',
  adjustDeck: 'Troca, coloca ou tira cartas da build usando a pasta de TCG.',
  scavenge: 'Procura recursos na zona com uma ferramenta.',
  useVault: 'Guarda ou retira itens e ouro do cofre.',
  visitBlacksmith: 'Refina, encanta, cria e conserta equipamentos.',
  artificerWorkshop: 'Conserta, refina e cria equipamentos fora do ferreiro.',
  visitMarket:
    'Compra e vende itens, cartas e boosters e usa os serviços do mercado.',
  saveRespawnPoint: 'Define esta zona como o ponto de respawn.',
  completeDimension:
    'Conclui a dimensão ou inicia o combate contra o chefe final.',
  negotiate: 'Troca itens com jogadores na mesma zona.',
  inspectDeck:
    'Mostra as próximas cartas do deck de atributos e deixa mudar a ordem.',
  rollTwice:
    'Rola dois dados e deixa escolher um para a próxima fuga ou teste do ferreiro.',
  transmute: 'Troca dois materiais da mesma raridade por outro à escolha.',
  endTurn: 'Passa a vez para o próximo jogador.',
} as const
