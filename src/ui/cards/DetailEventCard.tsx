import type { CombatEventCard, RandomEventCard } from '../../api/catalog'
import { cardTitle, useCardDetail } from './cardDetail'
import type { DecidedOutcome } from './CardStage'
import { FramedCard } from './FramedCard'

/**
 * Carta do encontro na partida, com o detalhe do REQ-306: os desfechos só
 * aparecem depois de decididos pelo backend (REQ-245, REQ-253).
 */
export function DetailEventCard({
  card,
  ...outcome
}: { card: RandomEventCard | CombatEventCard } & DecidedOutcome) {
  const { ref, handlers, modal } = useCardDetail<HTMLDivElement>(card, outcome)
  return (
    <>
      <div
        ref={ref}
        {...handlers}
        className="detail-card"
        role="group"
        aria-label={cardTitle(card)}
        tabIndex={0}
      >
        <FramedCard card={card} eventView="inGame" {...outcome} />
      </div>
      {modal}
    </>
  )
}
