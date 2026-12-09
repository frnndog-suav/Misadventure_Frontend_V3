import type { AttributeCard as AttributeCardData } from '../../api/catalog'
import { attributeArtOf } from '../../api/catalog'
import background from '../../assets/attributes/attribute_background_image.webp'
import { attributeIcons as icons } from '../attributeIcons'
import { Term } from '../Term'
import { CardFrame, Effects, LabeledList, PriceAdjust } from './parts'

const titles = {
  basic: 'Atributo Básico',
  synergy: 'Atributo Sinérgico',
  enhanced: 'Atributo Aprimorado',
} satisfies Record<AttributeCardData['attributeKind'], string>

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
