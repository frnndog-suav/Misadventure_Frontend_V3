import type { ReactNode } from 'react'
import type { Modifier } from '../api/vocabulary'
import accuracy from '../assets/modifiers/accuracy.webp'
import attack from '../assets/modifiers/attack.webp'
import celerity from '../assets/modifiers/celerity.webp'
import defense from '../assets/modifiers/defense.webp'
import evasion from '../assets/modifiers/evasion.webp'
import frame from '../assets/modifiers/frame.webp'
import piercing from '../assets/modifiers/piercing.webp'
import reflection from '../assets/modifiers/reflection.webp'
import { Tooltip } from './overlays/Tooltip'
import { termCatalog } from './terms'
import './kit.css'

const glyphs = {
  attack,
  defense,
  accuracy,
  evasion,
  celerity,
  piercing,
  reflection,
} satisfies Record<Modifier, string>

/**
 * Ícone de modificador (REQ-215, D-89): o ícone próprio centrado sobre a
 * moldura comum, com um véu fosco no centro (CSS). O tooltip traz o nome e a
 * frase do impacto no jogo (README 7.1), de `termCatalog`. Com `value` (o HUD,
 * REQ-206) o número aparece no ícone e entra no nome acessível; `detail` vai
 * ao fim do tooltip (parcelas do valor, REQ-151).
 */
export function ModifierIcon({
  modifier,
  value,
  detail,
}: {
  modifier: Modifier
  value?: number
  detail?: ReactNode
}) {
  const { name, description } = termCatalog[modifier]
  return (
    <Tooltip
      text={
        <>
          <strong>{name}</strong>: {description}
          {detail}
        </>
      }
    >
      {(trigger) => (
        <span
          className="modifier-icon"
          role="img"
          aria-label={value === undefined ? name : `${name}: ${value}`}
          tabIndex={0}
          {...trigger}
        >
          <img className="modifier-icon__frame" src={frame} alt="" />
          <span className="modifier-icon__veil" />
          <img className="modifier-icon__glyph" src={glyphs[modifier]} alt="" />
          {value !== undefined && (
            <span className="modifier-icon__value" aria-hidden="true">
              {value}
            </span>
          )}
        </span>
      )}
    </Tooltip>
  )
}
