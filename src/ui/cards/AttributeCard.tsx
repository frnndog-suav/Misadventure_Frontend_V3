import type { AttributeCard as AttributeCardData } from '../../api/catalog'
import type { Attribute } from '../../api/vocabulary'
import background from '../../../ICONS_ATTRIBUTE/attribute_background_image.webp'
import charisma from '../../../ICONS_ATTRIBUTE/charisma.webp'
import dexterity from '../../../ICONS_ATTRIBUTE/dexteriety.webp'
import endurance from '../../../ICONS_ATTRIBUTE/endurance.webp'
import intelligence from '../../../ICONS_ATTRIBUTE/intelligence.webp'
import luck from '../../../ICONS_ATTRIBUTE/lucky.webp'
import sanity from '../../../ICONS_ATTRIBUTE/sanity.webp'
import spirit from '../../../ICONS_ATTRIBUTE/spirit.webp'
import strength from '../../../ICONS_ATTRIBUTE/strength.webp'
import wisdom from '../../../ICONS_ATTRIBUTE/wisdom.webp'
import { Term } from '../Term'
import { CardFrame, Effects, LabeledList, PriceAdjust } from './parts'

const titles = {
  basic: 'Atributo Básico',
  synergy: 'Atributo Sinérgico',
  enhanced: 'Atributo Aprimorado',
} satisfies Record<AttributeCardData['attributeKind'], string>

const icons = {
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

type AttributePresentation = AttributeCardData & {
  attributeArt?: 'standard' | 'exclusive'
}

export function AttributeCard({
  card,
  expanded = false,
}: {
  card: AttributePresentation
  expanded?: boolean
}) {
  // As fixtures podem fornecer a classificação. Cartas legadas e a prévia
  // atual do Editor ainda usam a presença do vínculo para distinguir básicas.
  const art =
    card.attributeArt ??
    (card.artAssetId === null && card.imageUrl === null
      ? 'standard'
      : 'exclusive')
  const attribute = card.attributes[0]
  const icon =
    card.attributeKind === 'basic' &&
    art === 'standard' &&
    attribute !== undefined
      ? icons[attribute]
      : undefined

  return (
    <CardFrame
      imageUrl={card.imageUrl}
      name={titles[card.attributeKind]}
      rarity={expanded ? card.rarity : undefined}
      flavorText={expanded ? card.flavorText : null}
      art={
        icon && (
          <div className="attribute-card-art">
            <img className="game-card-art" src={background} alt="" />
            <img className="attribute-card-icon" src={icon} alt="" />
          </div>
        )
      }
    >
      {expanded && (
        <>
          <LabeledList
            label="Atributos"
            items={card.attributes}
            render={(id) => (
              <>
                1 <Term id={id} />
              </>
            )}
          />
          <PriceAdjust multiplier={card.priceMultiplier} />
          <Effects effects={card.effects} />
        </>
      )}
    </CardFrame>
  )
}
