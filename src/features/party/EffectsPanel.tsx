import { useId, useState } from 'react'
import type { Cost } from '../../api/effects'
import type { Card, ClassDefinition } from '../../api/catalog'
import type { PlayerState, PrepareAction } from '../../api/parties'
import { effectMarkLabels } from '../../ui/labels'
import { effectSourceName, nameOf } from './cardNames'

type Cards = ReadonlyMap<string, Card>
type Activation = PlayerState['activatableEffects'][number]
const sourceLabels: Record<Activation['source'], string> = {
  inventory: 'Inventário',
  equipment: 'Equipamento',
  mount: 'Montaria',
  hand: 'Mão',
}
export type ActivateEffect = (
  action: Extract<PrepareAction, { operation: 'activate' }>,
  onSuccess: () => void,
) => void

function costLabel(cost: Cost): string {
  switch (cost.kind) {
    case 'consumeSelf':
      return 'Consumir esta carta'
    case 'discardFromHand':
      return (
        'Descartar da mão: ' +
        cost.requirements.reduce((n, r) => n + r.count, 0)
      )
    case 'discardHandDownTo':
      return 'Descartar até restarem ' + cost.leave
    case 'discardWholeHand':
      return 'Descartar a mão inteira'
    case 'donateLife':
      return (
        'Vida: ' + (typeof cost.amount === 'number' ? cost.amount : 'variável')
      )
    case 'payGold':
      return (
        'Ouro: ' + (typeof cost.amount === 'number' ? cost.amount : 'variável')
      )
    case 'spendVigor':
      return (
        'Vigor: ' + (typeof cost.amount === 'number' ? cost.amount : 'variável')
      )
    case 'reducePeak':
      return 'Pico: ' + (cost.amount ?? cost.percent + '%')
    case 'abandonEquipment':
      return 'Abandonar equipamentos: ' + cost.count
    case 'offerResources':
      return (
        'Oferecer recursos: ' +
        cost.requirements.reduce((n, r) => n + r.count, 0)
      )
    case 'manipulateAttributeCards':
      return 'Cartas de atributo: ' + cost.count
  }
}

