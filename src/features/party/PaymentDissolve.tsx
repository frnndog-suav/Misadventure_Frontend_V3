import { useReducedMotion } from '@react-spring/web'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { Card } from '../../api/catalog'
import { FramedCard } from '../../ui/cards/FramedCard'
import type { PaymentBoxes } from './paymentBoxes'
import type { RandomEventOutcome } from './RandomEventPanel'

/**
 * Cartas usadas num evento (T-391): quando ele se resolve, somem juntas no
 * lugar em que estavam na área de pagamento, de baixo para cima.
 */
export function PaymentDissolve({
  outcome,
  boxes,
  cards,
}: {
  outcome: RandomEventOutcome | null
  /** Medidas de quando o encontro saiu da tela. */
  boxes: PaymentBoxes | null
  cards: ReadonlyMap<string, Card>
}) {
  const reduced = useReducedMotion()
  const [finished, setFinished] = useState<string>()
  if (!outcome || !boxes || reduced || finished === outcome.encounterId)
    return null
  const ghosts = outcome.payments
    .flatMap(({ handCards }) => handCards ?? [])
    .flatMap(({ copyId, cardId }) => {
      // A última carta pode ir direto da mão: some no centro da área.
      const box = boxes.cards.has(copyId)
        ? boxes.cards.get(copyId)
        : boxes.center
      const card = cards.get(cardId)
      return box && card ? [{ copyId, card, box }] : []
    })
  if (ghosts.length === 0) return null
  return createPortal(
    ghosts.map(({ copyId, card, box }) => (
      <span
        key={copyId}
        className="payment-ghost"
        aria-hidden="true"
        inert
        style={{
          left: box.x,
          top: box.y,
          inlineSize: box.width,
          blockSize: box.height,
        }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget)
            setFinished(outcome.encounterId)
        }}
      >
        <span className="payment-card__face">
          <FramedCard card={card} eventView="inGame" />
        </span>
      </span>
    )),
    document.body,
  )
}
