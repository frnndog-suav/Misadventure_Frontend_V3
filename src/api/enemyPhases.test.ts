import { expect, it } from 'vitest'
import {
  combatFixture,
  executableCombatCardFixture,
} from '../mocks/combatFixtures'
import { cardSchema, executableAbilitySchema } from './catalog'
import { combatStateSchema, combatUpdateSchema } from './combat'

const phases = [
  {
    healthBelowPercent: 70,
    behavior: 'hunter',
    modifiers: { attack: 2, defense: -1 },
  },
  {
    healthBelowPercent: 30,
    targetPriority: ['knockoutChance', 'lowestHealth'],
    abilityPriority: ['finisher', 'highestPower'],
    abilityIds: ['bite'],
  },
]
const card = (extra: object) => ({
  ...executableCombatCardFixture,
  enemies: executableCombatCardFixture.enemies.map((enemy) => ({
    ...enemy,
    ...extra,
  })),
})

it('REQ-302: a leitura mantém phases na ordem e não cria a chave ausente', () => {
  expect(cardSchema.parse(card({ phases }))).toHaveProperty(
    'enemies.0.phases',
    phases,
  )
  expect(
    cardSchema.parse(card({ phases: [{ healthBelowPercent: 50 }] })),
  ).toHaveProperty('enemies.0.phases', [{ healthBelowPercent: 50 }])
  expect(cardSchema.parse(card({}))).not.toHaveProperty('enemies.0.phases')
})

it.each([
  [[]],
  [[{ healthBelowPercent: 0 }]],
  [[{ healthBelowPercent: 50, modifiers: { attack: 1.5 } }]],
  [[{ healthBelowPercent: 50, behavior: 'nope' }]],
])('REQ-302: recusa phases fora do contrato (%j)', (invalid) => {
  expect(cardSchema.safeParse(card({ phases: invalid })).success).toBe(false)
})

it('REQ-302: telegraphed é lido e a ausência não vira valor', () => {
  const ability = executableCombatCardFixture.enemies[0]!.abilities[0]!
  expect(
    executableAbilitySchema.parse({ ...ability, telegraphed: true }),
  ).toHaveProperty('telegraphed', true)
  expect(executableAbilitySchema.parse(ability)).not.toHaveProperty(
    'telegraphed',
  )
})

it('REQ-303: o combate traz fase e anúncio, e o save antigo lê 0 e null', () => {
  const [enemy] = combatFixture.enemies
  const announcement = { abilityId: 'bite', targetIds: ['m1'] }
  expect(
    combatStateSchema.parse({
      ...combatFixture,
      enemies: [{ ...enemy, phase: 2, announcement }],
    }).enemies[0],
  ).toMatchObject({ phase: 2, announcement })
  const legacy: Record<string, unknown> = { ...enemy }
  delete legacy.phase
  delete legacy.announcement
  expect(
    combatStateSchema.parse({ ...combatFixture, enemies: [legacy] }).enemies[0],
  ).toMatchObject({ phase: 0, announcement: null })
})

it('REQ-303: aceita as três transições e recusa motivo desconhecido', () => {
  const base = { combatId: 'c', actorId: 'boss' }
  const canceled = {
    ...base,
    type: 'combatAnnouncementCanceled',
    abilityId: 'bite',
  }
  for (const update of [
    { ...base, type: 'combatPhaseEntered', phase: 1 },
    {
      ...base,
      type: 'combatAbilityAnnounced',
      abilityId: 'bite',
      targetIds: ['m1'],
    },
    ...['silenced', 'turnSkipped', 'noTarget', 'unavailable'].map((reason) => ({
      ...canceled,
      reason,
    })),
  ])
    expect(combatUpdateSchema.parse(update)).toEqual(update)
  expect(
    combatUpdateSchema.safeParse({ ...canceled, reason: 'other' }).success,
  ).toBe(false)
})
