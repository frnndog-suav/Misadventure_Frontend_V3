import type { EquipmentSlot } from '../../api/catalog'
import type { ContentStatus } from '../../api/editor'
export const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>

export const slots = [
  'head',
  'torso',
  'legs',
  'feet',
  'cape',
  'weapon',
  'shield',
  'accessory',
] as const satisfies readonly EquipmentSlot[]
