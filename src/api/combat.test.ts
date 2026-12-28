import { describe, expect, it } from 'vitest'
import { abilitySchema, combatEventCardSchema } from './catalog'
import { combatStateSchema, combatUpdateSchema } from './combat'
import { labConfigSchema } from './labConfig'
import { combatScenario } from '../mocks/combatFixtures'
import { partySchema, actionNotAllowedDetailsSchema } from './parties'
import { howlingWolvesFixture } from '../mocks/catalogFixtures'
import { labConfigDefaultsFixture } from '../mocks/fixtures'
import { partyInSessionFixture } from '../mocks/partyFixtures'

describe('FEAT-13 contract v0.64', () => {
  it('REQ-60 preserves executable outcomes and rejects malformed variants', () => {
    const card = {
      ...howlingWolvesFixture,
      escapeThreshold: 0,
      goodOutcome: { text: 'Vitória', steps: [] },
    }
    expect(combatEventCardSchema.parse(card)).toMatchObject(card)
    expect(
      abilitySchema.safeParse({ id: 'hit', name: 'Golpe', text: '' }).success,
    ).toBe(false)
    expect(
      combatEventCardSchema.safeParse({
        ...card,
        goodOutcome: { text: 'Vitória', steps: null },
      }).success,
    ).toBe(false)
  })

  it('REQ-60 retains combat configuration and limits', () => {
    const config = {
      ...labConfigDefaultsFixture,
      values: { ...labConfigDefaultsFixture.values, maxCombatCycles: 20 },
      limits: {
        ...labConfigDefaultsFixture.limits,
        maxCombatCycles: { min: 1, max: 100 },
      },
    }
    expect(labConfigSchema.parse(config)).toMatchObject(config)
  })

  it('REQ-62 retains the pending choice and parses refusal reasons', () => {
    const choice = {
      choiceId: 'choice-1',
      memberId: 'member-1',
      decisionDeadlineAt: null,
      effects: [
        {
          effectId: 'effect-1',
          origin: { type: 'inventory', cardId: 'fixture.item', effectIndex: 0 },
          text: 'Pague 1 ouro',
          mode: 'optional',
          canPay: false,
          paymentCosts: [],
        },
      ],
    }
    expect(
      partySchema.parse({
        ...partyInSessionFixture,
        triggeredEffectChoice: choice,
      }),
    ).toMatchObject({ triggeredEffectChoice: choice })
    expect(
      actionNotAllowedDetailsSchema.parse({
        reason: 'staleTriggeredEffectChoice',
      }),
    ).toEqual({ reason: 'staleTriggeredEffectChoice' })
  })
})

describe('REQ-344: FEAT-50 no combate (CONTRATO v1.168)', () => {
  const { party } = combatScenario('party-combat-secrets')!
  const combat = party.combat!
  const base = { combatId: combat.id, actorId: 'm1' }

  it('REQ-344: aceita revealedInfo e unavailableOptions; sem eles, listas vazias', () => {
    expect(combatStateSchema.parse(combat)).toEqual(combat)
    const { unavailableOptions, enemies, ...rest } = combat
    expect(unavailableOptions).not.toHaveLength(0)
    const old = combatStateSchema.parse({
      ...rest,
      enemies: enemies.map((enemy) => ({ ...enemy, revealedInfo: undefined })),
    })
    expect(old.unavailableOptions).toEqual([])
    expect(old.enemies[0]!.revealedInfo).toEqual([])
  })

  it.each([
    { type: 'attack' },
    { type: 'ability', abilityId: 'a', mountAbility: true },
    {
      type: 'effect',
      effectId: 'e',
      text: 'Texto',
      origin: { type: 'mount', cardId: 'c', effectIndex: 0 },
    },
  ])('REQ-344: aceita a opção bloqueada $type', (option) => {
    const blocked = { ...option, targetId: 'wolf-1', reasonText: 'Motivo.' }
    expect(
      combatStateSchema.parse({ ...combat, unavailableOptions: [blocked] })
        .unavailableOptions,
    ).toEqual([blocked])
  })

  it.each([
    {
      ...base,
      type: 'combatHealthChanged',
      targetId: 'm1',
      amount: -3,
      targetHealth: 4,
    },
    {
      ...base,
      type: 'combatEnemyInfoRevealed',
      targetIds: ['wolf-1'],
      info: ['vigor'],
    },
    {
      ...base,
      type: 'combatEffectActivated',
      effectId: 'e',
      text: 'Estudar',
      cardId: null,
      targetIds: ['wolf-1'],
    },
  ])('REQ-344: aceita a transição $type', (update) => {
    expect(combatUpdateSchema.parse(update)).toEqual(update)
  })

  it('REQ-344: recibos antigos sem os campos novos continuam válidos', () => {
    for (const receipt of [
      { type: 'combatEffectActivated', effectId: 'e' },
      { type: 'combatAbilityUsed', abilityId: 'a', equipmentSlot: 'weapon' },
    ])
      expect(
        combatUpdateSchema.safeParse({ ...base, ...receipt }).success,
      ).toBe(true)
  })
})
