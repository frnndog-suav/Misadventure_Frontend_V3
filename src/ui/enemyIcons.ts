// Ícones provisórios do inimigo no canto da carta de combate (REQ-252, D-133):
// emojis de docs/ICONES-DE-COMBATE.md até o autor entregar as artes. Trocar um
// emoji pela arte não muda o comportamento.
import type { Element, EnemyBehavior, EnemyType } from '../api/catalog'

/** Glifo do encaixe (REQ-256): símbolo principal e, nos compostos, o selo no canto. */
export type EnemyGlyph = { main: string; seal?: string }

export const enemyTypeGlyphs = {
  beast: { main: '🐾' },
  humanoid: { main: '👤' },
  undead: { main: '💀' },
  spirit: { main: '👻' },
  demon: { main: '😈' },
  celestial: { main: '🪽' },
  elemental: { main: '💠' },
  construct: { main: '⚙️', seal: '👁️' },
  draconic: { main: '🐲' },
  aberration: { main: '🐙', seal: '👁️' },
  plant: { main: '🌱' },
} satisfies Record<EnemyType, EnemyGlyph>

export const behaviorGlyphs = {
  aggressive: { main: '⚔️' },
  defensive: { main: '🛡️' },
  support: { main: '✚', seal: '✨' },
  hunter: { main: '🎯', seal: '🏹' },
} satisfies Record<EnemyBehavior, EnemyGlyph>

export const elementGlyphs = {
  earth: { main: '🪨' },
  water: { main: '💧' },
  fire: { main: '🔥' },
  air: { main: '🌪️' },
  frost: { main: '❄️' },
  electric: { main: '⚡' },
  organic: { main: '🍃' },
  toxic: { main: '☠️', seal: '💧' },
  arcane: { main: '✨' },
  dark: { main: '🌑' },
  celestial: { main: '☀️' },
  draconic: { main: '🐉', seal: '🔥' },
  cosmic: { main: '🌌' },
  sonic: { main: '🔊' },
  psychic: { main: '👁️' },
  blood: { main: '🩸' },
  spiritual: { main: '🕯️' },
} satisfies Record<Element, EnemyGlyph>

export const healthGlyph: EnemyGlyph = { main: '❤️' }
