// Ícones provisórios do inimigo no canto da carta de combate (REQ-252, D-133):
// emojis de docs/ICONES-DE-COMBATE.md até o autor entregar as artes. Trocar um
// emoji pela arte não muda o comportamento.
import type { Element, EnemyBehavior, EnemyType } from '../api/catalog'

export const enemyTypeGlyphs = {
  beast: '🐾',
  humanoid: '👤',
  undead: '💀',
  spirit: '👻',
  demon: '😈',
  celestial: '🪽',
  elemental: '💠',
  construct: '⚙️👁️',
  draconic: '🐲',
  aberration: '🐙👁️',
  plant: '🌱',
} satisfies Record<EnemyType, string>

export const behaviorGlyphs = {
  aggressive: '⚔️',
  defensive: '🛡️',
  support: '✚✨',
  hunter: '🎯🏹',
} satisfies Record<EnemyBehavior, string>

export const elementGlyphs = {
  earth: '🪨',
  water: '💧',
  fire: '🔥',
  air: '🌪️',
  frost: '❄️',
  electric: '⚡',
  organic: '🍃',
  toxic: '☠️💧',
  arcane: '✨',
  dark: '🌑',
  celestial: '☀️',
  draconic: '🐉🔥',
  cosmic: '🌌',
  sonic: '🔊',
  psychic: '👁️',
  blood: '🩸',
  spiritual: '🕯️',
} satisfies Record<Element, string>

export const healthGlyph = '❤️'
