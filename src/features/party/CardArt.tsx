import type { Card } from '../../api/catalog'
import { cardTypeIcons } from '../../ui/cardTypeIcons'
import { RemoteImage } from '../../ui/RemoteImage'

/** Arte da carta; sem imagem, o ícone do tipo dela (REQ-309). */
export function CardArt({
  card,
  className = '',
}: {
  card: Card | undefined
  className?: string
}) {
  if (card === undefined) return <span className={className} />
  return (
    <RemoteImage
      src={card.imageUrl}
      className={className}
      fallback={
        <img
          className={`${className} ${className}--icon`}
          src={cardTypeIcons[card.type]}
          alt=""
          draggable={false}
        />
      }
    />
  )
}
