import type { Card } from '../../api/catalog'
import { cardTitle, useCardDetail } from './cardDetail'
import { FullCard } from './FullCard'

/** Carta completa que abre o modal de detalhe (REQ-129). */
export function DetailCard({
  card,
  framed = false,
}: {
  card: Card
  framed?: boolean
}) {
  const { ref, handlers, modal, openInfo, info } =
    useCardDetail<HTMLDivElement>(card, framed)
  return (
    <>
      <div
        ref={ref}
        {...handlers}
        onClick={framed ? openInfo : undefined}
        onKeyDown={(event) => {
          if (
            framed &&
            event.target === event.currentTarget &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault()
            openInfo()
          } else handlers.onKeyDown(event)
        }}
        className="detail-card"
        role="group"
        aria-label={cardTitle(card)}
        tabIndex={0}
      >
        <FullCard card={card} framed={framed} />
      </div>
      {modal}
      {framed && info}
    </>
  )
}
