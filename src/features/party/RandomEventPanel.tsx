import { useEffect, useRef, useState } from 'react'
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
import { paymentChoices, pickKey, type PickedCopies } from './eventPayment'
import { LeaveAction } from './LeaveAction'
import { Carousel } from '../../ui/Carousel'
import { FramedCard } from '../../ui/cards/FramedCard'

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

type HandCopy = NonNullable<Receipt['handCards']>[number]

/**
 * Cartas pagas e escolhidas, inteiras, dentro da área de soltar (REQ-354).
 * A paga é só leitura; a escolhida sai do pagamento ao clicar.
 */
function PaymentCards({
  paid,
  chosen,
  cards,
  onRemove,
}: {
  paid: readonly HandCopy[]
  chosen: readonly HandCopy[]
  cards: Cards
  onRemove?: (copyId: string) => void
}) {
  if (paid.length + chosen.length === 0) return null
  const face = (cardId: string) => {
    const card = cards.get(cardId)
    return (
      <span className="payment-card__face" aria-hidden="true" inert>
        {card && <FramedCard card={card} eventView="inGame" />}
      </span>
    )
  }
  return (
    <Carousel label={chosen.length ? 'Cartas escolhidas' : 'Cartas pagas'}>
      {paid.map(({ copyId, cardId }) => (
        <li key={copyId} className="payment-card" data-paid="">
          <span className="payment-card__name">
            Paga: {nameOf(cards, cardId, cardId)}
          </span>
          {face(cardId)}
        </li>
      ))}
      {chosen.map(({ copyId, cardId }) => (
        <li key={copyId} className="payment-card">
          <button
            type="button"
            aria-label={`Tirar ${nameOf(cards, cardId, cardId)} (${copyId}) do pagamento`}
            onClick={() => onRemove?.(copyId)}
          >
            {face(cardId)}
          </button>
        </li>
      ))}
    </Carousel>
  )
}

function RequirementPayment({
  progress,
  requirement,
  player,
  cards,
  pending,
  copyIds,
  paid,
  onPick,
  onPay,
}: {
  /** Cartas da mão já pagas neste requisito (REQ-354). */
  paid: readonly HandCopy[]
  progress: Encounter['requirements'][number]
  requirement:
    NonNullable<Encounter['card']>['requirements'][number] | undefined
  player: Player
  cards: Cards
  pending: boolean
  /** Cópias da mão já escolhidas; também mudam pelo mini menu (REQ-336). */
  copyIds: string[]
  onPick: (copyIds: string[]) => void
  onPay: (payment: PayAction['payment']) => void
}) {
  const [over, setOver] = useState(false)
  const [slots, setSlots] = useState<EquipmentSlot[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const { amountDue } = progress
  const { random, hand, handCount, equipment, resources, single } =
    paymentChoices(progress, requirement, player)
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
  const payment = {
    ...(handCards.length > 0 && { handCards }),
    ...(equipmentSlots.length > 0 && { equipmentSlots }),
    ...(resourcePayment.length > 0 && { resources: resourcePayment }),
  }

  return (
    <fieldset disabled={pending}>
      <legend>Pagamento</legend>
      {random && <p>O jogo sorteia uma carta da mão.</p>}
      {handCount > 0 && hand.length > 0 && (
        <div
          className="event-drop"
          onDragOver={(e) => {
            if (
              !pending &&
              e.dataTransfer.types.includes('application/x-hand-copy')
            ) {
              e.preventDefault()
              setOver(true)
            }
          }}
          onDragLeave={() => setOver(false)}
          data-over={over || undefined}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            const id = e.dataTransfer.getData('application/x-hand-copy')
            if (pending || !hand.some((c) => c.copyId === id)) return
            if (single) onPay({ handCards: [id] })
            else if (!handCards.includes(id) && handCards.length < handCount)
              onPick([...handCards, id])
          }}
        >
          <strong>
            {single ? 'Solte aqui para pagar' : 'Solte aqui para selecionar'}
          </strong>
          <span>
            {single
              ? 'Arraste uma carta destacada da mão ou clique nela.'
              : `Escolha ${handCount} da mão: arraste ou clique na carta.`}
          </span>
          <PaymentCards
            paid={paid}
            chosen={
              single ? [] : hand.filter((c) => handCards.includes(c.copyId))
            }
            cards={cards}
            onRemove={(copyId) =>
              onPick(handCards.filter((id) => id !== copyId))
            }
          />
        </div>
      )}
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
      {/* REQ-336: com uma carta só, soltar ou "Pagar com esta carta" já paga. */}
      {!(single && hand.length > 0) && (
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onPay(Object.keys(payment).length ? payment : undefined)
          }
        >
          Pagar requisito
        </button>
      )}
    </fieldset>
  )
}

