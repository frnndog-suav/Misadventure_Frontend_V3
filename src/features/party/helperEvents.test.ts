import { expect, it } from 'vitest'
import type { DomainEvent } from '../../api/parties'
import { eventText, helperSummaries } from './helperEvents'

const at = { round: 1, dimensionId: 'fixture.coast' }
const name = (id: string) => id.toUpperCase()

it.each([
  ['marketVisited', { zoneId: 'z' }, 'A entrou no mercado'],
  ['blacksmithVisited', { zoneId: 'z' }, 'A entrou no ferreiro'],
  ['recovered', { zoneId: 'z', healed: true }, 'A recuperou vida'],
  ['recovered', { zoneId: 'z', healed: false }, 'A usou Recuperar'],
])('REQ-107: %s %j → %s (FEAT-58)', (type, payload, text) => {
  const event = { ...at, id: '1', memberId: 'a', type, payload } as DomainEvent
  expect(eventText(event, name)).toBe(text)
})

it('REQ-348: resume a vez de cada ajudante com o principal, sem os passos do combate', () => {
  const events: DomainEvent[] = [
    { ...at, id: '1', memberId: 'a', type: 'turnStarted', payload: {} },
    {
      ...at,
      id: '2',
      memberId: 'a',
      type: 'combatUpdated',
      payload: {
        combatUpdateIndex: 0,
        update: { type: 'combatParticipantKnockedOut', memberId: 'a' },
      },
    },
    { ...at, id: '3', memberId: 'b', type: 'turnStarted', payload: {} },
    { ...at, id: '4', memberId: 'b', type: 'turnEnded', payload: {} },
  ] as DomainEvent[]
  const [first, second] = helperSummaries(events, name)
  expect(first).toMatchObject({ memberId: 'a', alarming: true })
  expect(first!.lines).toHaveLength(1)
  expect(first!.lines[0]).toContain('A')
  expect(second).toEqual({ memberId: 'b', alarming: false, lines: [] })
})
