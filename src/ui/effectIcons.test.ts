import { describe, expect, it } from 'vitest'
import type { Activation } from '../api/effects'
import { effectIcons } from './effectIcons'

const resource = (id: string) => ({ kind: 'resource', id })
const action = (id: string) => ({ kind: 'action', id })
const minus = '−'

describe('effectIcons (REQ-247, D-136)', () => {
  it.each<[string, Activation, unknown]>([
    [
      'gainGold',
      { kind: 'gainGold', amount: 5 },
      [{ glyph: resource('gold'), label: '+5', trend: 'positive' }],
    ],
    [
      'loseGold',
      { kind: 'loseGold', amount: 3 },
      [{ glyph: resource('gold'), label: `${minus}3`, trend: 'negative' }],
    ],
    [
      'heal',
      { kind: 'heal', amount: 4 },
      [{ glyph: resource('health'), label: '+4', trend: 'positive' }],
    ],
    [
      'loseLife',
      { kind: 'loseLife', amount: 6 },
      [{ glyph: resource('health'), label: `${minus}6`, trend: 'negative' }],
    ],
    [
      'loseLife metade da vida',
      { kind: 'loseLife', amount: 'halfHealth' },
      [{ glyph: resource('health'), label: `${minus}½`, trend: 'negative' }],
    ],
    [
      'gainBaseHealth positivo',
      { kind: 'gainBaseHealth', amount: 2 },
      [{ glyph: resource('health'), label: '+2 máx.', trend: 'positive' }],
    ],
    [
      'gainBaseHealth negativo',
      { kind: 'gainBaseHealth', amount: -2 },
      [
        {
          glyph: resource('health'),
          label: `${minus}2 máx.`,
          trend: 'negative',
        },
      ],
    ],
    [
      'reviveAlly',
      { kind: 'reviveAlly', healthPercent: 50 },
      [{ glyph: resource('health') }],
    ],
    [
      'recoverHealPercentOverride',
      { kind: 'recoverHealPercentOverride', percent: 75 },
      [{ glyph: resource('health'), label: '75%' }],
    ],
    [
      'gainPeak',
      { kind: 'gainPeak', amount: 2 },
      [{ glyph: resource('peak'), label: '+2', trend: 'positive' }],
    ],
    [
      'gainPeak negativo',
      { kind: 'gainPeak', amount: -1 },
      [{ glyph: resource('peak'), label: `${minus}1`, trend: 'negative' }],
    ],
    [
      'keepPeakOnKnockout',
      { kind: 'keepPeakOnKnockout' },
      [{ glyph: resource('peak') }],
    ],
    [
      'restoreVigor',
      { kind: 'restoreVigor', amount: 3 },
      [{ glyph: resource('vigor'), label: '+3', trend: 'positive' }],
    ],
    [
      'actionPointsBonus',
      { kind: 'actionPointsBonus', amount: 1 },
      [{ glyph: resource('actionPoints'), label: '+1', trend: 'positive' }],
    ],
    [
      'actionPointsOverride',
      { kind: 'actionPointsOverride', value: 4 },
      [{ glyph: resource('actionPoints'), label: '= 4' }],
    ],
    [
      'moveDistanceBonus',
      { kind: 'moveDistanceBonus', zones: 2 },
      [
        {
          glyph: resource('moveDistanceBonus'),
          label: '+2',
          trend: 'positive',
        },
      ],
    ],
    [
      'drawCards',
      { kind: 'drawCards', count: 2 },
      [{ glyph: resource('attributeDeck'), label: '+2', trend: 'positive' }],
    ],
    [
      'millDeck',
      { kind: 'millDeck', count: 3, from: 'top' },
      [
        {
          glyph: action('discard'),
          label: `${minus}3`,
          trend: 'negative',
        },
      ],
    ],
    [
      'searchAttribute',
      {
        kind: 'searchAttribute',
        attribute: 'luck',
        count: 1,
        source: 'deck',
        shuffle: true,
      },
      [{ glyph: action('attributeSelect'), label: '1' }],
    ],
    [
      'discardHandCards — um ícone por exigência',
      {
        kind: 'discardHandCards',
        requirements: [
          { attribute: 'strength', count: 2 },
          { attribute: 'any', count: 1 },
        ],
        excludeAttributes: [],
        constraint: 'none',
        random: false,
      },
      [
        { glyph: action('discard'), label: `${minus}2`, trend: 'negative' },
        { glyph: action('discard'), label: `${minus}1`, trend: 'negative' },
      ],
    ],
    [
      'handToDeckTop',
      { kind: 'handToDeckTop', count: 2 },
      [{ glyph: resource('attributeDeck'), label: '2' }],
    ],
    [
      'returnDiscardToDeckTop',
      { kind: 'returnDiscardToDeckTop', count: 1 },
      [{ glyph: resource('attributeDeck'), label: '1' }],
    ],
    [
      'attributeValueMultiplier',
      { kind: 'attributeValueMultiplier', attribute: 'strength', factor: 2 },
      [{ glyph: { kind: 'attribute', attribute: 'strength' }, label: '×2' }],
    ],
    [
      'loseMount',
      { kind: 'loseMount' },
      [{ glyph: { kind: 'cardType', type: 'mount' }, trend: 'negative' }],
    ],
    [
      'breakEquipment',
      { kind: 'breakEquipment', slots: [] },
      [{ glyph: { kind: 'cardType', type: 'equipment' } }],
    ],
    [
      'repairEquipment',
      { kind: 'repairEquipment', target: 'self' },
      [{ glyph: { kind: 'cardType', type: 'equipment' } }],
    ],
    [
      'skipEventBackfire',
      { kind: 'skipEventBackfire' },
      [{ glyph: { kind: 'cardType', type: 'randomEvent' } }],
    ],
    [
      'teleportToRespawn',
      { kind: 'teleportToRespawn' },
      [{ glyph: { kind: 'cardType', type: 'zone' } }],
    ],
    [
      'moveToZoneOfType',
      { kind: 'moveToZoneOfType', zoneType: 'sameAsCurrent' },
      [{ glyph: { kind: 'cardType', type: 'zone' } }],
    ],
  ])('%s vira o ícone da tabela', (_name, activation, expected) => {
    expect(effectIcons([activation])).toEqual(expected)
  })

  it('modifierFlat gera um ícone por mudança, com o sinal recebido', () => {
    expect(
      effectIcons([
        {
          kind: 'modifierFlat',
          changes: [
            { modifier: 'attack', amount: 3 },
            { modifier: 'defense', amount: -2 },
          ],
        },
      ]),
    ).toEqual([
      {
        glyph: { kind: 'modifier', modifier: 'attack' },
        label: '+3',
        trend: 'positive',
      },
      {
        glyph: { kind: 'modifier', modifier: 'defense' },
        label: `${minus}2`,
        trend: 'negative',
      },
    ])
  })

  it('modifierPercent usa "%" e zeroModifiers usa "= 0" sem seta', () => {
    expect(
      effectIcons([
        {
          kind: 'modifierPercent',
          changes: [{ modifier: 'evasion', percent: 10 }],
        },
        { kind: 'zeroModifiers', modifiers: ['attack', 'piercing'] },
      ]),
    ).toEqual([
      {
        glyph: { kind: 'modifier', modifier: 'evasion' },
        label: '+10%',
        trend: 'positive',
      },
      { glyph: { kind: 'modifier', modifier: 'attack' }, label: '= 0' },
      { glyph: { kind: 'modifier', modifier: 'piercing' }, label: '= 0' },
    ])
  })

  it('REQ-247: a redução de todos os inimigos mostra os modificadores', () => {
    expect(
      effectIcons([
        {
          kind: 'enemyAuraFlat',
          changes: [{ modifier: 'accuracy', amount: -4 }],
        },
      ]),
    ).toEqual([
      {
        glyph: { kind: 'modifier', modifier: 'accuracy' },
        label: `${minus}4`,
        trend: 'negative',
      },
    ])
  })

  it('várias ações viram vários ícones, na ordem', () => {
    expect(
      effectIcons([
        { kind: 'gainGold', amount: 5 },
        { kind: 'loseLife', amount: 2 },
      ])?.map((item) => item.glyph),
    ).toEqual([resource('gold'), resource('health')])
  })

  it('uma ação fora da tabela deixa o efeito inteiro em texto', () => {
    expect(
      effectIcons([
        { kind: 'gainGold', amount: 5 },
        { kind: 'effectDamage', amount: 3 },
      ]),
    ).toBeNull()
    expect(effectIcons([{ kind: 'defeatEnemy' }])).toBeNull()
  })

  it('sem ações, fica em texto', () => {
    expect(effectIcons([])).toBeNull()
  })
})
