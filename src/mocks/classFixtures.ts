import type { Attribute, ClassDefinition } from '../api/catalog'

/**
 * Fixtures das classes do CONTRATO §3 FEAT-06 (v0.25). As duas classes
 * são cópias exatas do conteúdo de teste do backend (coleção `fixture`).
 * Nenhuma regra (Princípio 3).
 */

/** FEAT-53 (CONTRATO v1.173): texto pronto, com os valores padrão da configuração. */
const technique = (
  attribute: Attribute,
  name: string,
): ClassDefinition['techniques'][number] => ({
  attribute,
  name: `Técnica de ${name}`,
  text: `Descarte 2 cartas da mão e pague 10% do Pico em Vigor: busque 1 carta básica de ${name} no deck e embaralhe-o.`,
  discardCount: 2,
  vigorPercent: 10,
  usesPerTurn: 1,
})

export const rogueClassFixture: ClassDefinition = {
  playerClass: 'rogue',
  lockMinimums: { dexterity: 18 },
  specializations: [],
  collectionId: 'fixture',
  name: 'Ladino',
  essentialAttributes: ['dexterity'],
  baseModifiers: {
    attack: 5,
    defense: 2,
    accuracy: 46,
    evasion: 22,
    celerity: 12,
    piercing: 0,
    reflection: 0,
  },
  starterDeck: [
    { cardId: 'fixture.dexterity-basic', copies: 40 },
    { cardId: 'fixture.strength-basic', copies: 20 },
  ],
  description:
    'Age nas sombras: golpes certeiros, esquiva e oportunidades que os outros deixam passar.',
  flavorText: 'Quem vê a sua faca já perdeu a bolsa.',
  attributeAffinity: {
    dexterity: 'essential',
    luck: 'high',
    intelligence: 'high',
    strength: 'medium',
    charisma: 'medium',
    wisdom: 'low',
    endurance: 'low',
    spirit: 'low',
    sanity: 'low',
  },
  artAssetId: null,
  imageUrl: null,
  strengths: [],
  weaknesses: [],
  techniques: [technique('dexterity', 'Destreza')],
}

/** FEAT-60 (CONTRATO v1.196): textos e números da seção. */
const passive = { duration: { kind: 'whileSourceActive' } } as const
const warriorSpecializations: ClassDefinition['specializations'] = [
  {
    id: 'knight',
    lockMinimums: { strength: 10, endurance: 14, wisdom: 6 },
    name: 'Cavaleiro',
    additionalAttributes: ['wisdom'],
    reinforcedAttributes: ['endurance'],
    effects: [
      {
        ...passive,
        cost: [],
        text: 'Em combate, você e seus aliados ganham +2 de Defesa.',
        trigger: null,
        activation: [
          {
            kind: 'combatAuraFlat',
            changes: [{ modifier: 'defense', amount: 2 }],
          },
        ],
        mark: 'buff',
      },
    ],
    description: 'Em combate, você e seus aliados ganham +2 de Defesa.',
    flavorText: 'Juramento antes da espada.',
  },
  {
    id: 'barbarian',
    lockMinimums: { strength: 14, endurance: 14, spirit: 6 },
    name: 'Bárbaro',
    additionalAttributes: ['spirit'],
    reinforcedAttributes: ['strength', 'endurance'],
    effects: [
      {
        ...passive,
        cost: [],
        text: 'Com metade da vida ou menos, ganhe +3 de Ataque.',
        trigger: { kind: 'whileHealthPercent', percent: 50, op: 'lte' },
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 3 }],
          },
        ],
        mark: 'buff',
      },
      {
        ...passive,
        cost: [],
        text: 'Com um quarto ou menos, o bônus passa a ser +5.',
        trigger: { kind: 'whileHealthPercent', percent: 25, op: 'lte' },
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        mark: 'buff',
      },
    ],
    description:
      'Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5.',
    flavorText: null,
  },
  {
    id: 'swordsman',
    lockMinimums: { strength: 14, endurance: 10, dexterity: 6 },
    name: 'Espadachim',
    additionalAttributes: ['dexterity'],
    reinforcedAttributes: ['strength'],
    effects: [
      {
        ...passive,
        cost: [],
        text: 'Com uma espada em uso, ganhe +10 de Precisão.',
        trigger: { kind: 'whileEquipped', slots: ['weapon'], tags: ['Espada'] },
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'accuracy', amount: 10 }],
          },
        ],
        mark: 'buff',
      },
      {
        text: 'No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
        trigger: { kind: 'onBasicAttack', tags: ['Espada'], firstOfTurn: true },
        cost: [],
        activation: [{ kind: 'drawCards', count: 1 }],
        duration: { kind: 'immediate' },
        mark: null,
        limit: { uses: 2, per: 'combat' },
      },
    ],
    description:
      'Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
    flavorText: null,
  },
  {
    id: 'gladiator',
    lockMinimums: { strength: 14, endurance: 14, charisma: 6 },
    name: 'Gladiador',
    additionalAttributes: ['charisma'],
    reinforcedAttributes: ['strength', 'endurance'],
    effects: [
      {
        text: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
        trigger: { kind: 'onCombatCycleEnd' },
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 1 }],
          },
        ],
        duration: { kind: 'untilNextCombatEnd' },
        mark: 'buff',
        limit: { uses: 4, per: 'combat' },
      },
    ],
    description: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
    flavorText: null,
  },
]

