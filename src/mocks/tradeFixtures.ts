import { HttpResponse } from 'msw'
import { z } from 'zod'
import {
  partySchema,
  type DomainEvent,
  type Party,
  type PartyActionResponse,
  type PartySessionResponse,
} from '../api/parties'
import {
  tradeActionSchema,
  type PendingTrade,
  type TradeMemberOptions,
  type TradeReference,
  type TradeResolution,
  type TradeSide,
  type TradeSideView,
} from '../api/trade'
import { combatFixture } from './combatFixtures'
import { partyWithHelpersFixture } from './partyFixtures'

const campaign = partyWithHelpersFixture(2)
const [human, helper, secondHelper] = campaign.members
const standard = {
  refinement: 0,
  enchantments: [],
  primaryModifierIndex: 0,
  realigned: false,
  repairMarks: 0,
  broken: false,
}
const modified = { ...standard, refinement: 2, repairMarks: 1, broken: true }
const sword = { cardId: 'fixture.short-sword', quantity: 1 }

const scenarios = [
  'accept',
  'capacity',
  'decline',
  'pauses',
  'recovery',
  'revalidation',
  'historical',
  'ai-accept',
  'ai-decline',
  'combat',
  'choice',
  'ai-turn',
  'blocked-zone',
  'no-target',
] as const
type Scenario = (typeof scenarios)[number]
type Receipt = { body: string; response: PartyActionResponse }
type State = {
  kind: Scenario
  party: Party
  actions: Map<string, Receipt>
  sessions: Map<string, PartySessionResponse>
  checkpoint?: { key: string; receipt: Receipt }
}
const states = new Map<unknown, State>()
const actionSchema = z.union([
  tradeActionSchema,
  z.strictObject({ type: z.literal('endTurn') }),
])

function offer(number: number): PendingTrade {
  return {
    id: 'fixture.trade-offer-' + number,
    initiatorMemberId: number === 1 ? helper.id : secondHelper.id,
    inviteeMemberId: human.id,
    offered: { gold: 2, items: [] },
    requested: { gold: 1, items: [] },
    availableActions: ['respondToTrade'],
    decisionDeadlineAt: null,
  }
}

function options({ id, player }: Party['members'][number]): TradeMemberOptions {
  return {
    memberId: id,
    gold: player.gold,
    items: [
      ...player.inventory.map(({ quantity, ...item }, slotIndex) => ({
        ...item,
        space: 'inventory' as const,
        copies: quantity,
        slotIndex,
      })),
      ...(player.mount?.inventory ?? []).map(
        ({ quantity, ...item }, slotIndex) => ({
          ...item,
          space: 'mountInventory' as const,
          copies: quantity,
          slotIndex,
        }),
      ),
      ...player.tcgFolder.map((item) => ({
        ...item,
        space: 'tcgFolder' as const,
      })),
      ...(player.mount?.tcgFolder ?? []).map((item) => ({
        ...item,
        space: 'mountTcgFolder' as const,
      })),
      ...player.completionItems.map(({ cardId, quantity }) => ({
        cardId,
        copies: quantity,
        space: 'completionItems' as const,
      })),
    ],
  }
}

function project(party: Party, enabled: boolean): Party {
  const actions = party.pendingTrade
    ? party.pendingTrade.availableActions
    : enabled
      ? (['negotiate', 'endTurn'] as const)
      : (['endTurn'] as const)
  return {
    ...party,
    availableActions: [...actions],
    tradeOptions: enabled
      ? {
          initiator: options(party.members[0]),
          targets: party.members
            .slice(1)
            .filter(
              (member) =>
                member.player.zoneId === party.members[0].player.zoneId,
            )
            .map(options),
        }
      : null,
    members: party.members.map((member) => ({
      ...member,
      player: {
        ...member.player,
        availableActions: member.kind === 'human' ? [...actions] : [],
      },
    })),
  }
}

