import type { RefObject } from 'react'
import type { Card } from '../../api/catalog'
import { Popover } from '../overlays/Popover'
import { CardInfoContext } from './cardInfoContext'
import { FullCard } from './FullCard'

export function CardInfoPopover({
  card,
  anchor,
  onClose,
}: {
  card: Card | null
  anchor: RefObject<HTMLElement | null>
  onClose: () => void
}) {
  if (card === null) return null
  const title = 'name' in card ? card.name : card.title
  return (
    <Popover
      open
      anchor={anchor}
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
