import { expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import type { Effect } from '../../api/effects'
import { classesFixture } from '../../mocks/classFixtures'
import {
  grayHarborFixture,
  shortSwordFixture,
} from '../../mocks/catalogFixtures'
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
  ])
    expect(partKindLabel('trigger', kind)).not.toBe(kind)
  for (const kind of ['combatAuraFlat', 'extraEnchantment'])
    expect(partKindLabel('activation', kind)).not.toBe(kind)
})
