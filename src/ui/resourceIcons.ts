// Catálogo fechado dos ícones de recurso (REQ-249, D-126). Imagens do autor
// em src/assets/resources/ (originais em assets-src/resources/).
import actionPoints from '../assets/resources/action-points.webp'
import attributeDeck from '../assets/resources/attribute-deck.webp'
import gold from '../assets/resources/gold.webp'
import health from '../assets/resources/health.webp'
import moveBonus from '../assets/resources/move-bonus.webp'
import negative from '../assets/resources/negative.webp'
import peak from '../assets/resources/peak.webp'
import positive from '../assets/resources/positive.webp'
import vigor from '../assets/resources/vigor.webp'
import { termCatalog } from './terms'

export const resourceIds = [
  'gold',
  'health',
  'peak',
  'vigor',
  'actionPoints',
  'moveDistanceBonus',
  'attributeDeck',
] as const
export type ResourceId = (typeof resourceIds)[number]

/** As quatro partes do tooltip, escritas pelo autor (REQ-249, T-244). */
export type ResourceHelp = {
  whatIs: string
  whatItDoes: string
  example: string
  inGame: string
}

export type ResourceEntry = {
  name: string
  icon: string
  /** Descrição atual do termo, usada enquanto `help` não chega. */
  description: string | null
  help: ResourceHelp | null
}

export const resourceCatalog = {
  gold: { name: 'Ouro', icon: gold, description: null, help: null },
  health: { name: 'Vida', icon: health, description: null, help: null },
  peak: { name: 'Pico', icon: peak, description: null, help: null },
  vigor: {
    name: termCatalog.vigor.name,
    icon: vigor,
    description: termCatalog.vigor.description,
    help: null,
  },
  actionPoints: {
    name: termCatalog.actionPoints.name,
    icon: actionPoints,
    description: termCatalog.actionPoints.description,
    help: null,
  },
  moveDistanceBonus: {
    name: 'Movimento extra',
    icon: moveBonus,
    description: null,
    help: null,
  },
  attributeDeck: {
    name: 'Baralho de atributos',
    icon: attributeDeck,
    description: null,
    help: null,
  },
} satisfies Record<ResourceId, ResourceEntry>

export const trendIcons = { positive, negative } as const
export type Trend = keyof typeof trendIcons

/**
 * Recurso de um requisito de evento (REQ-248): pagar ouro, gastar Vigor e os
 * mínimos de Pico ou Vigor. Os demais ficam sem ícone.
 */
export function requirementResource(requirement: object): ResourceId | null {
  if (!('kind' in requirement)) return null
  switch (requirement.kind) {
    case 'payGold':
      return 'gold'
    case 'spendVigor':
      return 'vigor'
    case 'minimum':
      return 'stat' in requirement &&
        (requirement.stat === 'peak' || requirement.stat === 'vigor')
        ? requirement.stat
        : null
    default:
      return null
  }
}
