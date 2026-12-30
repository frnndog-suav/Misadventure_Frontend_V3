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
  plainFace = false,
  ...outcome
}: {
  card: RandomEventCard | CombatEventCard
  /** O desfecho aparece ao lado: na carta, só o detalhe o mostra (T-406). */
  plainFace?: boolean
} & DecidedOutcome) {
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
        <FramedCard
          card={card}
          eventView="inGame"
          {...(!plainFace && outcome)}
        />
      </div>
      {modal}
    </>
  )
}
