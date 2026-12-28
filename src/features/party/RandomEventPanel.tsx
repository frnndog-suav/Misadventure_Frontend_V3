import { useState, type ReactNode } from 'react'
import type { Card, EquipmentSlot } from '../../api/catalog'
import {
  ActionNotAllowedError,
  type Party,
  type PartyMember,
} from '../../api/parties'
import type { RandomEventAction } from '../../api/randomEvents'
import { DetailEventCard } from '../../ui/cards/DetailEventCard'
import { categoryCatalog } from '../../ui/categories'
import { Term } from '../../ui/Term'
import { ResourceIcon } from '../../ui/ResourceIcon'
import { requirementResource } from '../../ui/resourceIcons'
import { nameOf } from './cardNames'

type Encounter = NonNullable<Party['randomEventEncounter']>
type Player = PartyMember['player']
type Cards = ReadonlyMap<string, Card>
type PayAction = Extract<RandomEventAction, { type: 'payEventRequirement' }>
type Receipt = Encounter['payments'][number]

const requirementStatus = {
  unpaid: 'Pendente',
  partial: 'Parcial',
  paid: 'Pago',
  check: 'Verificação',
}

const resultText = {
  requirementsMet: 'Êxito',
  gaveUp: 'Revés por desistência',
  escapeSucceeded: 'Fuga bem-sucedida',
  escapeFailed: 'Revés por falha na fuga',
  timedOut: 'Revés por tempo esgotado',
}

function Receipts({ payments, cards }: { payments: Receipt[]; cards: Cards }) {
  if (!payments.length) return null
  return (
    <ul aria-label="Recibos de pagamento">
      {payments.map((receipt, index) => (
        <li key={index}>
          {receipt.requirementId}
          {receipt.gold !== undefined && (
            <span>
              {' · '}
              <ResourceIcon resource="gold" inline /> Ouro {receipt.gold}
            </span>
          )}
          {receipt.health !== undefined && (
            <span>
              {' · '}
              <ResourceIcon resource="health" inline /> Vida {receipt.health}
            </span>
          )}
          {receipt.vigor !== undefined && (
            <span>
              {' · '}
              <ResourceIcon resource="vigor" inline /> Vigor {receipt.vigor}
            </span>
          )}
          {receipt.handCards?.map(({ copyId, cardId }) => (
            <span key={copyId}>
              {' '}
              · {nameOf(cards, cardId, cardId)} ({copyId})
            </span>
          ))}
          {receipt.movedAttributeCards?.map(({ copyId, cardId }) => (
            <span key={copyId}>
              {' '}
              · Movida {nameOf(cards, cardId, cardId)} ({copyId})
            </span>
          ))}
          {receipt.equipment?.map(({ slot, cardId }) => (
            <span key={slot}>
              {' '}
              · {nameOf(cards, cardId, cardId)} ({categoryCatalog[slot].label})
            </span>
          ))}
          {receipt.resources?.map(({ cardId, copies }) => (
            <span key={cardId}>
              {' '}
              · {copies} × {nameOf(cards, cardId, cardId)}
            </span>
          ))}
        </li>
      ))}
    </ul>
  )
}

