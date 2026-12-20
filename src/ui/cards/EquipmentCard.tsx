import { useContext } from 'react'
import type { EquipmentCard as EquipmentCardData } from '../../api/catalog'
import { CardCategory } from '../CardCategory'
import { categoryCatalog } from '../categories'
import { enchantmentKindLabels, playerClassLabels } from '../labels'
import { Term } from '../Term'
import { CardInfoContext } from './cardInfoContext'
import { formatNumber, formatSigned } from './format'
import {
  Abilities,
  CardFrame,
  Effects,
  InfoColumns,
  LabeledList,
  Materials,
  PriceAdjust,
  ScavengeTool,
  Tags,
} from './parts'

/**
 * Carta de equipamento (REQ-10, README 5.1). Valores como vieram do backend;
 * o primeiro modificador é o principal (CONTRATO §3 FEAT-04).
 */
export function EquipmentCard({ card }: { card: EquipmentCardData }) {
  const showInfo = useContext(CardInfoContext)
  return (
    <CardFrame
      imageUrl={card.imageUrl}
      name={card.name}
      rarity={card.rarity}
      flavorText={card.flavorText}
    >
      <InfoColumns
        right={
          showInfo && card.abilities.length > 0 ? (
            <Abilities abilities={card.abilities} />
          ) : null
        }
      >
        <CardCategory entry={categoryCatalog[card.slot]} />
        <Tags tags={card.tags} />
        <LabeledList
          label="Modificadores"
          items={card.modifiers}
          render={(m, i) => (
            <>
              {formatSigned(m.value)} <Term id={m.modifier} />
              {i === 0 && ' (principal)'}
            </>
          )}
        />
        <PriceAdjust multiplier={card.priceMultiplier} />
        {card.peakRequirement !== null && (
          <p>Pico {formatNumber(card.peakRequirement)}</p>
        )}
        <LabeledList
          label="Classes"
          items={card.classRestriction}
          render={(c) => playerClassLabels[c]}
        />
        {card.blocksShield && <p>Não pode ser usado junto com um escudo.</p>}
        {!showInfo && <Abilities abilities={card.abilities} />}
        {card.effects.length > 0 && (
          <section aria-label="Efeitos">
            <Effects effects={card.effects} />
          </section>
        )}
        <ScavengeTool tool={card.scavengeTool} />
        {card.refinement !== null && (
          <Refinement refinement={card.refinement} />
        )}
        {card.enchantment !== null && (
          <Enchantment enchantment={card.enchantment} explain={showInfo} />
        )}
      </InfoColumns>
    </CardFrame>
  )
}

/** Bloco "Refino" (REQ-78): nível máximo e materiais de cada tentativa. */
function Refinement({
  refinement,
}: {
  refinement: NonNullable<EquipmentCardData['refinement']>
}) {
  return (
    <section aria-label="Refino">
      <h4>
        <Term id="refinement" />
      </h4>
      <p>Até +{refinement.maxLevel}</p>
      {refinement.materials.length === 0 ? (
        <p>Sem materiais definidos.</p>
      ) : (
        <Materials
          label="Materiais por tentativa"
          materials={refinement.materials}
        />
      )}
    </section>
  )
}

/** Bloco "Encantamento" (REQ-78): um slot por linha, com o refino mínimo quando > 0. */
function Enchantment({
  enchantment,
  explain,
}: {
  enchantment: NonNullable<EquipmentCardData['enchantment']>
  /** Popover de informações: explica como os slots funcionam (README 25.3). */
  explain: boolean
}) {
  return (
    <section aria-label="Encantamento">
      <h4>
        <Term id="enchantment" />
      </h4>
      <LabeledList
        label="Slots"
        items={enchantment.slots}
        render={(slot, i) => (
          <>
            {`Slot ${i + 1}: `}
            {slot.kind === 'ability' ? (
              <Term id="ability" />
            ) : (
              enchantmentKindLabels[slot.kind].toLowerCase()
            )}
            {slot.minRefinement > 0
              ? `, a partir do refino +${slot.minRefinement}`
              : ''}
          </>
        )}
      />
      {explain && (
        <p>
          Cada slot recebe um encantamento do tipo indicado (elemento, efeito ou
          habilidade), feito no ferreiro de uma zona com os materiais e o ouro
          que aquele ferreiro pede. Um slot com refino mínimo só abre quando o
          equipamento chega a esse nível; se o refino cair abaixo dele, o
          encantamento fica desligado até o nível voltar. Sem slot livre, um
          encantamento novo substitui um anterior, à sua escolha.
        </p>
      )}
    </section>
  )
}
