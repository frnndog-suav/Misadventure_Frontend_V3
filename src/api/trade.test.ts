import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { handlers } from '../mocks/handlers'
import { resetTradeScenarios } from '../mocks/tradeFixtures'
import { requestJson } from './http'
import type { TradeAction } from './trade'
import { partyWithHelpersFixture } from '../mocks/partyFixtures'
import {
  actionNotAllowedDetailsSchema,
  getParty,
  takePartyAction,
  partyActionResponseSchema,
  partySessionResponseSchema,
} from './parties'

const campaign = partyWithHelpersFixture(2)
const [human, helper] = campaign.members
const reference = {
  tradeId: 'trade-1',
  initiatorMemberId: helper.id,
  inviteeMemberId: human.id,
}
const result = { ...reference, outcome: 'accepted' }
const side = { gold: 1, items: [] }
const pendingTrade = {
  id: 'trade-2',
  initiatorMemberId: helper.id,
  inviteeMemberId: human.id,
  offered: side,
  requested: { gold: 0, items: [] },
  decisionDeadlineAt: null,
  availableActions: ['respondToTrade'],
}
const receipt = {
  ...campaign,
  revision: 2,
  domainEvents: [],
  combatUpdates: [],
}

it('REQ-120 and REQ-121 preserve negotiation options and indexed equipment', () => {
  const tradeOptions = {
    initiator: {
      memberId: human.id,
      gold: 4,
      items: [
        {
          space: 'mountInventory',
          slotIndex: 0,
          copies: 1,
          cardId: 'fixture.short-sword',
          equipmentState: {
            refinement: 0,
            enchantments: [],
            repairMarks: 0,
            broken: false,
          },
        },
      ],
    },
    targets: [{ ...side, memberId: helper.id }],
  }
  expect(
    partyActionResponseSchema.parse({
      ...receipt,
      members: campaign.members.map((member) => ({
        ...member,
        player: { ...member.player, availableActions: ['negotiate'] },
      })),
      turn: { ...campaign.turn, actionPoints: 0 },
      tradeOptions,
      pendingTrade: null,
    }),
  ).toMatchObject({ tradeOptions, pendingTrade: null })
})

it('REQ-122 preserves the member and cause of an unavailable trade', () => {
  const details = {
    reason: 'tradeOfferUnavailable',
    memberId: helper.id,
    cause: 'purseFull',
  }
  expect(actionNotAllowedDetailsSchema.parse(details)).toEqual(details)
  expect(
    actionNotAllowedDetailsSchema.safeParse({ reason: details.reason }).success,
  ).toBe(false)
})

it('REQ-123 preserves the resolved offer and the next pending offer independently', () => {
  const response = {
    ...receipt,
    tradeOptions: null,
    pendingTrade,
    tradeResult: result,
  }
  expect(partyActionResponseSchema.parse(response)).toMatchObject({
    tradeResult: result,
    pendingTrade,
  })
  expect(partySessionResponseSchema.parse(response)).toMatchObject({
    pendingTrade,
  })
  expect(partySessionResponseSchema.parse(response)).not.toHaveProperty(
    'tradeResult',
  )
})

it('REQ-124 preserves events and omissions in historical receipts', () => {
  const header = { memberId: helper.id, dimensionId: 'dimension', round: 1 }
  const domainEvents = [
    { ...header, id: 'open', type: 'tradeOpened', payload: reference },
    { ...header, id: 'resolve', type: 'tradeResolved', payload: result },
  ]
  expect(
    partyActionResponseSchema.parse({ ...receipt, domainEvents }).domainEvents,
  ).toEqual(domainEvents)
  const historical = partyActionResponseSchema.parse(receipt)
  expect(historical).not.toHaveProperty('pendingTrade')
  expect(historical).not.toHaveProperty('tradeOptions')
  expect(historical).not.toHaveProperty('tradeResult')
})

const server = setupServer(...handlers)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
beforeEach(resetTradeScenarios)
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

const send = (
  id: string,
  action: TradeAction | { type: 'endTurn' },
  idempotencyKey = crypto.randomUUID(),
) => takePartyAction(id, { ...action, idempotencyKey })
const session = async (id: string, key = crypto.randomUUID()) =>
  partySessionResponseSchema.parse(
    await requestJson('POST', '/parties/' + id + '/session', undefined, {
      'Idempotency-Key': key,
    }),
  )

