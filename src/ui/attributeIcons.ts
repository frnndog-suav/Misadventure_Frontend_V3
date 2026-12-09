import type { Attribute } from '../api/vocabulary'
import charisma from '../assets/attributes/charisma.webp'
import dexterity from '../assets/attributes/dexteriety.webp'
import endurance from '../assets/attributes/endurance.webp'
import intelligence from '../assets/attributes/intelligence.webp'
import luck from '../assets/attributes/lucky.webp'
import sanity from '../assets/attributes/sanity.webp'
import spirit from '../assets/attributes/spirit.webp'
import strength from '../assets/attributes/strength.webp'
import wisdom from '../assets/attributes/wisdom.webp'

/** Ícone de cada atributo, em `src/assets/attributes/`. */
export const attributeIcons = {
  charisma,
  dexterity,
  endurance,
  intelligence,
  luck,
  sanity,
  spirit,
  strength,
  wisdom,
} satisfies Record<Attribute, string>
