import { useEffect, useRef } from 'react'
import type { Card } from '../../api/catalog'
import defaultCardArt from '../../ui/cards/default-card-art.webp'
import { AttributeCard } from '../../ui/cards/AttributeCard'
import { RemoteImage } from '../../ui/RemoteImage'

export function CardEnlargement({
  card,
  onClose,
}: {
  card: Card
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  return (
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      aria-label={`Carta ampliada: ${'name' in card ? card.name : card.title}`}
      className="card-table__enlarged"
      onClick={onClose}
      onContextMenu={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        onClose()
      }}
    >
      {card.type === 'attribute' ? (
        <AttributeCard card={card} expanded />
      ) : (
        <RemoteImage
          src={card.imageUrl}
          fallback={<img src={defaultCardArt} alt="" />}
        />
      )}
    </div>
  )
}