export function resetTradeScenarios() {
  states.clear()
  for (const kind of scenarios) {
    const id = 'fixture.trade-' + kind
    const pendingTrade =
      kind === 'recovery' || kind === 'revalidation' ? offer(1) : null
    const members = campaign.members.map((member) => ({
      ...member,
      player: {
        ...member.player,
        zoneId:
          kind === 'blocked-zone' ||
          (kind === 'no-target' && member.kind === 'aiHelper')
            ? 'fixture.stone-bend'
            : member.player.zoneId,
        gold: 5,
        tcgFolder:
          kind === 'capacity' && member.id === helper.id
            ? [{ cardId: 'fixture.strength-basic', copies: 1 }]
            : [],
        tcgFolderCapacity:
          kind === 'capacity' ? 1 : member.player.tcgFolderCapacity,
        purseCapacity: kind === 'capacity' && member.id === helper.id ? 9 : 10,
        inventoryCapacity:
          kind === 'capacity' ? 1 : member.player.inventoryCapacity,
        inventory: [{ ...sword, equipmentState: standard }],
        mount: {
          cardId: 'fixture.war-pony',
          inventory: [{ ...sword, equipmentState: modified }],
          inventoryCapacity: kind === 'capacity' ? 1 : 3,
          tcgFolder:
            member.id === human.id
              ? [{ cardId: 'fixture.strength-basic', copies: 2 }]
              : [],
          tcgFolderCapacity: 8,
        },
      },
    }))
    let party: Party = {
      ...campaign,
      id,
      status: 'inSession',
      revision: kind === 'historical' ? 2 : 1,
      members,
      pendingTrade,
      combat: kind === 'combat' ? combatFixture : null,
      turn: {
        round: 1,
        actionPoints: 0,
        memberId: pendingTrade || kind === 'ai-turn' ? helper.id : human.id,
      },
    }
    const enabled =
      kind === 'accept' ||
      kind === 'capacity' ||
      kind === 'decline' ||
      kind === 'pauses' ||
      kind === 'historical'
    party = project(party, enabled)
    const actions = new Map<string, Receipt>()
    if (kind === 'historical') {
      actions.set('00000000-0000-4000-8000-000000000001', {
        body: JSON.stringify({ type: 'endTurn' }),
        response: {
          ...campaign,
          id,
          status: 'inSession',
          revision: 1,
          domainEvents: [],
          combatUpdates: [],
        },
      })
    }
    states.set(id, { kind, party, actions, sessions: new Map() })
  }
}
resetTradeScenarios()

export function tradeParty(id: unknown) {
  return states.get(id)?.party
}

function error(status: number, code: string, details?: object) {
  return HttpResponse.json(
    { error: { code, message: 'Ação de negociação recusada.', details } },
    { status },
  )
}

function invalidKey() {
  return error(400, 'ACTION_INVALID', {
    fields: [{ field: 'Idempotency-Key', reason: 'invalidIdempotencyKey' }],
  })
}

function unavailable(reason: string, details?: object) {
  return error(409, 'ACTION_NOT_ALLOWED', { reason, ...details })
}

function reference({
  id,
  initiatorMemberId,
  inviteeMemberId,
}: PendingTrade): TradeReference {
  return { tradeId: id, initiatorMemberId, inviteeMemberId }
}

function event(
  party: Party,
  ref: TradeReference | TradeResolution,
): DomainEvent {
  const header = {
    id: ref.tradeId + ('outcome' in ref ? '-resolved' : '-opened'),
    memberId: ref.initiatorMemberId,
    round: party.turn.round,
    dimensionId: party.dimension.dimensionCardId,
  }
  return 'outcome' in ref
    ? { ...header, type: 'tradeResolved', payload: ref }
    : { ...header, type: 'tradeOpened', payload: ref }
}

function commit(state: State, key: string, receipt: Receipt) {
  state.party = partySchema.parse(receipt.response)
  state.actions.set(key, receipt)
  state.checkpoint = undefined
  return receipt.response
}

export function tradeSession(id: unknown, key: string | null) {
  const state = states.get(id)
  if (!state) return
  if (key !== null && !z.uuid().safeParse(key).success) return invalidKey()
  const old = key ? state.sessions.get(key) : undefined
  if (old) return HttpResponse.json(old)
  const checkpoint = state.checkpoint
  const recovered =
    checkpoint && commit(state, checkpoint.key, checkpoint.receipt)
  const session = {
    ...state.party,
    domainEvents: recovered?.domainEvents ?? [],
  }
  if (key) state.sessions.set(key, session)
  return HttpResponse.json(session)
}

function select(
  side: TradeSide,
  assets: TradeMemberOptions,
): TradeSideView | undefined {
  if (side.gold > assets.gold) return
  const items: TradeSideView['items'] = []
  for (const item of side.items) {
    const source = assets.items.find(
      (candidate) =>
        candidate.space === item.space &&
        candidate.cardId === item.cardId &&
        (!('slotIndex' in item) ||
          ('slotIndex' in candidate && candidate.slotIndex === item.slotIndex)),
    )
    if (!source || item.copies > source.copies) return
    items.push({ ...source, copies: item.copies })
  }
  return { gold: side.gold, items }
}

