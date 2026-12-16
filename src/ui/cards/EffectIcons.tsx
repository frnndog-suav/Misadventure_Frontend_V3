import { actionIconCatalog } from '../actionIcons'
import type { EffectGlyph, EffectIconSpec } from '../effectIcons'
import { attributeIcons } from '../attributeIcons'
import { cardTypeIcons } from '../cardTypeIcons'
import { cardTypeLabels } from '../labels'
import { modifierGlyphs } from '../modifierIcons'
import { Tooltip } from '../overlays/Tooltip'
import { resourceCatalog, trendIcons } from '../resourceIcons'
import { termCatalog } from '../terms'

function glyphOf(glyph: EffectGlyph): { name: string; src: string } {
  switch (glyph.kind) {
    case 'resource':
      return {
        name: resourceCatalog[glyph.id].name,
        src: resourceCatalog[glyph.id].icon,
      }
    case 'modifier':
      return {
        name: termCatalog[glyph.modifier].name,
        src: modifierGlyphs[glyph.modifier],
      }
    case 'attribute':
      return {
        name: termCatalog[glyph.attribute].name,
        src: attributeIcons[glyph.attribute],
      }
    case 'cardType':
      return {
        name: cardTypeLabels[glyph.type],
        src: cardTypeIcons[glyph.type],
      }
    case 'action':
      return {
        name: actionIconCatalog[glyph.id].name,
        src: actionIconCatalog[glyph.id].icon,
      }
    default: {
      const _exhaustive: never = glyph
      return _exhaustive
    }
  }
}

/** Classe extra do glifo: Vigor ampliado e modificador clareado (REQ-260). */
function glyphClass(glyph: EffectGlyph): string {
  if (glyph.kind === 'modifier') return ' resource-icon__glyph--modifier'
  if (glyph.kind === 'resource' && glyph.id === 'vigor')
    return ' resource-icon__glyph--vigor'
  return ''
}

/**
 * Ícones de um efeito (REQ-247): um por ação, com o rótulo de valor embaixo.
 * O tooltip de todos mostra o texto do efeito, em vez do texto do recurso.
 */
export function EffectIcons({
  items,
  text,
}: {
  items: EffectIconSpec[]
  text: string
}) {
  return (
    <>
      {items.map(({ glyph, label, trend }, index) => {
        const { name, src } = glyphOf(glyph)
        return (
          <Tooltip key={index} text={text}>
            {(trigger) => (
              <span
                className="resource-icon"
                role="img"
                aria-label={label === undefined ? name : `${name}: ${label}`}
                tabIndex={0}
                {...trigger}
              >
                <img
                  className={`resource-icon__glyph${glyphClass(glyph)}`}
                  src={src}
                  alt=""
                />
                {trend && (
                  <img
                    className="resource-icon__trend"
                    src={trendIcons[trend]}
                    alt=""
                  />
                )}
                {label !== undefined && (
                  <span className="resource-icon__label" aria-hidden="true">
                    {label}
                  </span>
                )}
              </span>
            )}
          </Tooltip>
        )
      })}
    </>
  )
}
