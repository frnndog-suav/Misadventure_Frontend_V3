import type { RefObject } from 'react'
import type { Card } from '../../api/catalog'
import { Popover } from '../overlays/Popover'
import { CardInfoContext, HideOutcomesContext } from './cardInfoContext'
import { FullCard } from './FullCard'

export function CardInfoPopover({
  card,
  anchor,
  returnFocusRef,
  hideOutcomes = false,
  onClose,
}: {
  card: Card | null
  anchor: RefObject<HTMLElement | null>
  returnFocusRef?: RefObject<HTMLElement | null>
  /** Visão da partida: sem os desfechos do evento (REQ-306). */
  hideOutcomes?: boolean
  onClose: () => void
}) {
  if (card === null) return null
  const title = 'name' in card ? card.name : card.title
  return (
    <Popover
      open
      preferSide
      anchor={anchor}
      returnFocusRef={returnFocusRef}
      title={`Informações: ${title}`}
      onClose={onClose}
    >
      <div className="card-info">
        <CardInfoContext value={true}>
          <HideOutcomesContext value={hideOutcomes}>
            <FullCard card={card} expanded />
          </HideOutcomesContext>
        </CardInfoContext>
      </div>
    </Popover>
  )
}
