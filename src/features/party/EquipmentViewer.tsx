import { equipmentSlotSchema, type EquipmentSlot } from '../../api/catalog'
import type { Card } from '../../api/catalog'
import type { EquipmentState } from '../../api/blacksmith'
import type { PlayerState } from '../../api/parties'
import { abilityLine, effectLine } from '../../ui/cards/cardFace'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { formatSigned } from '../../ui/cards/format'
import { categoryCatalog } from '../../ui/categories'
import { RemoteImage } from '../../ui/RemoteImage'
import { termCatalog } from '../../ui/terms'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { nameOf } from './cardNames'
import { equipmentStateSuffix } from './equipmentState'
import {
  interactionSuffix,
  useInteractionMenu,
  type InteractionControls,
} from './interaction'

type Cards = ReadonlyMap<string, Card>

/**
 * Equipamentos em uso do host (REQ-207): silhueta com os espaços de
 * `EquipmentSlot`, cada um com a arte da carta ou vazio.
 */
export function EquipmentViewer({
  player,
  cards,
  interactions = null,
  label = 'Equipamentos em uso',
}: {
  player: PlayerState
  cards: Cards
  /** Mini menu das cartas com efeito ou habilidade (REQ-296). */
  interactions?: InteractionControls | null
  label?: string
}) {
  return (
    <aside className="equipment-viewer" aria-label={label}>
      <ul className="equipment-viewer__body">
        {equipmentSlotSchema.options.map((slot) => {
          const cardId = player.equipment[slot]
          return (
            <li key={slot} className={`equipment-viewer__slot--${slot}`}>
              <EquipmentSlotView
                slot={slot}
                card={cardId === null ? undefined : cards.get(cardId)}
                title={cardId === null ? null : nameOf(cards, cardId)}
                cardId={cardId}
                state={player.equipmentStates[slot]}
                interactions={interactions}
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
  cardId,
  state,
  interactions,
}: {
  slot: EquipmentSlot
  card: Card | undefined
  title: string | null
  cardId: string | null
  /** Estado recebido da cópia em uso, mostrado no resumo (REQ-264). */
  state: EquipmentState | null | undefined
  interactions: InteractionControls | null
}) {
  const { ref, handlers, modal } = useCardDetail<HTMLButtonElement>(card)
  const unequip = interactions?.onUnequip
  const { active, hasMenu, open, menu } = useInteractionMenu(
    ref,
    cardId === null ? null : interactions,
    title ?? '',
    (a) => a.source === 'equipment' && a.cardId === cardId,
    (a) => a.equipmentSlot === slot,
    unequip && cardId !== null
      ? { label: `Guardar ${title}`, run: () => unequip(slot, cardId) }
      : undefined,
  )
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
      <Tooltip
        text={
          card ? (
            <EquipmentSummary card={card} state={state} />
          ) : (
            title + equipmentStateSuffix(state)
          )
        }
      >
        {(trigger) => (
          <button
            {...trigger}
            {...handlers}
            ref={(node) => {
              ref.current = node
              trigger.ref(node)
            }}
            type="button"
            aria-label={active ? label + interactionSuffix : label}
            className="equipment-viewer__item"
            data-interaction={active ? '' : undefined}
            onClick={hasMenu ? open : undefined}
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
      {menu}
    </>
  )
}

/** Resumo do popover (REQ-207): nome, modificadores, habilidades e efeitos. */
function EquipmentSummary({
  card,
  state,
}: {
  card: Card
  state: EquipmentState | null | undefined
}) {
  const name =
    ('name' in card ? card.name : card.title) +
    equipmentStateSuffix(state, card)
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