it.each(['accept', 'decline'] as const)(
  'REQ-120 to REQ-122 send a bilateral offer with 0 AP (%s)',
  async (kind) => {
    const id = 'fixture.trade-' + kind
    const party = await getParty(id)
    expect(party.availableActions).toContain('negotiate')
    expect(party.turn.actionPoints).toBe(0)
    const target = party.tradeOptions!.targets[0]
    const projected = target.items.find(
      (item) => item.space === 'mountInventory',
    )
    if (!projected || !('slotIndex' in projected))
      throw new Error('Expected mount inventory item')
    const { equipmentState, ...item } = projected
    expect(equipmentState).toMatchObject({ refinement: 2, broken: true })
    const action = {
      type: 'negotiate',
      inviteeMemberId: target.memberId,
      expectedRevision: party.revision!,
      offered: { gold: 2, items: [] },
      requested: { gold: 0, items: [item] },
    } satisfies TradeAction
    const key = crypto.randomUUID()
    const response = await send(id, action, key)
    expect(response).toMatchObject({
      tradeResult: { outcome: kind === 'accept' ? 'accepted' : 'declined' },
      pendingTrade: null,
      turn: party.turn,
    })
    expect(response.members[0].player.gold).toBe(kind === 'accept' ? 3 : 5)
    if (kind === 'accept')
      expect(response.members[0].player.inventory[1].equipmentState).toEqual(
        equipmentState,
      )
    else expect(response.members).toEqual(party.members)
    expect(await send(id, action, key)).toEqual(response)
    await expect(send(id, action)).rejects.toMatchObject({
      reason: 'staleTradeRevision',
    })
  },
)

it.each([
  ['combat', 'combatInProgress'],
  ['choice', 'choicePending'],
  ['ai-turn', 'notYourTurn'],
  ['blocked-zone', 'zoneActionUnavailable'],
  ['no-target', 'tradeTargetUnavailable'],
])(
  'REQ-120 projects the blocked trade and preserves its reason (%s)',
  async (kind, reason) => {
    const id = 'fixture.trade-' + kind
    const party = await getParty(id)
    expect(party.availableActions).not.toContain('negotiate')
    expect(party.tradeOptions).toBeNull()
    await expect(
      send(id, {
        type: 'negotiate',
        inviteeMemberId: helper.id,
        expectedRevision: party.revision!,
        offered: side,
        requested: { gold: 0, items: [] },
      }),
    ).rejects.toMatchObject({ reason })
  },
)

it('REQ-121 rejects invalid quantities, duplicate origins, empty offers and projected-only fields', async () => {
  const id = 'fixture.trade-accept'
  const item = {
    space: 'inventory',
    slotIndex: 0,
    cardId: 'fixture.short-sword',
    copies: 1,
  }
  const action = {
    type: 'negotiate',
    inviteeMemberId: helper.id,
    expectedRevision: 1,
    requested: { gold: 0, items: [] },
  }
  for (const offered of [
    { gold: 0, items: [] },
    { gold: Number.MAX_SAFE_INTEGER + 1, items: [] },
    { gold: 0, items: [{ ...item, copies: 0 }] },
    { gold: 0, items: [item, { ...item, cardId: 'another' }] },
    { gold: 0, items: [{ ...item, equipmentState: {} }] },
  ]) {
    await expect(
      requestJson(
        'POST',
        '/parties/' + id + '/actions',
        { ...action, offered },
        {
          'Idempotency-Key': crypto.randomUUID(),
        },
      ),
    ).rejects.toMatchObject({ status: 400, code: 'ACTION_INVALID' })
  }
})

it('REQ-122 preserves both inventories on overflow and exchanges equipment at the exact limit', async () => {
  const id = 'fixture.trade-capacity'
  const party = await getParty(id)
  const base = {
    type: 'negotiate',
    inviteeMemberId: helper.id,
    expectedRevision: party.revision!,
    offered: {
      gold: 4,
      items: [
        {
          space: 'mountTcgFolder',
          cardId: 'fixture.strength-basic',
          copies: 1,
        },
        {
          space: 'inventory',
          cardId: 'fixture.short-sword',
          slotIndex: 0,
          copies: 1,
        },
      ],
    },
    requested: {
      gold: 0,
      items: [
        {
          space: 'inventory',
          cardId: 'fixture.short-sword',
          slotIndex: 0,
          copies: 1,
        },
      ],
    },
  } satisfies TradeAction
  await expect(
    send(id, { ...base, offered: { ...base.offered, gold: 5 } }),
  ).rejects.toMatchObject({
    reason: 'tradeOfferUnavailable',
    memberId: helper.id,
    cause: 'purseFull',
  })
  expect(await getParty(id)).toEqual(party)
  const accepted = await send(id, base)
  expect(accepted.members[1].player.gold).toBe(9)
  expect(accepted.members[1].player.mount?.tcgFolder).toEqual([
    { cardId: 'fixture.strength-basic', copies: 1 },
  ])
  expect(accepted.members[1].player.inventory[0].equipmentState).toEqual(
    party.members[0].player.inventory[0].equipmentState,
  )
})

