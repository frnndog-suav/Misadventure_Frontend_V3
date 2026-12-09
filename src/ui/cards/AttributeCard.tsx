import type { AttributeCard as AttributeCardData } from '../../api/catalog'
import type { Attribute } from '../../api/vocabulary'
import { attributeArtOf } from '../../api/catalog'
import background from '../../assets/attributes/attribute_background_image.webp'
import charisma from '../../assets/attributes/charisma.webp'
import dexterity from '../../assets/attributes/dexteriety.webp'
import endurance from '../../assets/attributes/endurance.webp'
import intelligence from '../../assets/attributes/intelligence.webp'
import luck from '../../assets/attributes/lucky.webp'
import sanity from '../../assets/attributes/sanity.webp'
import spirit from '../../assets/attributes/spirit.webp'
import strength from '../../assets/attributes/strength.webp'
import wisdom from '../../assets/attributes/wisdom.webp'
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

export function AttributeCard({
  card,
  expanded = false,
}: {
  card: AttributeCardData
  expanded?: boolean
}) {
  const art = attributeArtOf(card)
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