function RequirementPayment({
  progress,
  requirement,
  player,
  cards,
  pending,
  onPay,
}: {
  progress: Encounter['requirements'][number]
  requirement:
    NonNullable<Encounter['card']>['requirements'][number] | undefined
  player: Player
  cards: Cards
  pending: boolean
  onPay: (payment: PayAction['payment']) => void
}) {
  const [copyIds, setCopyIds] = useState<string[]>([])
  const [slots, setSlots] = useState<EquipmentSlot[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const {
    handCardSelection,
    eligibleHandCopyIds,
    eligibleEquipmentSlots,
    eligibleResourceCardIds,
    remaining,
    amountDue,
  } = progress
  const random = handCardSelection === 'random'
  const hand =
    handCardSelection === 'choose'
      ? player.handCopies.filter(({ copyId }) =>
          eligibleHandCopyIds.includes(copyId),
        )
      : []
  const equipment = random ? [] : eligibleEquipmentSlots
  const resources = random
    ? []
    : [...new Set(eligibleResourceCardIds)]
        .map((cardId) => ({
          cardId,
          quantity: player.inventory.reduce(
            (total, slot) =>
              total + (slot.cardId === cardId ? slot.quantity : 0),
            0,
          ),
        }))
        .filter(({ quantity }) => quantity > 0)
  const handCount =
    handCardSelection !== 'choose'
      ? 0
      : requirement?.kind === 'manipulateAttributeCards'
        ? remaining && 'copies' in remaining
          ? remaining.copies
          : (amountDue ?? requirement.count)
        : 1
  const slotCount = equipment.length
    ? (amountDue ??
      (requirement?.kind === 'abandonEquipment' ? requirement.count : 1))
    : 0
  const resourceCount = resources.length
    ? (amountDue ??
      (requirement?.kind === 'offerResources'
        ? requirement.requirements.reduce(
            (total, entry) => total + entry.count,
            0,
          )
        : null))
    : null
  const handCards = copyIds.filter((id) =>
    hand.some(({ copyId }) => copyId === id),
  )
  const equipmentSlots = slots.filter((slot) => equipment.includes(slot))
  const resourcePayment = resources
    .map(({ cardId, quantity }) => ({
      cardId,
      copies: Math.min(quantity, quantities[cardId] ?? 0),
    }))
    .filter(({ copies }) => copies > 0)
  const resourceTotal = resourcePayment.reduce(
    (total, { copies }) => total + copies,
    0,
  )
  const valid =
    handCards.length === handCount &&
    equipmentSlots.length === slotCount &&
    (resourceCount === null
      ? !resources.length || resourceTotal > 0
      : resourceTotal === resourceCount)
  const single = handCount === 1 && !equipment.length && !resources.length
  const payment = {
    ...(handCards.length > 0 && { handCards }),
    ...(equipmentSlots.length > 0 && { equipmentSlots }),
    ...(resourcePayment.length > 0 && { resources: resourcePayment }),
  }

  return (
    <fieldset disabled={pending}>
      <legend>Pagamento</legend>
      {random && <p>O jogo sorteia uma carta da mão.</p>}
      {handCount > 0 && <p>Escolha {handCount} da mão.</p>}
      {handCount > 0 && hand.length > 0 && (
        <div
          className="event-drop"
          onDragOver={(e) => {
            if (
              !pending &&
              e.dataTransfer.types.includes('application/x-hand-copy')
            )
              e.preventDefault()
          }}
          onDrop={(e) => {
            e.preventDefault()
            const id = e.dataTransfer.getData('application/x-hand-copy')
            if (pending || !hand.some((c) => c.copyId === id)) return
            if (single) onPay({ handCards: [id] })
            else if (!handCards.includes(id) && handCards.length < handCount)
              setCopyIds([...handCards, id])
          }}
        >
          {single ? 'Solte aqui para pagar' : 'Solte aqui para selecionar'}
        </div>
      )}
      {hand.map(({ copyId, cardId }) => (
        <label key={copyId}>
          <input
            type="checkbox"
            checked={handCards.includes(copyId)}
            disabled={
              !handCards.includes(copyId) && handCards.length >= handCount
            }
            onChange={(e) =>
              setCopyIds(
                e.target.checked
                  ? [...handCards, copyId]
                  : handCards.filter((id) => id !== copyId),
              )
            }
          />
          {nameOf(cards, cardId, cardId)} ({copyId})
        </label>
      ))}
      {slotCount > 0 && <p>Escolha {slotCount} entre os equipamentos.</p>}
      {equipment.map((slot) => (
        <label key={slot}>
          <input
            type="checkbox"
            checked={equipmentSlots.includes(slot)}
            disabled={
              !equipmentSlots.includes(slot) &&
              equipmentSlots.length >= slotCount
            }
            onChange={(e) =>
              setSlots(
                e.target.checked
                  ? [...equipmentSlots, slot]
                  : equipmentSlots.filter((id) => id !== slot),
              )
            }
          />
          {categoryCatalog[slot].label}{' '}
          {nameOf(cards, player.equipment[slot] ?? '', '')}
        </label>
      ))}
      {resourceCount !== null && (
        <p>Escolha {resourceCount} entre os recursos.</p>
      )}
      {resources.map(({ cardId, quantity }) => (
        <label key={cardId}>
          {nameOf(cards, cardId, cardId)} (até {quantity})
          <input
            type="number"
            min={0}
            max={quantity}
            step={1}
            value={Math.min(quantity, quantities[cardId] ?? 0)}
            onChange={(e) =>
              setQuantities({
                ...quantities,
                [cardId]: Math.min(
                  quantity,
                  Math.max(0, Math.trunc(e.target.valueAsNumber || 0)),
                ),
              })
            }
          />
        </label>
      ))}
      <button
        type="button"
        disabled={!valid}
        onClick={() => onPay(Object.keys(payment).length ? payment : undefined)}
      >
        Pagar requisito
      </button>
    </fieldset>
  )
}

function EncounterControls({
  encounter,
  player,
  canAct,
  cards,
  pending,
  onAction,
  error,
  status,
}: {
  encounter: Encounter
  player: Player
  canAct: boolean
  cards: Cards
  pending: boolean
  onAction: (action: RandomEventAction) => void
  error: Error | null
  status?: ReactNode
}) {
  const [confirmation, setConfirmation] = useState<
    'giveUpEvent' | 'escapeEvent' | null
  >(null)
  const { card, id, escape } = encounter
  const allowed = (type: RandomEventAction['type']) =>
    canAct && player.availableActions.includes(type)
  const canEscape = allowed('escapeEvent') && escape !== null
  const send = (
    type: 'revealEvent' | 'resolveEvent' | 'giveUpEvent' | 'escapeEvent',
  ) => onAction({ type, encounterId: id })

  return (
    <section
      className="campaign-panel campaign-encounter"
      aria-label="Evento aleatório"
    >
      <h2>
        {encounter.phase === 'anticipation'
          ? 'Antecipação'
          : 'Evento aleatório'}
      </h2>
      {/* REQ-210: verso com estampa reflexiva; clicável quando o backend permite revelar. */}
      {allowed('revealEvent') ? (
        <button
          type="button"
          className="event-card-back"
          disabled={pending}
          onClick={() => send('revealEvent')}
        >
          Revelar carta
        </button>
      ) : (
        encounter.phase === 'anticipation' && (
          <div className="event-card-back">
            <p>A carta está oculta.</p>
          </div>
        )
      )}
      {encounter.phase !== 'anticipation' && card && (
        <>
          <div className="campaign-reveal">
            {/* REQ-245: in-game, sem desfechos até o backend decidir. */}
            <DetailEventCard card={card} />
          </div>
          <ul aria-label="Progresso dos requisitos">
            {encounter.requirements.map((progress) => {
              const { requirementId, remaining, status, amountDue } = progress
              const requirement = card.requirements.find(
                ({ id }) => id === requirementId,
              )
              const paid = encounter.payments
                .filter((p) => p.requirementId === requirementId)
                .reduce((sum, p) => sum + (p.handCards?.length ?? 0), 0)
              const left =
                remaining &&
                ('copies' in remaining
                  ? remaining.copies
                  : remaining.any +
                    Object.values(remaining.specific).reduce(
                      (a, b) => a + b,
                      0,
                    ))
              const resource = requirement && requirementResource(requirement)
              return (
                <li key={requirementId}>
                  <p>
                    {resource && <ResourceIcon resource={resource} inline />}{' '}
                    {requirement?.text ?? requirementId} ·{' '}
                    {requirementStatus[status]}
                  </p>
                  {left != null && (
                    <p className="event-count" aria-live="polite">
                      <span key={paid + '-' + left}>
                        Pagas: {paid} · Restantes: {left}
                      </span>
                    </p>
                  )}
                  {remaining &&
                    ('copies' in remaining ? (
                      <p>Cópias restantes: {remaining.copies}</p>
                    ) : (
                      <p>
                        Restam{' '}
                        {Object.entries(remaining.specific).map(
                          ([attribute, count]) => (
                            <span key={attribute}>
                              {count}{' '}
                              <Term
                                id={
                                  attribute as keyof typeof remaining.specific
                                }
                              />{' '}
                              ·{' '}
                            </span>
                          ),
                        )}
                        {remaining.any} de qualquer atributo.
                      </p>
                    ))}
                  {amountDue !== null && <p>Quantidade devida: {amountDue}</p>}
                  {allowed('payEventRequirement') && progress.payable && (
                    <RequirementPayment
                      progress={progress}
                      requirement={requirement}
                      player={player}
                      cards={cards}
                      pending={pending}
                      onPay={(payment) =>
                        onAction({
                          type: 'payEventRequirement',
                          encounterId: id,
                          requirementId,
                          ...(payment && { payment }),
                        })
                      }
                    />
                  )}
                </li>
              )
            })}
          </ul>
          <Receipts payments={encounter.payments} cards={cards} />
          {allowed('resolveEvent') && (
            <button
              type="button"
              disabled={pending}
              onClick={() => send('resolveEvent')}
            >
              Resolver evento
            </button>
          )}
          {allowed('giveUpEvent') && (
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmation('giveUpEvent')}
            >
              Desistir
            </button>
          )}
          {canEscape && (
            <>
              <p>
                Fuga: <ResourceIcon resource="vigor" inline />{' '}
                {escape.vigorCost} de Vigor ·{' '}
                {escape.automatic ? 'automática' : `limiar ${escape.threshold}`}
              </p>
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmation('escapeEvent')}
              >
                Fugir
              </button>
            </>
          )}
          {confirmation && allowed(confirmation) && (
            <div
              role="group"
              aria-label={
                confirmation === 'escapeEvent'
                  ? 'Confirmar fuga'
                  : 'Confirmar desistência'
              }
            >
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  send(confirmation)
                  setConfirmation(null)
                }}
              >
                {confirmation === 'escapeEvent'
                  ? 'Confirmar fuga'
                  : 'Confirmar desistência'}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmation(null)}
              >
                Cancelar
              </button>
            </div>
          )}
          {error instanceof ActionNotAllowedError &&
            error.reason === 'eventMinimumNotMet' && (
              <ul aria-label="Mínimos não atingidos" role="alert">
                {error.checks?.map(
                  ({ requirementId, stat, minimum, actual }) => (
                    <li key={requirementId}>
                      {stat === 'peak' ? (
                        <>
                          <ResourceIcon resource="peak" inline /> Pico
                        </>
                      ) : stat === 'vigor' ? (
                        <>
                          <ResourceIcon resource="vigor" inline /> Vigor
                        </>
                      ) : (
                        <Term id={stat} />
                      )}
                      {' — mínimo '}
                      {minimum}, atual {actual}
                    </li>
                  ),
                )}
              </ul>
            )}
        </>
      )}
      {status}
    </section>
  )
}

