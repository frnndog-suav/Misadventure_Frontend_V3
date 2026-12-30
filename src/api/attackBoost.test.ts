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
import { labConfigDefaultsFixture } from '../mocks/fixtures'
import { handlers } from '../mocks/handlers'
import {
  attackBoostPreviewSchema,
  combatStateSchema,
  combatUpdateSchema,
} from './combat'
import { requestJson } from './http'
import { labConfigSchema } from './labConfig'
import {
  actionNotAllowedDetailsSchema,
  partyActionResponseSchema,
  partySchema,
} from './parties'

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

const path = '/parties/party-combat-boost'
const get = async () => partySchema.parse(await requestJson('GET', path))
const turn = async () => {
  const { id, turn } = (await get()).combat!
  return { combatId: id, turnId: turn.id }
}
const preview = async (...boostCopyIds: string[]) =>
  attackBoostPreviewSchema.parse(
    await requestJson('POST', `${path}/combat/attack-boost-preview`, {
      ...(await turn()),
      boostCopyIds,
    }),
  )
const attack = async (boostCopyIds?: string[]) =>
  partyActionResponseSchema.parse(
    await requestJson('POST', `${path}/actions`, {
      type: 'combatAttack',
      ...(await turn()),
      targetId: 'wolf-1',
      ...(boostCopyIds && { boostCopyIds }),
    }),
  )

describe('REQ-361: Reforço no contrato (FEAT-52, v1.173)', () => {
  it('REQ-361: boostableCards traz as cartas válidas na ordem da mão, com o papel e sem a Sorte', async () => {
    expect((await get()).combat!.boostableCards).toEqual([
      { copyId: 'f1', role: 'main' },
      { copyId: 'f2', role: 'main' },
      { copyId: 'r1', role: 'main' },
      { copyId: 's1', role: 'secondary' },
    ])
  })

  it('REQ-361: estado de um backend anterior, sem boostableCards, vale lista vazia', async () => {
    const { combat } = await get()
    expect(
      combatStateSchema.parse({ ...combat, boostableCards: undefined })
        .boostableCards,
    ).toEqual([])
  })

  it('REQ-361: a prévia traz bônus, ataque e combinações, e não muda o estado', async () => {
    const before = await get()
    expect(await preview('f1')).toMatchObject({
      bonusPercent: 20,
      capped: false,
    })
    expect(await preview('f1', 'f2')).toMatchObject({ bonusPercent: 60 })
    expect(await preview('f1', 'r1')).toMatchObject({ bonusPercent: 60 })
    expect(await preview('s1')).toMatchObject({
      bonusPercent: 10,
      attack: 6,
      boostedAttack: 7,
    })
    expect(await get()).toEqual(before)
  })

  it('REQ-361: atacar com Reforço gasta as cartas e avisa antes do dano; sem ele, a mão fica igual', async () => {
    const before = (await get()).members[0]!.player
    const boosted = await attack(['f1', 'f2'])
    expect(boosted.combatUpdates!.map(({ type }) => type)).toEqual([
      'combatAttackBoosted',
      'combatDamageResolved',
    ])
    expect(boosted.combatUpdates![0]).toMatchObject({
      bonusPercent: 60,
      cards: [
        { copyId: 'f1', cardId: 'fixture.strength-basic' },
        { copyId: 'f2', cardId: 'fixture.strength-basic' },
      ],
    })
    const after = boosted.members[0]!.player
    expect(after.handCopies.map(({ copyId }) => copyId)).toEqual([
      'r1',
      's1',
      'l1',
    ])
    expect(after.attributeDiscardPileCount).toBe(
      before.attributeDiscardPileCount + 2,
    )
    resetCombatScenarios()
    const plain = await attack()
    expect(plain.combatUpdates!.map(({ type }) => type)).toEqual([
      'combatDamageResolved',
    ])
    expect(plain.members[0]!.player.handCopies).toEqual(before.handCopies)
  })

  it('REQ-361: as recusas valem para o ataque e a prévia, sem gastar nada', async () => {
    const before = await get()
    for (const send of [(ids: string[]) => preview(...ids), attack]) {
      await expect(send(['l1'])).rejects.toMatchObject({
        status: 409,
        details: { reason: 'boostCardNotEligible' },
      })
      await expect(send(['x9'])).rejects.toMatchObject({
        status: 409,
        details: { reason: 'boostCardNotInHand' },
      })
      await expect(send(['f1', 'f1'])).rejects.toMatchObject({
        status: 400,
        details: {
          fields: [{ field: 'boostCopyIds.1', reason: 'duplicateCard' }],
        },
      })
    }
    expect(await get()).toEqual(before)
    for (const reason of ['boostCardNotInHand', 'boostCardNotEligible'])
      expect(actionNotAllowedDetailsSchema.parse({ reason }).reason).toBe(
        reason,
      )
  })

  it('REQ-361: combatAttackBoosted sem as cartas é recusado', () => {
    const update = {
      type: 'combatAttackBoosted',
      combatId: 'c',
      actorId: 'm',
      targetId: 'e',
      cards: [],
      bonusPercent: 20,
    }
    expect(combatUpdateSchema.safeParse(update).success).toBe(true)
    expect(
      combatUpdateSchema.safeParse({ ...update, cards: undefined }).success,
    ).toBe(false)
  })

  it('REQ-361: os valores do Reforço passam pela configuração, com limites', () => {
    const { defaults, limits } = labConfigSchema.parse(labConfigDefaultsFixture)
    expect(defaults).toMatchObject({
      boostMainPercent: 20,
      boostSecondaryPercent: 10,
      boostExtraMainPercent: 10,
      boostExtraSecondaryPercent: 5,
      boostQuantityPercent: 5,
      boostPairPercent: 15,
      boostTriplePercent: 40,
      boostQuadPercent: 60,
      boostQuintPercent: 75,
      boostMixedPairPercent: 15,
      boostMaxPercent: 300,
    })
    expect(limits.boostMaxPercent).toEqual({ min: 0, max: 1000 })
  })
})

