import type { CardType } from '../api/catalog'
import attributeTypeIcon from '../assets/card-types/attribute.webp'
import combatEventTypeIcon from '../assets/card-types/combat-event.webp'
import dimensionTypeIcon from '../assets/card-types/dimension.webp'
import equipmentTypeIcon from '../assets/card-types/equipment.webp'
import itemTypeIcon from '../assets/card-types/item.webp'
import mountTypeIcon from '../assets/card-types/mount.webp'
import randomEventTypeIcon from '../assets/card-types/random-event.webp'
import zoneQuestTypeIcon from '../assets/card-types/zone-quest.webp'
import zoneTypeIcon from '../assets/card-types/zone.webp'

/** Ícone de cada tipo de carta, em `src/assets/card-types/`. */
export const cardTypeIcons = {
  attribute: attributeTypeIcon,
  combatEvent: combatEventTypeIcon,
  dimension: dimensionTypeIcon,
  equipment: equipmentTypeIcon,
  item: itemTypeIcon,
  mount: mountTypeIcon,
  randomEvent: randomEventTypeIcon,
  zoneQuest: zoneQuestTypeIcon,
  zone: zoneTypeIcon,
} satisfies Record<CardType, string>
