import type { CSSProperties } from 'react'
import type { PlayerClass } from '../api/catalog'
import './classTypography.css'

/**
 * Tipografia de cada classe e variação de cada especialização (REQ-292, D-162).
 * Fontes OFL servidas de `src/assets/fonts/` (classTypography.css).
 * Só aparência: nenhuma regra do jogo.
 */
type Variant = Pick<
  CSSProperties,
  'color' | 'fontWeight' | 'fontStyle' | 'letterSpacing'
>

const accent = 'var(--color-accent)'
const muted = 'var(--color-text-muted)'
const focus = 'var(--color-focus)'
const danger = 'var(--color-danger)'

const typography = {
  warrior: {
    font: "'Cinzel', var(--font-title)",
    specializations: {
      knight: { color: focus },
      barbarian: { fontWeight: 900, color: danger },
      swordsman: { letterSpacing: '0.12em' },
      gladiator: { fontWeight: 700, color: accent },
    },
  },
  mage: {
    font: "'Almendra Display', var(--font-title)",
    specializations: {
      necromancer: { color: muted },
      illusionist: { fontStyle: 'italic', color: focus },
      summoner: { letterSpacing: '0.08em', color: accent },
      elementalist: { color: danger },
    },
  },
  rogue: {
    font: "'IM Fell English SC', var(--font-title)",
    specializations: {
      thief: { color: accent },
      assassin: { color: danger, letterSpacing: '0.06em' },
      spy: { color: muted },
      trickster: { fontStyle: 'italic', color: focus },
    },
  },
  cleric: {
    font: "'Uncial Antiqua', var(--font-title)",
    specializations: {
      priest: { color: accent },
      exorcist: { color: focus, letterSpacing: '0.06em' },
      inquisitor: { color: danger },
      oracle: { fontStyle: 'italic', color: muted },
    },
  },
  ranger: {
    font: "'MedievalSharp', var(--font-title)",
    specializations: {
      hunter: { color: danger },
      archer: { letterSpacing: '0.1em' },
      explorer: { color: accent },
      tracker: { color: muted, fontStyle: 'italic' },
    },
  },
  druid: {
    font: "'Macondo', var(--font-title)",
    specializations: {
      shapeshifter: { fontStyle: 'italic', color: accent },
      guardian: { letterSpacing: '0.08em', color: focus },
      shaman: { color: danger },
      naturalist: { color: muted },
    },
  },
  monk: {
    font: "'Marcellus SC', var(--font-title)",
    specializations: {
      'martial-master': { color: danger, letterSpacing: '0.06em' },
      ascetic: { color: muted },
      'shadow-master': { fontStyle: 'italic', color: focus },
      'elemental-fist': { color: accent },
    },
  },
  bard: {
    font: "'Berkshire Swash', var(--font-title)",
    specializations: {
      minstrel: { color: accent },
      troubadour: { fontStyle: 'italic' },
      diplomat: { color: focus, letterSpacing: '0.05em' },
      artist: { color: danger },
    },
  },
  alchemist: {
    font: "'Fondamento', var(--font-title)",
    specializations: {
      transmuter: { color: accent },
      toxicologist: { fontStyle: 'italic', color: danger },
      bomber: { letterSpacing: '0.08em', color: danger },
      pharmacist: { color: focus },
    },
  },
  artificer: {
    font: "'Germania One', var(--font-title)",
    specializations: {
      gadgeteer: { color: focus },
      inventor: { color: accent },
      builder: { letterSpacing: '0.1em' },
      'arcane-smith': { color: danger, letterSpacing: '0.04em' },
    },
  },
  warlock: {
    font: "'Pirata One', var(--font-title)",
    specializations: {
      demonologist: { color: danger },
      occultist: { color: muted, letterSpacing: '0.06em' },
      'pact-bearer': { color: accent },
      abyssalist: { color: focus, fontStyle: 'italic' },
    },
  },
  sorcerer: {
    font: "'Eagle Lake', var(--font-title)",
    specializations: {
      draconic: { color: danger },
      elemental: { color: focus },
      celestial: { color: accent, letterSpacing: '0.06em' },
      fiendish: { color: muted, fontStyle: 'italic' },
    },
  },
} satisfies Record<
  PlayerClass,
  { font: string; specializations: Record<string, Variant> }
>

/** Estilo do nome da classe. */
export function classStyle(playerClass: PlayerClass): CSSProperties {
  return { fontFamily: typography[playerClass].font }
}

/** Estilo do nome da especialização; `id` desconhecido usa o da classe. */
export function specializationStyle(
  playerClass: PlayerClass,
  id: string,
): CSSProperties {
  const variants: Record<string, Variant> =
    typography[playerClass].specializations
  return { ...classStyle(playerClass), ...(variants[id] ?? {}) }
}
