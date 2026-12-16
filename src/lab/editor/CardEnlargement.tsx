import { useEffect, useRef, useState } from 'react'
import type { Card } from '../../api/catalog'
import defaultCardArt from '../../ui/cards/default-card-art.webp'
import { FullCard } from '../../ui/cards/FullCard'
import { RemoteImage } from '../../ui/RemoteImage'

export function CardEnlargement({
  card,
  startWithArt = false,
  onClose,
}: {
  card: Card
  startWithArt?: boolean
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [showArt, setShowArt] = useState(startWithArt)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  return (
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      aria-label={`Carta ampliada: ${'name' in card ? card.name : card.title}`}
      className="card-table__enlarged"
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('button'))
          return
        onClose()
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }}
    >
      <div className="card-table__enlarged-content">
        {showArt ? (
          <RemoteImage
            src={card.imageUrl}
            fallback={<img src={defaultCardArt} alt="" />}
          />
        ) : (
          <FullCard card={card} framed />
        )}
      </div>
      <button
        type="button"
        aria-pressed={showArt}
        onClick={() => setShowArt((shown) => !shown)}
      >
        Mostrar somente a arte
      </button>
    </div>
  )
}
