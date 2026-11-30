import type { Card } from '../../api/catalog'
import { cardTitle, useCardDetail } from './cardDetail'
import { FullCard } from './FullCard'

/** Carta completa que abre o modal de detalhe (REQ-129). */
export function DetailCard({ card }: { card: Card }) {
  const { ref, handlers, modal } = useCardDetail<HTMLDivElement>(card)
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
        <FullCard card={card} />
      </div>
      {modal}
    </>
  )
}