export function EffectActivation({
  activation,
  hand,
  cards,
  pending,
  onActivate,
  button,
  allyName = (id) => id,
}: {
  /** Nome de quem pode receber o efeito (REQ-372). */
  allyName?: (id: string) => string
  /** Texto do botão; no mini menu, "Ativar efeito {n}" (REQ-296). */
  button?: string
  activation: Activation
  hand: PlayerState['hand']
  cards: Cards
  pending: boolean
  onActivate: ActivateEffect
}) {
  const { cardId, effectIndex, source, handPayment, allyTargetIds } = activation
  const [recipient, setRecipient] = useState('')
  // Só um id ainda oferecido vai no pedido.
  const targetMemberId = allyTargetIds.find((id) => id === recipient)
  const [confirming, setConfirming] = useState(false)
  const [selected, setSelected] = useState<Record<number, number[]>>({})
  const copies = new Map<string, number>()
  const handCopies = hand.map((id, index) => {
    const copy = (copies.get(id) ?? 0) + 1
    copies.set(id, copy)
    return { id, index, copy }
  })
  const choices =
    handPayment === null
      ? []
      : (handPayment.choices?.toSorted((a, b) => a.costIndex - b.costIndex) ?? [
          { ...handPayment, costIndex: 0, eligibleCardIds: hand },
        ])
  const usedCopies = new Set(Object.values(selected).flat())
  const handCards = choices.flatMap(({ costIndex }) =>
    handCopies
      .filter(({ index }) => selected[costIndex]?.includes(index))
      .map(({ id }) => id),
  )
  const paymentReady =
    handPayment === null ||
    (handCards.length === handPayment.count &&
      choices.every(
        ({ costIndex, count }) => selected[costIndex]?.length === count,
      ))
  const name = nameOf(cards, cardId, cardId)
  const card = cards.get(cardId)
  const effect =
    card && 'effects' in card ? card.effects[effectIndex] : undefined

  return (
    <li>
      <p>
        {sourceLabels[source]} · {name}
      </p>
      {effect && <p>{effect.text}</p>}
      {effect?.cost.length ? (
        <p>Custo: {effect.cost.map(costLabel).join(' · ')}</p>
      ) : null}
      {choices.map(({ costIndex, count, text, eligibleCardIds }) => {
        const selectedForCost = selected[costIndex] ?? []
        return (
          <fieldset key={costIndex} disabled={pending}>
            <legend>{text}</legend>
            {handCopies
              .filter(({ id }) => eligibleCardIds.includes(id))
              .map(({ id, index, copy }) => {
                const checked = selectedForCost.includes(index)
                return (
                  <label key={index}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={
                        !checked &&
                        (selectedForCost.length >= count ||
                          usedCopies.has(index))
                      }
                      onChange={() =>
                        setSelected({
                          ...selected,
                          [costIndex]: checked
                            ? selectedForCost.filter((i) => i !== index)
                            : [...selectedForCost, index],
                        })
                      }
                    />
                    {nameOf(cards, id, id)} (cópia {copy})
                  </label>
                )
              })}
          </fieldset>
        )
      })}
      {allyTargetIds.length > 0 && (
        <label>
          Quem recebe{' '}
          <select
            value={targetMemberId ?? ''}
            disabled={pending}
            onChange={(event) => setRecipient(event.target.value)}
          >
            <option value="">Você</option>
            {allyTargetIds.map((id) => (
              <option key={id} value={id}>
                {allyName(id)}
              </option>
            ))}
          </select>
        </label>
      )}
      {confirming && (
        <p>
          Ativar {name} (efeito {effectIndex + 1})?
        </p>
      )}
      <div className="effect-confirm">
        <button
          type="button"
          disabled={pending || effect === undefined || !paymentReady}
          onClick={() => {
            setConfirming(!confirming)
            if (confirming)
              onActivate(
                {
                  type: 'prepare',
                  operation: 'activate',
                  cardId,
                  effectIndex,
                  ...(handPayment === null ? {} : { payment: { handCards } }),
                  ...(targetMemberId !== undefined && { targetMemberId }),
                },
                () => setSelected({}),
              )
          }}
        >
          {confirming
            ? 'Sim'
            : (button ?? `Ativar ${name} — efeito ${effectIndex + 1}`)}
        </button>
        {confirming && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            Não
          </button>
        )}
      </div>
    </li>
  )
}

export function EffectsPanel({
  player,
  cards,
  classes = [],
  pending,
  onActivate,
  allyName,
}: {
  allyName?: (id: string) => string
  player: PlayerState
  cards: Cards
  /** Para o nome da especialização que originou um status (REQ-369). */
  classes?: readonly ClassDefinition[]
  pending: boolean
  onActivate?: ActivateEffect
}) {
  const statusId = useId()
  const activationId = useId()
  return (
    <>
      <section aria-labelledby={statusId}>
        <h3 id={statusId}>Status</h3>
        {player.statuses.length === 0 ? (
          <p>Nenhum status ativo.</p>
        ) : (
          <ul>
            {player.statuses.map(
              ({
                statusId,
                sourceCardId,
                sourceSpecialization,
                mark,
                text,
                remaining,
              }) => (
                <li key={statusId}>
                  <strong>{effectMarkLabels[mark]}</strong>
                  <p>{text}</p>
                  <p>
                    Origem:{' '}
                    {effectSourceName(
                      { cardId: sourceCardId, ...sourceSpecialization },
                      cards,
                      classes,
                    )}
                  </p>
                  {remaining !== null && <p>Restantes: {remaining}</p>}
                </li>
              ),
            )}
          </ul>
        )}
      </section>
      {onActivate !== undefined &&
        player.availableActions.includes('prepare') &&
        player.activatableEffects.length > 0 && (
          <section aria-labelledby={activationId}>
            <h3 id={activationId}>Ativar efeitos</h3>
            <ul key={JSON.stringify(player.hand)}>
              {player.activatableEffects.map((activation) => (
                <EffectActivation
                  key={JSON.stringify([
                    activation.source,
                    activation.cardId,
                    activation.effectIndex,
                    activation.handPayment,
                  ])}
                  activation={activation}
                  hand={player.hand}
                  cards={cards}
                  pending={pending}
                  onActivate={onActivate}
                  allyName={allyName}
                />
              ))}
            </ul>
          </section>
        )}
    </>
  )
}
