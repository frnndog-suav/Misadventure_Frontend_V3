import { expect, it } from 'vitest'
import type { DomainEvent } from '../../api/parties'
import { helperSummaries } from './helperEvents'

const at = { round: 1, dimensionId: 'fixture.coast' }
const name = (id: string) => id.toUpperCase()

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
