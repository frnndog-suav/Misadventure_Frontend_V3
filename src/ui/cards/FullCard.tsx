import type { Card } from '../../api/catalog'
import { AttributeCard } from './AttributeCard'
import { CombatEventCard } from './CombatEventCard'
import { DimensionCard } from './DimensionCard'
import { EquipmentCard } from './EquipmentCard'
import { FramedCard } from './FramedCard'
import { ItemCard } from './ItemCard'
import { MountCard } from './MountCard'
import { RandomEventCard } from './RandomEventCard'
import { ZoneCard } from './ZoneCard'

/**
 * Carta completa no componente do seu `type` (REQ-09 a REQ-13, REQ-22); com
 * `framed`, no frame PSX (REQ-196, D-84).
 */
export function FullCard({
  card,
  expanded = false,
  framed = false,
  inHand = false,
}: {
  card: Card
  expanded?: boolean
  framed?: boolean
  inHand?: boolean
}) {
  if (framed) return <FramedCard card={card} inHand={inHand} />
  switch (card.type) {
    case 'zone':
      return <ZoneCard card={card} />
    case 'attribute':
      return <AttributeCard card={card} expanded={expanded} />
    case 'equipment':
      return <EquipmentCard card={card} />
    case 'item':
      return <ItemCard card={card} />
    case 'randomEvent':
      return <RandomEventCard card={card} />
    case 'combatEvent':
      return <CombatEventCard card={card} />
    case 'zoneQuest':
      return <p>{card.summary}</p>
    case 'dimension':
      return <DimensionCard card={card} />
    case 'mount':
      return <MountCard card={card} />
    default: {
      const _exhaustive: never = card
      return _exhaustive
    }
  }
}
