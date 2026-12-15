import type { Modifier } from '../api/vocabulary'
import accuracy from '../assets/modifiers/accuracy.webp'
import attack from '../assets/modifiers/attack.webp'
import celerity from '../assets/modifiers/celerity.webp'
import defense from '../assets/modifiers/defense.webp'
import evasion from '../assets/modifiers/evasion.webp'
import piercing from '../assets/modifiers/piercing.webp'
import reflection from '../assets/modifiers/reflection.webp'

/** Ícone de cada modificador, em `src/assets/modifiers/`. */
export const modifierGlyphs = {
  attack,
  defense,
  accuracy,
  evasion,
  celerity,
  piercing,
  reflection,
} satisfies Record<Modifier, string>
