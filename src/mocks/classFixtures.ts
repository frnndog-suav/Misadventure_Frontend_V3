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

export const warriorClassFixture: ClassDefinition = {
  playerClass: 'warrior',
  lockMinimums: { strength: 10, endurance: 10 },
  specializations: [
    {
      id: 'knight',
      lockMinimums: { strength: 10, endurance: 14, wisdom: 6 },
      name: 'Cavaleiro',
      additionalAttributes: ['wisdom'],
      reinforcedAttributes: ['endurance'],
      effects: [],
      description: 'Defende com a armadura e a sabedoria.',
      flavorText: 'Juramento antes da espada.',
    },
    {
      id: 'champion',
      lockMinimums: { strength: 14, endurance: 10 },
      name: 'Campeão',
      additionalAttributes: [],
      reinforcedAttributes: ['strength'],
      effects: [],
      description: 'Vence duelos pela força bruta.',
      flavorText: 'Todos olham para o campeão.',
    },
    {
      id: 'guardian',
      lockMinimums: { strength: 10, endurance: 14 },
      name: 'Guardião',
      additionalAttributes: [],
      reinforcedAttributes: ['endurance'],
      effects: [],
      description: 'Resiste ao que derrubaria os outros.',
      flavorText: 'Atrás dele, ninguém cai.',
    },
    {
      id: 'vanguard',
      name: 'Vanguarda',
      additionalAttributes: ['dexterity'],
      reinforcedAttributes: [],
      effects: [],
      description: 'Entra primeiro, com agilidade.',
      flavorText: 'O primeiro passo é dele.',
    },
  ],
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
