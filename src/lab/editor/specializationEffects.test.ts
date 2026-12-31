import { expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import type { Effect } from '../../api/effects'
import {
  classesFixture,
  batchTwoClassesFixture,
  batchThreeClassesFixture,
} from '../../mocks/classFixtures'
import {
  grayHarborFixture,
  shortSwordFixture,
} from '../../mocks/catalogFixtures'
import { fishingRodFixture } from '../../mocks/catalogFixtures'
import { publishedClassesFixture } from '../../mocks/publishedClassesFixture'
import { formFromCard, toInput } from './cardFormValues'
import { formFromClass, toClassInput } from './classFormValues'
import { partKindLabel } from './effectOptionHelp'

const warrior = classesFixture.find((c) => c.playerClass === 'warrior')!
const effects: Effect[] = [
  ...warrior.specializations.flatMap((entry) => entry.effects),
  {
    text: 'Pode pôr um encantamento a mais.',
    trigger: null,
    cost: [],
    activation: [{ kind: 'extraEnchantment', count: 1 }],
    duration: { kind: 'whileSourceActive' },
    mark: 'buff',
  },
]

it('REQ-369: abrir e salvar uma carta preserva cada formato novo, inclusive o limite', () => {
  expect(effects.some(({ limit }) => limit)).toBe(true)
  const form = formFromCard({ ...shortSwordFixture, effects } as Card)
  expect(toInput(form)).toMatchObject({ effects })
})

it('REQ-369: abrir e salvar um encantamento de efeito preserva o limite', () => {
  const enchantment = {
    id: 'corte',
    name: 'Corte',
    kind: 'effect',
    effects,
    materials: [{ cardId: 'fixture.iron-ore', quantity: 1 }],
  }
  const form = formFromCard({
    ...grayHarborFixture,
    blacksmith: { enchantments: [enchantment] },
  } as Card)
  expect(toInput(form)).toMatchObject({
    blacksmith: { enchantments: [enchantment] },
  })
})

it('REQ-369: abrir e salvar a classe preserva os efeitos das especializações', () => {
  const input = toClassInput(
    formFromClass({ status: 'published', classDefinition: warrior }),
  )
  expect(input?.specializations?.map((entry) => entry.effects)).toEqual(
    warrior.specializations.map((entry) => entry.effects),
  )
})

it('REQ-369: os tipos novos têm nome em português', () => {
  for (const kind of [
    'whileHealthPercent',
    'whileEquipped',
    'onBasicAttack',
    'onCombatCycleEnd',
    'whileTargetEnemyType',
    'onElementAbilityDamage',
    'whileTargetHealthPercent',
    'whileFirstStrike',
    'whileSlotEmpty',
    'onLifeCostPaid',
  ])
    expect(partKindLabel('trigger', kind)).not.toBe(kind)
  for (const kind of ['combatAuraFlat', 'extraEnchantment', 'enemyAuraFlat'])
    expect(partKindLabel('activation', kind)).not.toBe(kind)
})

it('REQ-369: carta e classe preservam os gatilhos e passivos do lote 2', () => {
  const all = batchTwoClassesFixture.flatMap((c) =>
    c.specializations.flatMap((s) => s.effects),
  )
  expect(all).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        trigger: { kind: 'whileTargetEnemyType', enemyTypes: ['undead'] },
      }),
      expect.objectContaining({
        trigger: { kind: 'onElementAbilityDamage', element: 'celestial' },
      }),
      ...[
        { kind: 'fleeTargetModifier', amount: -3 },
        { kind: 'elementalAdvantageOverride', percent: 50 },
      ].map((activation) =>
        expect.objectContaining({
          trigger: null,
          duration: { kind: 'whileSourceActive' },
          activation: [activation],
        }),
      ),
    ]),
  )
  const form = formFromCard({ ...shortSwordFixture, effects: all } as Card)
  expect(toInput(form)).toMatchObject({ effects: all })
  for (const classDefinition of batchTwoClassesFixture) {
    const input = toClassInput(
      formFromClass({ status: 'published', classDefinition }),
    )
    expect(input?.specializations?.map((s) => s.effects)).toEqual(
      classDefinition.specializations.map((s) => s.effects),
    )
  }
})

it('REQ-369: carta e classe preservam os formatos e passivos do lote 3', () => {
  const all = batchThreeClassesFixture.flatMap((c) =>
    c.specializations.flatMap((s) => s.effects),
  )
  expect(all.map(({ trigger }) => trigger?.kind)).toEqual(
    expect.arrayContaining([
      'whileTargetHealthPercent',
      'whileFirstStrike',
      'whileSlotEmpty',
      'onLifeCostPaid',
      'whileHandCount',
      'whileInventoryResourceCount',
    ]),
  )
  expect(
    all.flatMap(({ activation }) => activation.map(({ kind }) => kind)),
  ).toEqual(expect.arrayContaining(['enemyAuraFlat', 'extraAttack']))
  const form = formFromCard({ ...shortSwordFixture, effects: all } as Card)
  expect(toInput(form)).toMatchObject({ effects: all })
  for (const classDefinition of batchThreeClassesFixture) {
    const input = toClassInput(
      formFromClass({ status: 'published', classDefinition }),
    )
    expect(input?.specializations?.map((s) => s.effects)).toEqual(
      classDefinition.specializations.map((s) => s.effects),
    )
  }
})

it('REQ-369: carta e classe preservam os efeitos das 48 especializações', () => {
  const all = publishedClassesFixture.flatMap((c) =>
    c.specializations.flatMap((s) => s.effects),
  )
  const form = formFromCard({ ...shortSwordFixture, effects: all } as Card)
  expect(toInput(form)).toMatchObject({ effects: all })
  for (const classDefinition of publishedClassesFixture) {
    const input = toClassInput(
      formFromClass({ status: 'published', classDefinition }),
    )
    expect(input?.specializations?.map((s) => s.effects)).toEqual(
      classDefinition.specializations.map((s) => s.effects),
    )
  }
  for (const { trigger, activation, duration } of all) {
    if (trigger)
      expect(partKindLabel('trigger', trigger.kind)).not.toBe(trigger.kind)
    for (const { kind } of activation)
      expect(partKindLabel('activation', kind)).not.toBe(kind)
    expect(partKindLabel('duration', duration.kind)).not.toBe(duration.kind)
  }
})

it('REQ-372: a ferramenta que quebra ao vasculhar continua assim ao salvar', () => {
  const save = (card: Card) => toInput(formFromCard(card))
  expect(
    save({ ...fishingRodFixture, breakOnScavenge: true } as Card),
  ).toMatchObject({ breakOnScavenge: true })
  expect(save(fishingRodFixture)).not.toHaveProperty('breakOnScavenge')
})