// The scenarios use individual equipment copies and stackable folder entries.
function exchange(
  member: Party['members'][number],
  outgoing: TradeSideView,
  incoming: TradeSideView,
) {
  const player = structuredClone(member.player)
  player.gold += incoming.gold - outgoing.gold
  const inventory = (space: 'inventory' | 'mountInventory') =>
    space === 'inventory' ? player.inventory : player.mount?.inventory
  const folder = (space: 'tcgFolder' | 'mountTcgFolder' | 'completionItems') =>
    space === 'tcgFolder' ? player.tcgFolder : player.mount?.tcgFolder
  for (const item of outgoing.items) {
    if ('slotIndex' in item) {
      const slot = inventory(item.space)?.[item.slotIndex]
      if (slot) slot.quantity -= item.copies
    } else if (item.space === 'completionItems') {
      const entry = player.completionItems.find(
        (entry) => entry.cardId === item.cardId,
      )
      if (entry) entry.quantity -= item.copies
    } else {
      const entry = folder(item.space)?.find(
        (entry) => entry.cardId === item.cardId,
      )
      if (entry) entry.copies -= item.copies
    }
  }
  player.inventory = player.inventory.filter((slot) => slot.quantity > 0)
  if (player.mount)
    player.mount.inventory = player.mount.inventory.filter(
      (slot) => slot.quantity > 0,
    )
  const incomingItems = [
    ...incoming.items.filter((item) => 'slotIndex' in item),
    ...incoming.items.filter((item) => !('slotIndex' in item)),
  ]
  for (const item of incomingItems) {
    if ('slotIndex' in item) {
      const target =
        player.inventory.length < player.inventoryCapacity
          ? player.inventory
          : player.mount?.inventory
      if (
        !target ||
        (target === player.mount?.inventory &&
          target.length >= player.mount.inventoryCapacity)
      )
        return { cause: 'inventoryFull' } as const
      target.push({
        cardId: item.cardId,
        quantity: item.copies,
        equipmentState: item.equipmentState,
      })
    } else if (item.space === 'completionItems') {
      const entry = player.completionItems.find(
        (entry) => entry.cardId === item.cardId,
      )
      if (entry) entry.quantity += item.copies
      else
        player.completionItems.push({
          cardId: item.cardId,
          quantity: item.copies,
        })
    } else {
      const primaryCount = player.tcgFolder.reduce(
        (sum, entry) => sum + entry.copies,
        0,
      )
      const target =
        primaryCount + item.copies <= player.tcgFolderCapacity
          ? player.tcgFolder
          : player.mount?.tcgFolder
      if (
        !target ||
        (target === player.mount?.tcgFolder &&
          target.reduce((sum, entry) => sum + entry.copies, 0) + item.copies >
            player.mount.tcgFolderCapacity)
      )
        return { cause: 'tcgFolderFull' } as const
      const entry = target.find((entry) => entry.cardId === item.cardId)
      if (entry) entry.copies += item.copies
      else target.push({ cardId: item.cardId, copies: item.copies })
    }
  }
  if (player.gold > player.purseCapacity) return { cause: 'purseFull' } as const
  player.tcgFolder = player.tcgFolder.filter((entry) => entry.copies > 0)
  player.completionItems = player.completionItems.filter(
    (entry) => entry.quantity > 0,
  )
  if (player.mount)
    player.mount.tcgFolder = player.mount.tcgFolder.filter(
      (entry) => entry.copies > 0,
    )
  return { member: { ...member, player } } as const
}

