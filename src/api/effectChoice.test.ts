import { describe, expect, it } from 'vitest'
import {
  elementalChoiceFixture,
  oracleChoiceFixture,
  specializationActionsFixture,
  spyChoiceFixture,
  transmuterChoiceFixture,
  tricksterChoiceFixture,
} from '../mocks/effectChoiceFixtures'
import { combatScenario } from '../mocks/combatFixtures'
import { combatStateSchema, combatUpdateSchema } from './combat'
import { actionNotAllowedDetailsSchema, partySchema } from './parties'

describe('REQ-371 e REQ-372: formatos dos lotes 4 a 9', () => {
  it.each([
    oracleChoiceFixture,
    tricksterChoiceFixture,
    transmuterChoiceFixture,
    spyChoiceFixture,
    elementalChoiceFixture,
    specializationActionsFixture,
  ])('REQ-371: aceita $id sem perder a janela nem as ações', (party) => {
    const parsed = partySchema.parse(party)
    expect(parsed.effectChoice).toEqual(party.effectChoice)
    expect(parsed.members[0]!.player.availableActions).toEqual(
      party.members[0]!.player.availableActions,
    )
  })

  it.each([
    { type: 'die', optionId: 'a', roll: 21 },
    { type: 'element', optionId: 'a', element: 'unknown' },
    { type: 'other', optionId: 'a' },
  ])('REQ-371: recusa a opção fora do contrato %#', (option) => {
    const { effectChoice } = tricksterChoiceFixture
    expect(
      partySchema.safeParse({
        ...tricksterChoiceFixture,
        effectChoice: { ...effectChoice, options: [option] },
      }).success,
    ).toBe(false)
  })

  it('REQ-372: campos novos ausentes têm valor neutro', () => {
    const { player } = partySchema.parse(specializationActionsFixture)
      .members[0]!
    expect(player.freeScavenge).toBe(false)
  })

  it('REQ-372: aceita as cargas pedidas e o ouro rolado', () => {
    const combat = combatScenario('party-combat-active')!.party.combat!
    const state = {
      actorId: 'm',
      equipmentSlot: 'weapon',
      abilityId: 'a',
      cooldownRemaining: 0,
      usesRemaining: 1,
      active: false,
    }
    expect(
      combatStateSchema.parse({
        ...combat,
        abilityStates: [{ ...state, charges: 0, chargesRequired: 2 }],
      }).abilityStates[0],
    ).toMatchObject({ charges: 0, chargesRequired: 2 })
    const update = {
      type: 'combatGoldRolled',
      combatId: 'c',
      memberId: 'm',
      text: 'Ao vencer um combate, role um D20.',
      roll: 17,
      minimum: 15,
      gold: 10,
    }
    expect(combatUpdateSchema.parse(update)).toEqual(update)
  })

  it.each(['staleEffectChoice', 'effectChoiceInvalid', 'targetUnavailable'])(
    'REQ-371 e REQ-372: aceita a recusa %s',
    (reason) => {
      expect(actionNotAllowedDetailsSchema.parse({ reason })).toEqual({
        reason,
      })
    },
  )
})