const phaseLabel = {
  anticipation: 'Antecipação',
  encounter: 'Encontro',
  success: 'Êxito',
  setback: 'Revés',
} satisfies Record<Encounter['phase'], string>

/** Linha do tempo das fases (README 14.3, REQ-210); a fase acesa vem do backend. */
function PhaseTimeline({ phase }: { phase: Encounter['phase'] }) {
  return (
    <ol className="event-timeline" aria-label="Fases do evento">
      {Object.entries(phaseLabel).map(([id, label]) => (
        <li
          key={id}
          data-phase={id}
          aria-current={id === phase ? 'step' : undefined}
        >
          {label}
        </li>
      ))}
    </ol>
  )
}

/** Encontro em andamento: controles e linha do tempo (REQ-57, REQ-58, REQ-210). */
export function RandomEventEncounter({
  party,
  host,
  cards,
  pending,
  onAction,
  error,
  status,
}: {
  party: Party
  host: PartyMember | undefined
  cards: Cards
  pending: boolean
  onAction: (action: RandomEventAction) => void
  error: Error | null
  status?: ReactNode
}) {
  const encounter = party.randomEventEncounter
  const owner = party.members.find(({ id }) => id === encounter?.memberId)
  if (!encounter || !owner) return null
  return (
    <>
      <EncounterControls
        key={encounter.id}
        encounter={encounter}
        player={owner.player}
        canAct={owner.id === host?.id && owner.id === party.turn.memberId}
        cards={cards}
        pending={pending}
        onAction={onAction}
        error={error}
        status={status}
      />
      <PhaseTimeline phase={encounter.phase} />
    </>
  )
}

