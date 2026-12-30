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