it('REQ-123 and REQ-124 reload consecutive pauses and replay each receipt', async () => {
  const id = 'fixture.trade-pauses'
  const initialKey = crypto.randomUUID()
  const first = await send(id, { type: 'endTurn' }, initialKey)
  const pending = first.pendingTrade!
  const sessionKey = crypto.randomUUID()
  const reopened = await session(id, sessionKey)
  expect(reopened.pendingTrade).toEqual(pending)
  expect((await getParty(id)).pendingTrade).toEqual(pending)
  expect(pending.availableActions).toEqual(['respondToTrade'])
  expect(pending.decisionDeadlineAt).toBeNull()
  await expect(
    send(id, { type: 'cancelTrade', tradeId: pending.id }),
  ).rejects.toMatchObject({ reason: 'choicePending' })
  const answer = {
    type: 'respondToTrade',
    tradeId: pending.id,
    accept: true,
  } as const
  const answerKey = crypto.randomUUID()
  const second = await send(id, answer, answerKey)
  expect(second.tradeResult).toMatchObject({
    tradeId: pending.id,
    outcome: 'accepted',
  })
  expect(second.pendingTrade?.id).not.toBe(pending.id)
  expect(
    second.domainEvents?.map((event) => [
      event.type,
      event.memberId,
      event.round,
    ]),
  ).toEqual([
    ['tradeResolved', pending.initiatorMemberId, first.turn.round],
    ['tradeOpened', second.pendingTrade!.initiatorMemberId, first.turn.round],
  ])
  await expect(
    send(id, { type: 'cancelTrade', tradeId: pending.id }),
  ).rejects.toMatchObject({ reason: 'staleTrade' })
  await expect(
    send(id, { ...answer, accept: false }, answerKey),
  ).rejects.toMatchObject({ code: 'ACTION_IDEMPOTENCY_CONFLICT' })
  expect(await send(id, answer, answerKey)).toEqual(second)
  expect(await send(id, { type: 'endTurn' }, initialKey)).toEqual(first)
  expect(await session(id, sessionKey)).toEqual(reopened)
  expect((await session(id)).pendingTrade).toEqual(second.pendingTrade)
})

it('REQ-123 preserves the offer after a rejected acceptance and permits declining it', async () => {
  const id = 'fixture.trade-revalidation'
  const party = await getParty(id)
  const action = {
    type: 'respondToTrade',
    tradeId: party.pendingTrade!.id,
    accept: true,
  } as const
  await expect(send(id, action)).rejects.toMatchObject({
    reason: 'tradeOfferUnavailable',
    memberId: human.id,
    cause: 'purseFull',
  })
  expect(await getParty(id)).toEqual(party)
  const declined = await send(id, { ...action, accept: false })
  expect(declined.tradeResult?.outcome).toBe('declined')
  expect(declined.pendingTrade).toBeNull()
  expect(declined.members.map((member) => member.player.gold)).toEqual(
    party.members.map((member) => member.player.gold),
  )
})

it.each(['session', 'action'] as const)(
  'REQ-124 recovers a checkpoint through %s without consuming twice',
  async (route) => {
    const id = 'fixture.trade-recovery'
    const party = await getParty(id)
    const action = {
      type: 'respondToTrade',
      tradeId: party.pendingTrade!.id,
      accept: true,
    } as const
    const key = crypto.randomUUID()
    await expect(send(id, action, key)).rejects.toBeInstanceOf(TypeError)
    await expect(send(id, action)).rejects.toMatchObject({
      code: 'ACTION_ADVANCE_PENDING',
    })
    const opened = route === 'session' ? await session(id) : undefined
    const recovered = await send(id, action, key)
    if (opened) {
      expect(opened).not.toHaveProperty('tradeResult')
      expect(opened.domainEvents).toEqual(recovered.domainEvents)
    }
    expect(recovered.revision).toBe(party.revision! + 1)
    expect(recovered.members[0].player.gold).toBe(
      party.members[0].player.gold + 1,
    )
    expect(await send(id, action, key)).toEqual(recovered)
    await expect(send(id, action)).rejects.toMatchObject({
      reason: 'staleTrade',
    })
  },
)

it.each(['accepted', 'declined'] as const)(
  'REQ-124 replays ordered AI trade events (%s)',
  async (outcome) => {
    const id =
      outcome === 'accepted'
        ? 'fixture.trade-ai-accept'
        : 'fixture.trade-ai-decline'
    const key = crypto.randomUUID()
    const response = await send(id, { type: 'endTurn' }, key)
    expect(response).not.toHaveProperty('tradeResult')
    expect(response.domainEvents).toMatchObject([
      { type: 'tradeOpened', memberId: helper.id },
      { type: 'tradeResolved', memberId: helper.id, payload: { outcome } },
    ])
    expect(await send(id, { type: 'endTurn' }, key)).toEqual(response)
  },
)

it('REQ-124 loads an old save projection and recovers a receipt with omitted trade fields', async () => {
  const id = 'fixture.trade-historical'
  const projected = await getParty(id)
  expect(projected.tradeOptions).toBeTruthy()
  expect(projected.pendingTrade).toBeNull()
  const old = await send(
    id,
    { type: 'endTurn' },
    '00000000-0000-4000-8000-000000000001',
  )
  expect(old).not.toHaveProperty('pendingTrade')
  expect(old).not.toHaveProperty('tradeOptions')
  expect(old.revision).toBeLessThan(projected.revision!)
  expect(await getParty(id)).toEqual(projected)
})