it('REQ-362: no combate, a Técnica devolve mão, Vigor e boostableCards, no mesmo turno (FEAT-56)', async () => {
  const ids = await turn()
  const { combatUpdates, ...after } = partyActionResponseSchema.parse(
    await requestJson('POST', `${path}/actions`, {
      type: 'useClassTechnique',
      ...ids,
      playerClass: 'warrior',
      discardCopyIds: ['f1', 'f2'],
    }),
  )
  expect(combatUpdates).toEqual([])
  expect(after.combat?.turn.id).toBe(ids.turnId)
  expect(after.combat?.attackTargetIds).toEqual(['wolf-1'])
  const copies = after.combat!.boostableCards.map(({ copyId }) => copyId)
  expect(copies).not.toContain('f1')
  expect(copies).toContain('h8')
  expect(after.members[0]!.player.classTechniques[0]!.available).toBe(false)
})

it('REQ-361: o alvo que impede o Reforço recusa a prévia e o ataque com cartas (FEAT-59)', async () => {
  const forbidden = '/parties/party-combat-boost-forbidden'
  const party = partySchema.parse(await requestJson('GET', forbidden))
  expect(party.combat!.boostTargetIds).toEqual(['wolf-1'])
  // Sem o campo (backend anterior), a leitura não falha.
  expect(
    combatStateSchema.parse({ ...party.combat, boostTargetIds: undefined })
      .boostTargetIds,
  ).toBeUndefined()
  const body = {
    combatId: party.combat!.id,
    turnId: party.combat!.turn.id,
    targetId: 'wolf-2',
    boostCopyIds: ['f1'],
  }
  const refusal = { details: { reason: 'boostForbidden' } }
  await expect(
    requestJson('POST', `${forbidden}/combat/attack-boost-preview`, body),
  ).rejects.toMatchObject(refusal)
  await expect(
    requestJson('POST', `${forbidden}/actions`, {
      type: 'combatAttack',
      ...body,
    }),
  ).rejects.toMatchObject(refusal)
  expect(actionNotAllowedDetailsSchema.safeParse(refusal.details).success).toBe(
    true,
  )
})