export type RandomEventOutcome = NonNullable<
  PartyMember['player']['lastRandomEvent']
>

/** REQ-299: desfecho do encontro, no palco até "Voltar ao mapa". */
export function RandomEventResult({
  result,
  cards,
  onLeave,
}: {
  result: RandomEventOutcome
  cards: Cards
  onLeave: () => void
}) {
  const resultCard = cards.get(result.cardId)
  return (
    <>
      <section
        className="campaign-panel campaign-outcome"
        aria-label="Resultado do último evento"
      >
        <div>
          <h2>{resultText[result.cause]}</h2>
          <p>{nameOf(cards, result.cardId, result.cardId)}</p>
        </div>
        {/* REQ-245: só o desfecho decidido (nenhum na fuga). */}
        {resultCard?.type === 'randomEvent' && (
          <div className="campaign-reveal">
            <DetailEventCard card={resultCard} resolution={result.resolution} />
          </div>
        )}
        <div>
          <p>
            Reposição: {result.replacement.drawn} de{' '}
            {result.replacement.requested} cartas.
          </p>
          <p>
            <ResourceIcon resource="peak" inline /> Variação de Pico:{' '}
            {result.peakDelta}
          </p>
          {result.escape && (
            <>
              <p>
                <ResourceIcon resource="vigor" inline /> Vigor gasto:{' '}
                {result.escape.vigorSpent}
              </p>
              {result.escape.naturalRoll === null ? (
                <p>Fuga automática</p>
              ) : (
                <p>
                  Rolagem {result.escape.naturalRoll} · total{' '}
                  {result.escape.total} · limiar {result.escape.threshold}
                </p>
              )}
              <p>PA perdidos: {result.escape.actionPointsLost}</p>
              <p>
                Dívida de PA na próxima vez:{' '}
                {result.escape.nextTurnActionPointDebtAdded}
              </p>
            </>
          )}
          <Receipts payments={result.payments} cards={cards} />
        </div>
      </section>
      {result.resolution !== 'escaped' && (
        <PhaseTimeline phase={result.resolution} />
      )}
      <button type="button" className="campaign-primary" onClick={onLeave}>
        Voltar ao mapa
      </button>
    </>
  )
}
