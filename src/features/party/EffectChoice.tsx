import { useState } from 'react'
import type { Card, ClassDefinition } from '../../api/catalog'
import type { EffectChoice, ResolveEffectChoiceAction } from '../../api/combat'
import { attributeIcons } from '../../ui/attributeIcons'
import { DetailEventCard } from '../../ui/cards/DetailEventCard'
import { elementLabels, rarityLabels } from '../../ui/labels'
import { Modal } from '../../ui/overlays/Modal'
import { effectSourceName, nameOf } from './cardNames'
import { ChoiceCard, type ZoneChoiceOption } from './ZoneChoice'
import './EffectChoice.css'

type Cards = ReadonlyMap<string, Card>

/** Rótulo e arte de cada opção, na ordem recebida; dados iguais se distinguem. */
function optionCard(
  option: EffectChoice['options'][number],
  index: number,
  cards: Cards,
): ZoneChoiceOption {
  const id = option.optionId
  switch (option.type) {
    case 'element':
      return { id, label: elementLabels[option.element] }
    case 'die':
      return { id, label: `Dado ${index + 1}: ${option.roll}` }
    case 'attributeCard':
    case 'eventCard':
    case 'material': {
      const card = cards.get(option.cardId)
      return {
        id,
        label: nameOf(cards, option.cardId, option.cardId),
        ...(card && 'rarity' in card && option.type === 'material'
          ? { description: rarityLabels[card.rarity] }
          : {}),
        ...(card?.type === 'attribute'
          ? { icon: attributeIcons[card.attributes[0]!] }
          : card?.imageUrl && { icon: card.imageUrl }),
      }
    }
    default: {
      const _exhaustive: never = option
      return _exhaustive
    }
  }
}

/** As opções na ordem que será enviada (Oráculo). */
function OrderedChoice({
  options,
  pending,
  onConfirm,
}: {
  options: ZoneChoiceOption[]
  pending: boolean
  onConfirm: (optionIds: string[]) => void
}) {
  const [order, setOrder] = useState(options.map(({ id }) => id))
  const swap = (a: number, b: number) => {
    const next = [...order]
    ;[next[a], next[b]] = [next[b]!, next[a]!]
    setOrder(next)
  }
  return (
    <>
      <p>A primeira da lista fica no topo do deck.</p>
      <ol className="effect-choice__order">
        {order.map((id, index) => {
          const option = options.find((entry) => entry.id === id)!
          return (
            <li key={id}>
              {option.icon && <img src={option.icon} alt="" />}
              <strong>{option.label}</strong>
              <button
                type="button"
                aria-label={`Subir ${option.label}`}
                disabled={pending || index === 0}
                onClick={() => swap(index, index - 1)}
              >
                Subir
              </button>
              <button
                type="button"
                aria-label={`Descer ${option.label}`}
                disabled={pending || index === order.length - 1}
                onClick={() => swap(index, index + 1)}
              >
                Descer
              </button>
            </li>
          )
        })}
      </ol>
      <div className="zone-choice__actions">
        <button
          type="button"
          disabled={pending}
          onClick={() => onConfirm(order)}
        >
          Confirmar ordem
        </button>
      </div>
    </>
  )
}

/**
 * Janela de escolha de um efeito de especialização (REQ-371): as opções vêm
 * prontas do backend, e só a resposta a fecha.
 */
export function EffectChoiceDialog({
  choice,
  cards,
  classes,
  pending,
  onResolve,
}: {
  choice: EffectChoice
  cards: Cards
  classes: readonly ClassDefinition[]
  pending: boolean
  onResolve: (action: ResolveEffectChoiceAction) => void
}) {
  const intent = {
    type: 'resolveEffectChoice',
    choiceId: choice.choiceId,
  } as const
  const choose = (optionIds: string[]) =>
    onResolve({ ...intent, decision: 'choose', optionIds })
  const options = choice.options.map((option, index) =>
    optionCard(option, index, cards),
  )
  const event = choice.options.find(({ type }) => type === 'eventCard')
  const eventCard =
    event?.type === 'eventCard' ? cards.get(event.cardId) : undefined
  return (
    <Modal
      open
      dismissible={false}
      title={effectSourceName(choice.origin, cards, classes)}
      size={options.length > 4 ? 'wide' : 'medium'}
    >
      <p>{choice.text}</p>
      {choice.ordered ? (
        <OrderedChoice
          key={choice.choiceId}
          options={options}
          pending={pending}
          onConfirm={choose}
        />
      ) : event ? (
        <div className="effect-choice__event">
          {eventCard?.type === 'randomEvent' ||
          eventCard?.type === 'combatEvent' ? (
            <DetailEventCard card={eventCard} />
          ) : (
            <p>{options[0]?.label}</p>
          )}
        </div>
      ) : (
        <div className="zone-choice" role="group" aria-label="Opções">
          {options.map((option) => (
            <ChoiceCard
              key={option.id}
              option={option}
              disabled={pending}
              onChoose={() => choose([option.id])}
            />
          ))}
        </div>
      )}
      {(event || choice.canDecline) && (
        <div className="zone-choice__actions">
          {event && (
            <button
              type="button"
              disabled={pending}
              onClick={() => choose([event.optionId])}
            >
              Mandar para o fundo
            </button>
          )}
          {choice.canDecline && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onResolve({ ...intent, decision: 'decline' })}
            >
              {event ? 'Manter' : 'Recusar'}
            </button>
          )}
        </div>
      )}
    </Modal>
  )
}
