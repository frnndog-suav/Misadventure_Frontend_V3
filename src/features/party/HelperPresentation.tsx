import { useEffect, useState } from 'react'
import type { Card } from '../../api/catalog'
import type { DomainEvent, Party } from '../../api/parties'
import { eventText, namesAfter } from './helperEvents'
import { PartyMap } from './PartyMap'
import { nameOf } from './cardNames'
import { TurnOverlay } from './TurnOverlay'

export function HelperPresentation({
  party,
  events,
  cards,
  combatNames,
  onFinish,
}: {
  party: Party
  events: readonly DomainEvent[]
  cards: ReadonlyMap<string, Card>
  /** Inimigos do combate e as habilidades deles (REQ-303). */
  combatNames: ReadonlyMap<string, string>
  onFinish: () => void
}) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (index + 1 === events.length) onFinish()
      else setIndex(index + 1)
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [events, index, onFinish])

  const event = events[index]
  const names = namesAfter(
    events.slice(0, index + 1),
    party.members,
    combatNames,
  )
  const titleOf = (id: string) => names.get(id) ?? nameOf(cards, id, id)
  // REQ-320: dentro do tempo do passo, cujo texto já o anuncia.
  const starting =
    event.type === 'turnStarted' && party.members.length > 1
      ? party.members.find(({ id }) => id === event.memberId)
      : undefined
  const path =
    event.type === 'moved'
      ? [event.payload.fromZoneId, ...event.payload.traversedZoneIds]
      : undefined

  return (
    <section aria-labelledby="helper-presentation-title">
      <h2 id="helper-presentation-title">Vezes dos ajudantes</h2>
      {starting && (
        <TurnOverlay key={event.id} member={starting} round={event.round} />
      )}
      <button type="button" onClick={onFinish}>
        Pular apresentação
      </button>
      <p>Ações indisponíveis durante a apresentação.</p>
      <div key={index} className="campaign-reveal" aria-live="polite">
        <p>
          Passo {index + 1} de {events.length}
        </p>
        <h3>
          {titleOf(event.memberId)} · Rodada {event.round}
        </h3>
        <p
          data-trade-outcome={
            event.type === 'tradeResolved' ? event.payload.outcome : undefined
          }
        >
          {eventText(event, titleOf)}
        </p>
      </div>
      {path && event.dimensionId === party.dimension.dimensionCardId && (
        <PartyMap
          party={party}
          cards={cards}
          titleOf={titleOf}
          moving
          movement={{ memberId: event.memberId, path }}
        />
      )}
    </section>
  )
}
