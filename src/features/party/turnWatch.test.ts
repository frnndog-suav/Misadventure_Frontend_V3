import { expect, it } from 'vitest'
import type { DomainEvent, Party } from '../../api/parties'
import {
  helperPresentation,
  helperPresentationId,
} from '../../mocks/helperPresentationFixtures'
import {
  noticeText,
  skippedSummary,
  watchedParty,
  watchSteps,
} from './turnWatch'

const name = (id: string) => id.toUpperCase()
const { party, domainEvents } = helperPresentation(1)
const [host, helper] = party.members
const at = {
  memberId: 'a',
  round: 1,
  dimensionId: party.dimension.dimensionCardId,
}
const make = (list: { type: string; payload: unknown }[], memberId = 'a') =>
  list.map((entry, i) => ({
    ...at,
    memberId,
    id: `${memberId}-${i}`,
    ...entry,
  })) as DomainEvent[]
const texts = (events: DomainEvent[], hostId = 'h') =>
  watchSteps(events, hostId).flatMap(({ notice }) =>
    notice ? [`${name(notice.subjectId)} ${noticeText(notice, name)}`] : [],
  )
const combat = (update: object) => ({
  type: 'combatUpdated',
  payload: { combatUpdateIndex: 0, update: { combatId: 'c', ...update } },
})

it('REQ-107: dois avisos por evento e por combate, sem carta, golpe nem desfecho detalhado', () => {
  expect(party.id).toBe(helperPresentationId)
  const steps = watchSteps(domainEvents, host.id)
  expect(steps.map(({ notice }) => notice?.did)).toEqual([
    undefined,
    undefined,
    'iniciou um evento aleatório',
    'não conseguiu resolver o evento aleatório',
    'iniciou um combate',
    'venceu o combate',
  ])
})

it.each([
  ['marketVisited', { zoneId: 'z' }, 'A entrou no mercado'],
  ['blacksmithVisited', { zoneId: 'z' }, 'A entrou no ferreiro'],
  ['recovered', { zoneId: 'z', healed: true }, 'A recuperou vida'],
  ['recovered', { zoneId: 'z', healed: false }, 'A usou Recuperar'],
])('REQ-107: %s %j → %s (FEAT-58)', (type, payload, text) => {
  expect(texts(make([{ type, payload }]))).toEqual([text])
})

it('REQ-107: negociação só avisa quando é entre os outros', () => {
  const trade = (to: string) =>
    make([
      {
        type: 'tradeOpened',
        payload: { tradeId: 't', initiatorMemberId: 'a', inviteeMemberId: to },
      },
      {
        type: 'tradeResolved',
        payload: {
          tradeId: 't',
          initiatorMemberId: 'a',
          inviteeMemberId: to,
          outcome: 'declined',
        },
      },
    ])
  expect(texts(trade('b'))).toEqual([
    'A abriu uma oferta para B',
    'B recusou a oferta de A',
  ])
  expect(texts(trade('h'))).toEqual([])
})

it('REQ-107: o evento que vira combate deixa só o par do combate, e o combate do próprio jogador não avisa', () => {
  const events = make([
    { type: 'randomEventStarted', payload: { encounterId: 'e', zoneId: 'z' } },
    combat({
      type: 'combatStarted',
      participants: [{ type: 'player', id: 'a' }],
    }),
    combat({
      type: 'combatEnded',
      result: { memberId: 'a', resolution: 'escaped' },
    }),
  ])
  expect(texts(events)).toEqual([
    'A iniciou um combate',
    'A saiu do combate sem vencer',
  ])
  const joined = make([
    combat({
      type: 'combatStarted',
      participants: [{ type: 'player', id: 'h' }],
    }),
    combat({
      type: 'combatEnded',
      result: { memberId: 'a', resolution: 'defeat' },
    }),
  ])
  expect(texts(joined)).toEqual([])
  // Nem a vez do próprio jogador.
  expect(watchSteps(events, 'a')).toEqual([])
})

it('REQ-107: a moeda passa por cada zona e as outras ficam onde estavam', () => {
  const zones = party.dimension.map.zones.map(({ zoneId }) => zoneId)
  const [from, middle, to] = zones
  const events = [
    ...make(
      [
        { type: 'turnStarted', payload: { zoneId: from, actionPoints: 3 } },
        {
          type: 'moved',
          payload: { fromZoneId: from, traversedZoneIds: [middle, to] },
        },
      ],
      host.id,
    ),
    ...make(
      [
        { type: 'turnStarted', payload: { zoneId: middle, actionPoints: 2 } },
        {
          type: 'moved',
          payload: { fromZoneId: middle, traversedZoneIds: [to] },
        },
      ],
      helper.id,
    ),
  ]
  const steps = watchSteps(events, 'ninguem')
  const final: Party = {
    ...party,
    members: party.members.map((m) => ({
      ...m,
      player: { ...m.player, zoneId: to! },
    })),
  }
  const seen = steps.map((_, i) => {
    const watched = watchedParty(final, undefined, events, steps, i)
    return watched.members.map(({ player }) => player.zoneId)
  })
  expect(seen).toEqual([
    [from, middle],
    [middle, middle],
    [to, middle],
    [to, middle],
    [to, to],
  ])
})

it('REQ-107: assiste sobre o estado de antes, sem ações nem encontro, e só na mesma dimensão', () => {
  const steps = watchSteps(domainEvents, host.id)
  const before: Party = {
    ...party,
    members: party.members.map((m) => ({
      ...m,
      player: { ...m.player, health: 1 },
    })),
  }
  const watched = watchedParty(party, before, domainEvents, steps, 0)
  expect(watched.members[0]!.player.health).toBe(1)
  expect(watched.members[0]!.player.availableActions).toEqual([])
  expect(watched.turn).toMatchObject({ memberId: helper.id, actionPoints: 3 })
  expect(watched.combat).toBeNull()
  const elsewhere: Party = {
    ...before,
    dimension: { ...before.dimension, dimensionCardId: 'outra' },
  }
  expect(
    watchedParty(party, elsewhere, domainEvents, steps, 0).members[0]!.player
      .health,
  ).toBe(host.player.health)
})

it('REQ-348: ao pular, uma linha por ajudante com o que faltava avisar', () => {
  const notice = (memberId: string, did: string) => ({
    id: did,
    memberId,
    subjectId: memberId,
    did,
  })
  expect(
    skippedSummary(
      [
        notice('a', 'iniciou um combate'),
        notice('a', 'venceu o combate'),
        notice('b', 'recuperou vida'),
      ],
      name,
    ),
  ).toEqual([
    { memberId: 'a', text: 'A iniciou um combate, venceu o combate.' },
    { memberId: 'b', text: 'B recuperou vida.' },
  ])
})
