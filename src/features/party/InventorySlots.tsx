import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import type { Card } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { CardArt } from './CardArt'
import { nameOf } from './cardNames'
import { equipmentStateSuffix } from './equipmentState'
import {
  interactionSuffix,
  useInteractionMenu,
  type InteractionControls,
} from './interaction'
import './InventorySlots.css'

type Cards = ReadonlyMap<string, Card>
type Entry = PartyMember['player']['inventory'][number]

/**
 * Slot ocupado (REQ-355): a arte e a quantidade à vista; o nome e o efeito que
 * pode ser ativado agora aparecem na dica. Clique abre o mini menu (REQ-296) e
 * botão direito, o detalhe (REQ-129).
 */
function InventorySlot({
  entry: { cardId, quantity, equipmentState },
  cards,
  interactions,
  children,
}: {
  entry: Entry
  cards: Cards
  interactions: InteractionControls | null
  children?: ReactNode
}) {
  const card = cards.get(cardId)
  const { ref, handlers, modal } = useCardDetail<HTMLLIElement>(card)
  const isHere = (a: { source: string; cardId: string }) =>
    a.source === 'inventory' && a.cardId === cardId
  const { active, open, onKeyDown, menu } = useInteractionMenu(
    ref,
    interactions,
    nameOf(cards, cardId),
    isHere,
    () => false,
  )
  const label = `${quantity}× ${nameOf(cards, cardId)}${equipmentStateSuffix(equipmentState, card)}`
  const effects =
    active && card && 'effects' in card
      ? interactions!.host.player.activatableEffects
          .filter(isHere)
          .flatMap(({ effectIndex }) => card.effects[effectIndex]?.text ?? [])
      : []
  return (
    <Tooltip
      nearPointer
      text={
        <>
          <strong>{label}</strong>
          {effects.map((text, i) => (
            <p key={i} className="inventory-tip__effect">
              {text}
            </p>
          ))}
        </>
      }
    >
      {({
        ref: tooltipRef,
        onKeyDown: tooltipKey,
        // Só na arte: sobre os botões do slot a dica os cobriria.
        onMouseEnter,
        onMouseLeave,
        ...trigger
      }) => (
        <li
          ref={ref}
          {...handlers}
          {...trigger}
          tabIndex={card === undefined && !active ? undefined : 0}
          {...(active && {
            'aria-label': label + interactionSuffix,
            'data-interaction': '',
            // Os controles do slot (Equipar, Levar…) continuam valendo.
            onClick: (event: MouseEvent<HTMLLIElement>) => {
              if (
                event.target instanceof Element &&
                event.target.closest('button, input, label, select, a')
              )
                return
              open()
            },
          })}
          onKeyDown={(event: KeyboardEvent<HTMLLIElement>) => {
            tooltipKey(event)
            handlers.onKeyDown(event)
            onKeyDown(event)
          }}
        >
          <span
            ref={tooltipRef}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            className="inventory-grid__frame"
            data-quantity={quantity > 1 ? quantity : undefined}
          >
            <CardArt card={card} className="inventory-grid__art" />
          </span>
          <span className="inventory-grid__name">{label}</span>
          {children && (
            <div className="inventory-grid__controls">{children}</div>
          )}
          {modal}
          {menu}
        </li>
      )}
    </Tooltip>
  )
}

/** Inventário em slots, igual em todo lugar (REQ-309, REQ-355). */
export function InventorySlots({
  entries,
  capacity,
  cards,
  interactions,
  label,
  labelledBy,
  controls,
}: {
  entries: readonly Entry[]
  /** Capacidade recebida: os slots vazios vão até ela. */
  capacity: number
  cards: Cards
  interactions: InteractionControls | null
  label?: string
  labelledBy?: string
  /** Controles do Preparar abaixo da arte. */
  controls?: (entry: Entry, index: number) => ReactNode
}) {
  return (
    <ul
      className="inventory-grid"
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {entries.map((entry, i) => (
        <InventorySlot
          key={i}
          entry={entry}
          cards={cards}
          interactions={interactions}
        >
          {controls?.(entry, i)}
        </InventorySlot>
      ))}
      {Array.from(
        { length: Math.max(0, capacity - entries.length) },
        (_, i) => (
          <li
            key={`empty-${i}`}
            className="inventory-grid__empty"
            aria-hidden="true"
          >
            <span className="inventory-grid__frame" />
          </li>
        ),
      )}
    </ul>
  )
}

/** O inventário à vista, à direita, em toda fase (REQ-336, REQ-355). */
export function SideInventory({
  player,
  cards,
  interactions,
  onOpen,
}: {
  player: PartyMember['player']
  cards: Cards
  interactions: InteractionControls | null
  /** No mapa, o título abre o modal com Preparar e a montaria (REQ-146). */
  onOpen?: (() => void) | undefined
}) {
  return (
    <section
      className="side-inventory"
      aria-label={onOpen ? 'Inventário do jogador' : 'Inventário do encontro'}
    >
      <strong className="side-inventory__title">
        {onOpen ? (
          <button type="button" onClick={onOpen}>
            Inventário
          </button>
        ) : (
          'Inventário'
        )}{' '}
        <span className="side-inventory__count">
          {player.inventory.length}/{player.inventoryCapacity}
        </span>
      </strong>
      <InventorySlots
        entries={player.inventory}
        capacity={player.inventoryCapacity}
        cards={cards}
        interactions={interactions}
        label="Itens do inventário"
      />
    </section>
  )
}