export const warriorClassFixture: ClassDefinition = {
  playerClass: 'warrior',
  lockMinimums: { strength: 10, endurance: 10 },
  specializations: warriorSpecializations,
  collectionId: 'fixture',
  name: 'Guerreiro',
  essentialAttributes: ['strength', 'endurance'],
  baseModifiers: {
    attack: 6,
    defense: 5,
    accuracy: 45,
    evasion: 15,
    celerity: 8,
    piercing: 0,
    reflection: 0,
  },
  starterDeck: [
    { cardId: 'fixture.endurance-basic', copies: 30 },
    { cardId: 'fixture.strength-basic', copies: 30 },
  ],
  description:
    'Linha de frente: aguenta o dano, abre caminho e protege o grupo.',
  flavorText: 'Onde o escudo pisa, a linha não recua.',
  attributeAffinity: {
    strength: 'essential',
    endurance: 'essential',
    dexterity: 'high',
    spirit: 'medium',
    wisdom: 'medium',
    luck: 'low',
    charisma: 'low',
    intelligence: 'low',
    sanity: 'low',
  },
  artAssetId: null,
  imageUrl: null,
  // Aditivo FEAT-39: cenário do CONTRATO.
  strengths: ['Aguenta a linha de frente.', 'Dano alto corpo a corpo.'],
  weaknesses: ['Pouca defesa contra magia.'],
  techniques: [
    technique('strength', 'Força'),
    technique('endurance', 'Resistência'),
  ],
}

/** GET /catalog/classes — ordem por `playerClass`. */
export const classesFixture: ClassDefinition[] = [
  rogueClassFixture,
  warriorClassFixture,
]

