import { equipmentSlotSchema, type EquipmentSlot } from '../../api/catalog'
import type { Card } from '../../api/catalog'
import type { PlayerState } from '../../api/parties'
import { abilityLine, effectLine } from '../../ui/cards/cardFace'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { formatSigned } from '../../ui/cards/format'
import { categoryCatalog } from '../../ui/categories'
import { RemoteImage } from '../../ui/RemoteImage'
import { termCatalog } from '../../ui/terms'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { nameOf } from './cardNames'

type Cards = ReadonlyMap<string, Card>

/**
 * Equipamentos em uso do host (REQ-207): silhueta com os espaços de
 * `EquipmentSlot`, cada um com a arte da carta ou vazio.
 */
export function EquipmentViewer({
  player,
  cards,
}: {
  player: PlayerState
  cards: Cards
}) {
  return (
    <aside className="equipment-viewer" aria-label="Equipamentos em uso">
      <ul className="equipment-viewer__body">
        {equipmentSlotSchema.options.map((slot) => {
          const cardId = player.equipment[slot]
          return (
            <li key={slot} className={`equipment-viewer__slot--${slot}`}>
              <EquipmentSlotView
                slot={slot}
                card={cardId === null ? undefined : cards.get(cardId)}
                title={cardId === null ? null : nameOf(cards, cardId)}
              />
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

function EquipmentSlotView({
  slot,
  card,
  title,
}: {
  slot: EquipmentSlot
  card: Card | undefined
  title: string | null
}) {
  const { ref, handlers, modal } = useCardDetail<HTMLButtonElement>(card, true)
  const label = `${categoryCatalog[slot].label}: ${title ?? 'vazio'}`
  const face = (
    <RemoteImage
      src={card?.imageUrl ?? null}
      className="equipment-viewer__art"
      fallback={
        <span className="equipment-viewer__label" aria-hidden="true">
          {categoryCatalog[slot].label}
        </span>
      }
    />
  )
  if (title === null)
    return (
      <button
        type="button"
        aria-label={label}
        className="equipment-viewer__item is-empty"
      >
        {face}
      </button>
    )
  return (
    <>
      <Tooltip text={card ? <EquipmentSummary card={card} /> : title}>
        {(trigger) => (
          <button
            {...trigger}
            {...handlers}
            ref={(node) => {
              ref.current = node
              trigger.ref(node)
            }}
            type="button"
            aria-label={label}
            className="equipment-viewer__item"
            onKeyDown={(event) => {
              trigger.onKeyDown(event)
              handlers.onKeyDown(event)
            }}
          >
            {face}
          </button>
        )}
      </Tooltip>
      {modal}
    </>
  )
}

/** Resumo do popover (REQ-207): nome, modificadores, habilidades e efeitos. */
function EquipmentSummary({ card }: { card: Card }) {
  const name = 'name' in card ? card.name : card.title
  if (card.type !== 'equipment') return <strong>{name}</strong>
  const lines = [
    ...card.modifiers.map(
      (m) => `${formatSigned(m.value)} ${termCatalog[m.modifier].name}`,
    ),
    ...card.abilities.map(abilityLine),
    ...card.effects.map(effectLine),
  ]
  return (
    <>
      <strong>{name}</strong>
      <ul className="hud-rail__text">
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </>
  )
}
