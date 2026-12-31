import { useState } from 'react'
import type { Card } from '../../api/catalog'
import type { PlayerState, SpecializationAction } from '../../api/parties'
import { rarityLabels } from '../../ui/labels'
import { Modal } from '../../ui/overlays/Modal'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { actionCatalog } from '../../ui/terms'
import './EffectChoice.css'

const labels = {
  inspectDeck: 'Ver topo do deck',
  rollTwice: 'Rolar dois dados',
  transmute: 'Trocar materiais',
}
const types = ['inspectDeck', 'rollTwice', 'transmute'] as const

/** Quantas unidades a troca pede (CONTRATO, lote 8). */
const UNITS = 2

/** Escolha das duas unidades; se combinam, quem confere é o backend (D-212). */
function TransmuteForm({
  player,
  cards,
  pending,
  onConfirm,
}: {
  player: PlayerState
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onConfirm: (cardIds: string[]) => void
}) {
  const [chosen, setChosen] = useState<Record<string, number>>({})
  // Categoria do item no catálogo: dado de exibição, como nos boosters (D-62).
  const materials = player.inventory.flatMap(({ cardId, quantity }) => {
    const card = cards.get(cardId)
    return card?.type === 'item' && card.itemCategory === 'material'
      ? [{ cardId, quantity, card }]
      : []
  })
  const cardIds = materials.flatMap(({ cardId }) =>
    Array<string>(chosen[cardId] ?? 0).fill(cardId),
  )
  return (
    <>
      <p>{`Escolha ${UNITS} unidades da mesma raridade: ${cardIds.length} de ${UNITS}.`}</p>
      <ul className="transmute">
        {materials.map(({ cardId, quantity, card }) => (
          <li key={cardId}>
            <label>
              {`${card.name} · ${rarityLabels[card.rarity]} (você tem ${quantity})`}
              <select
                value={chosen[cardId] ?? 0}
                disabled={pending}
                onChange={(event) =>
                  setChosen({ ...chosen, [cardId]: Number(event.target.value) })
                }
              >
                {Array.from(
                  { length: Math.min(quantity, UNITS) + 1 },
                  (_, count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ),
                )}
              </select>
            </label>
          </li>
        ))}
      </ul>
      <div className="zone-choice__actions">
        <button
          type="button"
          disabled={pending || cardIds.length !== UNITS}
          onClick={() => onConfirm(cardIds)}
        >
          Trocar
        </button>
      </div>
    </>
  )
}

/** Ações que abrem a janela de escolha (REQ-372), quando o backend as oferece. */
export function SpecializationActions({
  player,
  cards,
  pending,
  onAction,
}: {
  player: PlayerState
  cards: ReadonlyMap<string, Card>
  pending: boolean
  onAction: (action: SpecializationAction) => void
}) {
  const [transmuting, setTransmuting] = useState(false)
  const offered = types.filter((type) => player.availableActions.includes(type))
  if (offered.length === 0) return null
  return (
    <div className="specialization-actions">
      {offered.map((type) => (
        <Tooltip key={type} text={actionCatalog[type]}>
          {(trigger) => (
            <button
              {...trigger}
              type="button"
              disabled={pending}
              onClick={() =>
                type === 'transmute' ? setTransmuting(true) : onAction({ type })
              }
            >
              {labels[type]}
            </button>
          )}
        </Tooltip>
      ))}
      <Modal
        open={transmuting && offered.includes('transmute')}
        title={labels.transmute}
        onClose={() => setTransmuting(false)}
      >
        <TransmuteForm
          player={player}
          cards={cards}
          pending={pending}
          onConfirm={(cardIds) => {
            setTransmuting(false)
            onAction({ type: 'transmute', cardIds })
          }}
        />
      </Modal>
    </div>
  )
}
