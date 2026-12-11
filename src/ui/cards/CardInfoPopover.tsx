import type { RefObject } from 'react'
import type { Card } from '../../api/catalog'
import { Popover } from '../overlays/Popover'
import { CardInfoContext } from './cardInfoContext'
import { FullCard } from './FullCard'

export function CardInfoPopover({
  card,
  anchor,
  returnFocusRef,
  onClose,
}: {
  card: Card | null
  anchor: RefObject<HTMLElement | null>
  returnFocusRef?: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  if (card === null || card.type === 'attribute') return null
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
          <FullCard card={card} />
        </CardInfoContext>
      </div>
    </Popover>
  )
}