export function tradeAction(id: unknown, body: unknown, key: string | null) {
  const state = states.get(id)
  if (!state) return
  if (!key || !z.uuid().safeParse(key).success) return invalidKey()
  const parsed = actionSchema.safeParse(body)
  if (!parsed.success) return error(400, 'ACTION_INVALID')
  const action = parsed.data
  const signature = JSON.stringify(action)
  const existing = state.actions.get(key)
  const checkpoint = state.checkpoint
  if (existing || checkpoint?.key === key) {
    const receipt = existing ?? checkpoint!.receipt
    if (signature !== receipt.body)
      return error(409, 'ACTION_IDEMPOTENCY_CONFLICT')
    return HttpResponse.json(
      existing ? receipt.response : commit(state, key, receipt),
    )
  }
  if (checkpoint) return error(409, 'ACTION_ADVANCE_PENDING')

  const { party, kind } = state
  const current = party.pendingTrade
  let next = current
  let members = party.members
  let tradeResult: TradeResolution | undefined
  const domainEvents: DomainEvent[] = []
  if (action.type === 'endTurn') {
    if (current || kind === 'choice') return unavailable('choicePending')
    if (kind === 'pauses' && party.revision === 1) {
      next = offer(1)
      domainEvents.push(event(party, reference(next)))
    }
    if (
      party.revision === 1 &&
      (kind === 'ai-accept' || kind === 'ai-decline')
    ) {
      const ref = {
        tradeId: 'fixture.trade-between-helpers-' + party.revision,
        initiatorMemberId: helper.id,
        inviteeMemberId: secondHelper.id,
      }
      const accepted = kind === 'ai-accept'
      domainEvents.push(
        event(party, ref),
        event(party, { ...ref, outcome: accepted ? 'accepted' : 'declined' }),
      )
      if (accepted)
        members = members.map((member) => ({
          ...member,
          player: {
            ...member.player,
            gold:
              member.player.gold +
              (member.id === helper.id
                ? -2
                : member.id === secondHelper.id
                  ? 2
                  : 0),
          },
        }))
    }
  } else if (action.type === 'negotiate') {
    if (kind === 'combat') return unavailable('combatInProgress')
    if (current || kind === 'choice') return unavailable('choicePending')
    if (party.turn.memberId !== human.id) return unavailable('notYourTurn')
    if (party.revision !== action.expectedRevision)
      return unavailable('staleTradeRevision')
    if (kind === 'blocked-zone') return unavailable('zoneActionUnavailable')
    const target = party.tradeOptions?.targets.find(
      (member) => member.memberId === action.inviteeMemberId,
    )
    if (!target) return unavailable('tradeTargetUnavailable')
    const initiator = party.tradeOptions!.initiator
    const offered = select(action.offered, initiator)
    const requested = select(action.requested, target)
    if (!offered || !requested)
      return unavailable('tradeOfferUnavailable', {
        memberId: offered ? target.memberId : initiator.memberId,
        cause: 'assetUnavailable',
      })
    const accepted = kind !== 'decline'
    const sender = exchange(members[0], offered, requested)
    const recipient = members.find((member) => member.id === target.memberId)!
    const receiver = exchange(recipient, requested, offered)
    if (sender.cause || receiver.cause)
      return unavailable('tradeOfferUnavailable', {
        memberId: sender.cause ? initiator.memberId : target.memberId,
        cause: sender.cause ?? receiver.cause,
      })
    if (accepted && sender.member && receiver.member) {
      const replacements = new Map(
        [sender.member, receiver.member].map((member) => [member.id, member]),
      )
      members = members.map((member) => replacements.get(member.id) ?? member)
    }
    tradeResult = {
      tradeId: 'fixture.trade-human-' + party.revision,
      initiatorMemberId: human.id,
      inviteeMemberId: target.memberId,
      outcome: accepted ? 'accepted' : 'declined',
    }
  } else {
    if (!current || action.tradeId !== current.id)
      return unavailable('staleTrade')
    if (action.type === 'cancelTrade') return unavailable('choicePending')
    if (action.accept && kind === 'revalidation')
      return unavailable('tradeOfferUnavailable', {
        memberId: human.id,
        cause: 'purseFull',
      })
    if (action.accept)
      members = members.map((member) => ({
        ...member,
        player: {
          ...member.player,
          gold:
            member.player.gold +
            (member.id === current.initiatorMemberId
              ? -1
              : member.id === human.id
                ? 1
                : 0),
        },
      }))
    tradeResult = {
      ...reference(current),
      outcome: action.accept ? 'accepted' : 'declined',
    }
    next =
      current.id === offer(1).id && (kind === 'pauses' || kind === 'recovery')
        ? offer(2)
        : null
    domainEvents.push(event(party, tradeResult))
    if (next) domainEvents.push(event(party, reference(next)))
  }
  const turn = { ...party.turn, memberId: next?.initiatorMemberId ?? human.id }
  const updated = project(
    {
      ...party,
      turn,
      members,
      pendingTrade: next,
      revision: party.revision! + 1,
    },
    !next &&
      (party.tradeOptions != null ||
        kind === 'pauses' ||
        kind === 'recovery' ||
        kind === 'revalidation'),
  )
  const response = {
    ...updated,
    combatUpdates: [],
    domainEvents,
    ...(tradeResult && { tradeResult }),
  }
  const receipt = { body: signature, response }
  if (kind === 'recovery' && current?.id === offer(1).id) {
    state.checkpoint = { key, receipt }
    return HttpResponse.error()
  }
  return HttpResponse.json(commit(state, key, receipt))
}
