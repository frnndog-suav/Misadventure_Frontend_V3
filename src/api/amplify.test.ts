import { setupServer } from 'msw/node'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { resetCombatScenarios } from '../mocks/combatFixtures'
import { handlers } from '../mocks/handlers'
import {
  abilitySchema,
  cardSchema,
  executableAbilitySchema,
  type Card,
} from './catalog'
import { combatAbilityOptionSchema, combatUpdateSchema } from './combat'
import { requestJson } from './http'
import { actionNotAllowedDetailsSchema, partySchema } from './parties'

const server = setupServer(...handlers)
beforeEach(resetCombatScenarios)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

const partyId = 'party-combat-amplify'
const path = '/parties/' + partyId
const get = async () => partySchema.parse(await requestJson('GET', path))
const use = (body: Record<string, unknown>) =>
  requestJson('POST', path + '/actions', body)

async function base() {
  const party = await get()
  const combat = party.combat!
  return {
    combatId: combat.id,
    turnId: combat.turn.id,
    type: 'useAbility',
    abilityId: 'cleave',
    equipmentSlot: 'weapon',
    targetId: combat.abilities[0]!.targetIds[0]!,
  }
}

describe('FEAT-42 contrato v1.105', () => {
  it('REQ-269 catalog card carries the amplify of its ability, legacy abilities read null', async () => {
    const card = cardSchema.parse(
      await requestJson('GET', '/catalog/cards/fixture.rune-axe'),
    ) as Extract<Card, { type: 'equipment' }>
    const cleave = executableAbilitySchema.parse(card.abilities[0])
    expect(cleave.amplify).toMatchObject({
      maxUnits: 3,
      powerPerUnit: 4,
      effectsPerUnit: [],
      unitCost: [{ kind: 'discardFromHand' }],
      text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
    })
    const legacy = { ...cleave, amplify: undefined }
    expect(executableAbilitySchema.parse(legacy).amplify ?? null).toBeNull()
    expect(
      executableAbilitySchema.parse({ ...legacy, amplify: null }).amplify,
    ).toBeNull()
    expect(
      abilitySchema.safeParse({
        ...legacy,
        amplify: { ...cleave.amplify!, maxUnits: 'x' },
      }).success,
    ).toBe(false)
  })

  it('REQ-270 the ability option carries payable units and the cost of one unit', async () => {
    const [option] = (await get()).combat!.abilities
    expect(option!.amplify).toMatchObject({
      maxUnits: 3,
      payableUnits: 2,
      unitPaymentCosts: [
        { type: 'handCards', count: 1, eligibleCopyIds: ['s1', 's2'] },
      ],
    })
    const legacy = { ...option!, amplify: undefined }
    expect(combatAbilityOptionSchema.parse(legacy).amplify).toBeNull()
  })

  it('REQ-270 combatAbilityUsed reads amplifiedUnits, legacy 0, and the new refusal reasons parse', () => {
    const used = {
      type: 'combatAbilityUsed',
      combatId: 'c',
      actorId: 'm',
      abilityId: 'cleave',
      equipmentSlot: 'weapon',
      mountAbility: false,
    }
    expect(combatUpdateSchema.parse(used)).toMatchObject({ amplifiedUnits: 0 })
    expect(
      combatUpdateSchema.parse({ ...used, amplifiedUnits: 2 }),
    ).toMatchObject({ amplifiedUnits: 2 })
    for (const reason of [
      'notAmplifiable',
      'amplifyUnitsExceeded',
      'notEnoughAmplifyCost',
    ])
      expect(actionNotAllowedDetailsSchema.parse({ reason }).reason).toBe(
        reason,
      )
  })

  it('REQ-270 amplified use pays the copies and reports the units; without amplify nothing changes', async () => {
    const intent = await base()
    const before = (await get()).members[0]!.player
    const amplified = await use({
      ...intent,
      amplify: { units: 2, payment: { handCards: ['s1', 's2'] } },
    })
    const response = partySchema.parse(amplified)
    expect(response.members[0]!.player.vigor).toBe(before.vigor - 2)
    expect(
      response.members[0]!.player.handCopies.map(({ copyId }) => copyId),
    ).toEqual(['d1'])
    expect(
      (amplified as { combatUpdates: unknown[] }).combatUpdates.map((update) =>
        combatUpdateSchema.parse(update),
      ),
    ).toContainEqual(
      expect.objectContaining({
        type: 'combatAbilityUsed',
        amplifiedUnits: 2,
      }),
    )
  })

  it('REQ-270 use without amplify keeps the hand and reports 0 units', async () => {
    const intent = await base()
    const plain = (await use(intent)) as { combatUpdates: unknown[] }
    expect(plain.combatUpdates).toContainEqual(
      expect.objectContaining({ type: 'combatAbilityUsed', amplifiedUnits: 0 }),
    )
    const player = partySchema.parse(plain).members[0]!.player
    expect(player.handCopies.map(({ copyId }) => copyId)).toEqual([
      's1',
      's2',
      'd1',
    ])
  })

  it('REQ-270 refusals carry the reason and charge nothing', async () => {
    const intent = await base()
    const copies = (...handCards: string[]) => ({ payment: { handCards } })
    const cases: [Record<string, unknown>, string][] = [
      [{ units: 4 }, 'amplifyUnitsExceeded'],
      [{ units: 3, ...copies('s1', 's2', 'd1') }, 'notEnoughAmplifyCost'],
      [{ units: 1, ...copies('d1') }, 'paymentInvalid'],
      [{ units: 1, ...copies('s1', 's2') }, 'paymentInvalid'],
    ]
    for (const [amplify, reason] of cases)
      await expect(use({ ...intent, amplify })).rejects.toMatchObject({
        details: { reason },
      })
    await expect(
      use({ ...intent, abilityId: 'bash', amplify: { units: 1 } }),
    ).rejects.toMatchObject({ details: { reason: 'notAmplifiable' } })
    expect((await get()).members[0]!.player.handCopies).toHaveLength(3)
  })

  it('REQ-270 a negative number of units is a format error on amplify.units', async () => {
    const intent = await base()
    await expect(
      use({ ...intent, amplify: { units: -1 } }),
    ).rejects.toMatchObject({
      status: 400,
      details: {
        fields: [{ field: 'amplify.units', reason: 'notNonNegativeInteger' }],
      },
    })
  })
})