/** FEAT-60, lote 2. Catálogo separado para manter os cenários de duas classes. */
export const batchTwoClassesFixture: ClassDefinition[] = [
  {
    ...warriorClassFixture,
    playerClass: 'cleric',
    name: 'Clérigo',
    description:
      'Tem boa Defesa e devolve parte do dano, mas ataca fraco e é um pouco lento.',
    flavorText: null,
    essentialAttributes: ['wisdom', 'spirit'],
    baseModifiers: {
      attack: 4,
      defense: 4,
      accuracy: 50,
      evasion: 18,
      celerity: 9,
      piercing: 0,
      reflection: 1,
    },
    attributeAffinity: { wisdom: 'essential', spirit: 'essential' },
    lockMinimums: { wisdom: 10, spirit: 10 },
    techniques: [
      technique('wisdom', 'Sabedoria'),
      technique('spirit', 'Espírito'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      {
        id: 'priest',
        name: 'Sacerdote',
        additionalAttributes: ['charisma'],
        reinforcedAttributes: ['wisdom', 'spirit'],
        lockMinimums: { wisdom: 14, spirit: 14, charisma: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'exorcist',
        name: 'Exorcista',
        additionalAttributes: ['sanity'],
        reinforcedAttributes: ['spirit'],
        lockMinimums: { wisdom: 10, spirit: 14, sanity: 6 },
        description:
          'Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque.',
        flavorText: null,
        effects: [
          {
            text: 'Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque.',
            trigger: {
              kind: 'whileTargetEnemyType',
              enemyTypes: ['spirit', 'demon', 'undead'],
            },
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'attack', amount: 4 }],
              },
            ],
            cost: [],
            ...passive,
            mark: 'buff',
          },
        ],
      },
      {
        id: 'inquisitor',
        name: 'Inquisidor',
        additionalAttributes: ['intelligence'],
        reinforcedAttributes: ['wisdom', 'spirit'],
        lockMinimums: { wisdom: 14, spirit: 14, intelligence: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'oracle',
        name: 'Oráculo',
        additionalAttributes: ['sanity'],
        reinforcedAttributes: ['wisdom', 'spirit'],
        lockMinimums: { wisdom: 14, spirit: 14, sanity: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
    ],
  },
  {
    ...warriorClassFixture,
    playerClass: 'mage',
    name: 'Mago',
    description:
      'Tem a maior Perfuração e boa Precisão, mas o Ataque e a Defesa são baixos.',
    flavorText: null,
    essentialAttributes: ['intelligence', 'spirit'],
    baseModifiers: {
      attack: 4,
      defense: 2,
      accuracy: 55,
      evasion: 20,
      celerity: 10,
      piercing: 2,
      reflection: 0,
    },
    attributeAffinity: { intelligence: 'essential', spirit: 'essential' },
    lockMinimums: { intelligence: 10, spirit: 10 },
    techniques: [
      technique('intelligence', 'Inteligência'),
      technique('spirit', 'Espírito'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      {
        id: 'necromancer',
        name: 'Necromante',
        additionalAttributes: ['sanity'],
        reinforcedAttributes: ['intelligence', 'spirit'],
        lockMinimums: { intelligence: 14, spirit: 14, sanity: 6 },
        description:
          'Ao derrotar inimigos, restaure 5 de Vigor. Contra Mortos-vivos, ganhe +3 de Ataque.',
        flavorText: null,
        effects: [
          {
            text: 'Ao derrotar inimigos, restaure 5 de Vigor.',
            trigger: { kind: 'onEnemyDefeated', count: 1, distinct: false },
            activation: [{ kind: 'restoreVigor', amount: 5 }],
            cost: [],
            duration: { kind: 'immediate' },
            mark: null,
          },
          {
            text: 'Contra Mortos-vivos, ganhe +3 de Ataque.',
            trigger: { kind: 'whileTargetEnemyType', enemyTypes: ['undead'] },
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'attack', amount: 3 }],
              },
            ],
            cost: [],
            ...passive,
            mark: 'buff',
          },
        ],
      },
      {
        id: 'illusionist',
        name: 'Ilusionista',
        additionalAttributes: ['charisma'],
        reinforcedAttributes: ['intelligence'],
        lockMinimums: { intelligence: 14, spirit: 10, charisma: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'summoner',
        name: 'Invocador',
        additionalAttributes: ['charisma'],
        reinforcedAttributes: ['intelligence', 'spirit'],
        lockMinimums: { intelligence: 14, spirit: 14, charisma: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'elementalist',
        name: 'Elementalista',
        additionalAttributes: ['wisdom'],
        reinforcedAttributes: ['intelligence', 'spirit'],
        lockMinimums: { intelligence: 14, spirit: 14, wisdom: 6 },
        description: 'Sua vantagem elemental dá +50% de dano em vez de +25%.',
        flavorText: null,
        effects: [
          {
            text: 'Sua vantagem elemental dá +50% de dano em vez de +25%.',
            trigger: null,
            activation: [{ kind: 'elementalAdvantageOverride', percent: 50 }],
            cost: [],
            ...passive,
            mark: 'buff',
          },
        ],
      },
    ],
  },
  {
    ...warriorClassFixture,
    playerClass: 'monk',
    name: 'Monge',
    description:
      'É quem mais desvia e está entre os mais rápidos, mas tem Ataque e Defesa baixos.',
    flavorText: null,
    essentialAttributes: ['dexterity', 'spirit'],
    baseModifiers: {
      attack: 4,
      defense: 2,
      accuracy: 46,
      evasion: 26,
      celerity: 12,
      piercing: 0,
      reflection: 0,
    },
    attributeAffinity: { dexterity: 'essential', spirit: 'essential' },
    lockMinimums: { dexterity: 10, spirit: 10 },
    techniques: [
      technique('dexterity', 'Destreza'),
      technique('spirit', 'Espírito'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      {
        id: 'martial-master',
        name: 'Mestre Marcial',
        additionalAttributes: ['strength'],
        reinforcedAttributes: ['dexterity', 'spirit'],
        lockMinimums: { dexterity: 14, spirit: 14, strength: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'ascetic',
        name: 'Asceta',
        additionalAttributes: ['endurance'],
        reinforcedAttributes: ['spirit'],
        lockMinimums: { dexterity: 10, spirit: 14, endurance: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'shadow-master',
        name: 'Mestre das Sombras',
        additionalAttributes: ['luck'],
        reinforcedAttributes: ['dexterity'],
        lockMinimums: { dexterity: 14, spirit: 10, luck: 6 },
        description: 'Ganhe +8 de Esquiva. O valor para fugir diminui em 3.',
        flavorText: null,
        effects: [
          {
            text: 'Ganhe +8 de Esquiva.',
            trigger: null,
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'evasion', amount: 8 }],
              },
            ],
            cost: [],
            ...passive,
            mark: 'buff',
          },
          {
            text: 'O valor para fugir diminui em 3.',
            trigger: null,
            activation: [{ kind: 'fleeTargetModifier', amount: -3 }],
            cost: [],
            ...passive,
            mark: 'buff',
          },
        ],
      },
      {
        id: 'elemental-fist',
        name: 'Punho Elemental',
        additionalAttributes: ['wisdom'],
        reinforcedAttributes: ['spirit', 'dexterity'],
        lockMinimums: { dexterity: 14, spirit: 14, wisdom: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
    ],
  },
  {
    ...warriorClassFixture,
    playerClass: 'sorcerer',
    name: 'Feiticeiro',
    description: 'Tem um dos maiores Ataques, mas é frágil.',
    flavorText: null,
    essentialAttributes: ['spirit', 'charisma'],
    baseModifiers: {
      attack: 6,
      defense: 2,
      accuracy: 48,
      evasion: 18,
      celerity: 10,
      piercing: 1,
      reflection: 0,
    },
    attributeAffinity: { spirit: 'essential', charisma: 'essential' },
    lockMinimums: { spirit: 10, charisma: 10 },
    techniques: [
      technique('spirit', 'Espírito'),
      technique('charisma', 'Carisma'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      {
        id: 'draconic',
        name: 'Dracônico',
        additionalAttributes: ['endurance'],
        reinforcedAttributes: ['spirit'],
        lockMinimums: { spirit: 14, charisma: 10, endurance: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'elemental',
        name: 'Elemental',
        additionalAttributes: ['wisdom'],
        reinforcedAttributes: ['spirit'],
        lockMinimums: { spirit: 14, charisma: 10, wisdom: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
      {
        id: 'celestial',
        name: 'Celestial',
        additionalAttributes: ['wisdom'],
        reinforcedAttributes: ['spirit', 'charisma'],
        lockMinimums: { spirit: 14, charisma: 14, wisdom: 6 },
        description:
          'Ao causar dano com uma habilidade Celestial, cure 3 de vida.',
        flavorText: null,
        effects: [
          {
            text: 'Ao causar dano com uma habilidade Celestial, cure 3 de vida.',
            trigger: { kind: 'onElementAbilityDamage', element: 'celestial' },
            activation: [{ kind: 'heal', amount: 3 }],
            cost: [],
            duration: { kind: 'immediate' },
            mark: null,
          },
        ],
      },
      {
        id: 'fiendish',
        name: 'Trevoso',
        additionalAttributes: ['sanity'],
        reinforcedAttributes: ['spirit'],
        lockMinimums: { spirit: 14, charisma: 10, sanity: 6 },
        description: null,
        flavorText: null,
        effects: [],
      },
    ],
  },
]

type Specialization = ClassDefinition['specializations'][number]
type SpecializationEffect = Specialization['effects'][number]

/** Efeito passivo do lote 3. */
const whileActive = (
  text: string,
  trigger: SpecializationEffect['trigger'],
  activation: SpecializationEffect['activation'][number],
  mark: SpecializationEffect['mark'] = 'buff',
): SpecializationEffect => ({
  ...passive,
  text,
  trigger,
  activation: [activation],
  cost: [],
  mark,
})
const flat = (
  modifier: 'attack' | 'defense' | 'evasion',
  amount: number,
): SpecializationEffect['activation'][number] => ({
  kind: 'modifierFlat',
  changes: [{ modifier, amount }],
})
const specialization = (
  id: string,
  name: string,
  additionalAttributes: Attribute[],
  reinforcedAttributes: Attribute[],
  lockMinimums: Specialization['lockMinimums'],
  effects: SpecializationEffect[] = [],
): Specialization => ({
  id,
  name,
  additionalAttributes,
  reinforcedAttributes,
  lockMinimums,
  description: effects.length
    ? effects.map(({ text }) => text).join(' ')
    : null,
  flavorText: null,
  effects,
})
const withEffects = (
  definition: ClassDefinition,
  effects: Readonly<Record<string, SpecializationEffect[]>>,
): ClassDefinition => ({
  ...definition,
  specializations: definition.specializations.map((entry) => {
    const own = effects[entry.id]
    return own
      ? {
          ...entry,
          description: own.map(({ text }) => text).join(' '),
          effects: own,
        }
      : entry
  }),
})
const [, batchTwoMage, batchTwoMonk] = batchTwoClassesFixture

/** FEAT-60, lote 3 (CONTRATO v1.205). Mago e Monge mantêm os efeitos do lote 2. */
export const batchThreeClassesFixture: ClassDefinition[] = [
  {
    ...warriorClassFixture,
    playerClass: 'bard',
    name: 'Bardo',
    description: 'É rápido e desvia bem, mas ataca fraco.',
    flavorText: null,
    essentialAttributes: ['charisma'],
    baseModifiers: {
      attack: 4,
      defense: 3,
      accuracy: 50,
      evasion: 22,
      celerity: 11,
      piercing: 0,
      reflection: 0,
    },
    attributeAffinity: { charisma: 'essential' },
    lockMinimums: { charisma: 18 },
    techniques: [technique('charisma', 'Carisma')],
    strengths: [],
    weaknesses: [],
    specializations: [
      specialization(
        'minstrel',
        'Menestrel',
        ['dexterity'],
        ['charisma'],
        { charisma: 22, dexterity: 6 },
        [
          whileActive(
            'Em combate, você e seus aliados ganham +1 de Ataque e +3 de Celeridade.',
            null,
            {
              kind: 'combatAuraFlat',
              changes: [
                { modifier: 'attack', amount: 1 },
                { modifier: 'celerity', amount: 3 },
              ],
            },
          ),
        ],
      ),
      specialization('troubadour', 'Trovador', ['wisdom'], ['charisma'], {
        charisma: 22,
        wisdom: 6,
      }),
      specialization('diplomat', 'Diplomata', ['intelligence'], ['charisma'], {
        charisma: 22,
        intelligence: 6,
      }),
      specialization('artist', 'Artista', ['luck'], ['charisma'], {
        charisma: 22,
        luck: 6,
      }),
    ],
  },
  withEffects(batchTwoMage!, {
    illusionist: [
      whileActive(
        'Em combate, os inimigos perdem 4 de Precisão.',
        null,
        {
          kind: 'enemyAuraFlat',
          changes: [{ modifier: 'accuracy', amount: -4 }],
        },
        'debuff',
      ),
      whileActive('O valor para fugir diminui em 3.', null, {
        kind: 'fleeTargetModifier',
        amount: -3,
      }),
    ],
  }),
  withEffects(batchTwoMonk!, {
    'martial-master': [
      whileActive(
        'Sem arma em uso, faça 1 ataque básico a mais por turno.',
        { kind: 'whileSlotEmpty', slots: ['weapon'] },
        { kind: 'extraAttack', count: 1 },
      ),
    ],
    ascetic: [
      whileActive(
        'Com a mão vazia, ganhe +3 de Defesa.',
        { kind: 'whileHandCount', count: 0, op: 'eq' },
        flat('defense', 3),
      ),
      whileActive(
        'Com até 2 cartas no inventário, ganhe +6 de Esquiva.',
        {
          kind: 'whileInventoryResourceCount',
          count: 2,
          op: 'lte',
          distinct: false,
        },
        flat('evasion', 6),
      ),
    ],
  }),
  {
    ...warriorClassFixture,
    playerClass: 'ranger',
    name: 'Patrulheiro',
    description: 'É a classe que menos erra ataques, mas tem pouca Defesa.',
    flavorText: null,
    essentialAttributes: ['dexterity', 'wisdom'],
    baseModifiers: {
      attack: 5,
      defense: 2,
      accuracy: 60,
      evasion: 18,
      celerity: 10,
      piercing: 0,
      reflection: 0,
    },
    attributeAffinity: { dexterity: 'essential', wisdom: 'essential' },
    lockMinimums: { dexterity: 10, wisdom: 10 },
    techniques: [
      technique('dexterity', 'Destreza'),
      technique('wisdom', 'Sabedoria'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      specialization(
        'hunter',
        'Caçador',
        ['endurance'],
        ['dexterity', 'wisdom'],
        { dexterity: 14, wisdom: 14, endurance: 6 },
        [
          whileActive(
            'Contra Feras, ganhe +3 de Ataque.',
            { kind: 'whileTargetEnemyType', enemyTypes: ['beast'] },
            flat('attack', 3),
          ),
          whileActive(
            'Contra inimigos com metade da vida ou menos, ganhe +2 de Ataque.',
            { kind: 'whileTargetHealthPercent', percent: 50, op: 'lte' },
            flat('attack', 2),
          ),
        ],
      ),
      specialization('archer', 'Arqueiro', ['strength'], ['dexterity'], {
        dexterity: 14,
        wisdom: 10,
        strength: 6,
      }),
      specialization('explorer', 'Explorador', ['endurance'], ['wisdom'], {
        dexterity: 10,
        wisdom: 14,
        endurance: 6,
      }),
      specialization(
        'tracker',
        'Rastreador',
        ['intelligence'],
        ['wisdom', 'dexterity'],
        { dexterity: 14, wisdom: 14, intelligence: 6 },
      ),
    ],
  },
  {
    ...rogueClassFixture,
    description:
      'É uma das classes mais rápidas e desvia bem, mas aguenta poucos golpes.',
    flavorText: null,
    specializations: [
      specialization('thief', 'Ladrão', ['intelligence'], ['dexterity'], {
        dexterity: 22,
        intelligence: 6,
      }),
      specialization(
        'assassin',
        'Assassino',
        ['intelligence', 'luck'],
        ['dexterity'],
        { dexterity: 22, intelligence: 6, luck: 6 },
        [
          whileActive(
            'No seu primeiro ataque do combate, se o alvo ainda não agiu, ganhe +8 de Ataque.',
            { kind: 'whileFirstStrike' },
            flat('attack', 8),
          ),
        ],
      ),
      specialization('spy', 'Espião', ['charisma'], ['dexterity'], {
        dexterity: 22,
        charisma: 6,
      }),
      specialization(
        'trickster',
        'Trapaceiro',
        ['charisma', 'luck'],
        ['dexterity'],
        { dexterity: 22, charisma: 6, luck: 6 },
      ),
    ],
  },
  {
    ...warriorClassFixture,
    playerClass: 'warlock',
    name: 'Bruxo',
    description:
      'É quem mais devolve dano ao inimigo, mas desvia pouco e tem pouca Defesa.',
    flavorText: null,
    essentialAttributes: ['spirit', 'sanity'],
    baseModifiers: {
      attack: 5,
      defense: 2,
      accuracy: 50,
      evasion: 15,
      celerity: 10,
      piercing: 1,
      reflection: 2,
    },
    attributeAffinity: { spirit: 'essential', sanity: 'essential' },
    lockMinimums: { spirit: 10, sanity: 10 },
    techniques: [
      technique('spirit', 'Espírito'),
      technique('sanity', 'Sanidade'),
    ],
    strengths: [],
    weaknesses: [],
    specializations: [
      specialization(
        'demonologist',
        'Demonologista',
        ['endurance'],
        ['spirit'],
        { spirit: 14, sanity: 10, endurance: 6 },
        [
          {
            text: 'Em combate, ao pagar um custo com vida, ganhe +2 de Ataque até o fim do combate, até +6.',
            trigger: { kind: 'onLifeCostPaid' },
            cost: [],
            activation: [flat('attack', 2)],
            duration: { kind: 'untilNextCombatEnd' },
            mark: 'buff',
            limit: { uses: 3, per: 'combat' },
          },
        ],
      ),
      specialization('occultist', 'Ocultista', ['intelligence'], ['sanity'], {
        spirit: 10,
        sanity: 14,
        intelligence: 6,
      }),
      specialization('pact-bearer', 'Pactário', ['charisma'], ['spirit'], {
        spirit: 14,
        sanity: 10,
        charisma: 6,
      }),
      specialization(
        'abyssalist',
        'Abissalista',
        ['wisdom'],
        ['spirit', 'sanity'],
        { spirit: 14, sanity: 14, wisdom: 6 },
      ),
    ],
  },
]