type PickProps = {
  picked: PickedCopies
  onPick: (key: string, copyIds: string[]) => void
}

function EncounterControls({
  encounter,
  player,
  canAct,
  cards,
  pending,
  onAction,
  error,
  picked,
  onPick,
}: PickProps & {
  encounter: Encounter
  player: Player
  canAct: boolean
  cards: Cards
  pending: boolean
  onAction: (action: RandomEventAction) => void
  error: Error | null
}) {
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
          <ul
            className="event-requirements"
            aria-label="Progresso dos requisitos"
          >
            {encounter.requirements.map((progress) => {
              const { requirementId, remaining, status, amountDue } = progress
              const requirement = card.requirements.find(
                ({ id }) => id === requirementId,
              )
              const paidCards = encounter.payments
                .filter((p) => p.requirementId === requirementId)
                .flatMap((p) => p.handCards ?? [])
              const paid = paidCards.length
              const paying = allowed('payEventRequirement') && progress.payable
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
                  {!paying && paid > 0 && (
                    <div className="event-drop" data-paid="">
                      <PaymentCards
                        paid={paidCards}
                        chosen={[]}
                        cards={cards}
                      />
                    </div>
                  )}
                  {paying && (
                    <RequirementPayment
                      progress={progress}
                      requirement={requirement}
                      player={player}
                      cards={cards}
                      pending={pending}
                      paid={paidCards}
                      copyIds={picked[pickKey(id, requirementId)] ?? []}
                      onPick={(copyIds) =>
                        onPick(pickKey(id, requirementId), copyIds)
                      }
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
          <div className="event-actions">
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
              <LeaveAction
                kind="giveUpEvent"
                pending={pending}
                onConfirm={() => send('giveUpEvent')}
              />
            )}
            {canEscape && (
              <>
                <LeaveAction
                  kind="escapeEvent"
                  escape={escape}
                  pending={pending}
                  onConfirm={() => send('escapeEvent')}
                />
                <span>
                  Fuga: <ResourceIcon resource="vigor" inline />{' '}
                  {escape.vigorCost} de Vigor ·{' '}
                  {escape.automatic
                    ? 'automática'
                    : `limiar ${escape.threshold}`}
                </span>
              </>
            )}
          </div>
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
  picked,
  onPick,
}: PickProps & {
  party: Party
  host: PartyMember | undefined
  cards: Cards
  pending: boolean
  onAction: (action: RandomEventAction) => void
  error: Error | null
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
        picked={picked}
        onPick={onPick}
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
  const panel = useRef<HTMLElement>(null)
  // REQ-342: o foco sai da mão, cuja carta ampliada cobriria "Voltar ao mapa".
  useEffect(() => panel.current?.focus({ preventScroll: true }), [])
  return (
    <>
      <section
        ref={panel}
        tabIndex={-1}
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
        {/* REQ-342: dentro do painel, no centro e longe da mão. */}
        <button
          type="button"
          className="campaign-primary campaign-leave"
          onClick={onLeave}
        >
          Voltar ao mapa
        </button>
      </section>
      {result.resolution !== 'escaped' && (
        <PhaseTimeline phase={result.resolution} />
      )}
    </>
  )
}
