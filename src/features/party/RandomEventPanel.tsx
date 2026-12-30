import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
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
import { useHandDrop } from './handDrag'
import { nameOf } from './cardNames'
import { paymentChoices, pickKey, type PickedCopies } from './eventPayment'
import { LeaveAction } from './LeaveAction'
import { Carousel } from '../../ui/Carousel'
import { FramedCard } from '../../ui/cards/FramedCard'
import { OutcomeBlock } from '../../ui/cards/RandomEventFace'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { measurePayment, type PaymentBoxes } from './paymentBoxes'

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

/**
 * O que já foi pago além das cartas da mão, que ficam na área de pagamento
 * (T-406): sem identificador de requisito nem de cópia.
 */
function OtherPayments({
  payments,
  cards,
  result = false,
}: {
  payments: Receipt[]
  cards: Cards
  /** No resultado, nenhuma carta usada é listada (D-197). */
  result?: boolean
}) {
  const items = payments.flatMap((receipt, index): [string, ReactNode][] => [
    ...(['gold', 'health', 'vigor'] as const).flatMap(
      (resource): [string, ReactNode][] =>
        receipt[resource] === undefined
          ? []
          : [
              [
                `${index}:${resource}`,
                <>
                  <ResourceIcon resource={resource} inline />{' '}
                  {resourceName[resource]} {receipt[resource]}
                </>,
              ],
            ],
    ),
    ...(result ? [] : (receipt.movedAttributeCards ?? [])).map(
      ({ copyId, cardId }): [string, ReactNode] => [
        `${index}:${copyId}`,
        `Movida: ${nameOf(cards, cardId, cardId)}`,
      ],
    ),
    ...(receipt.equipment ?? []).map(
      ({ slot, cardId }): [string, ReactNode] => [
        `${index}:${slot}`,
        `${nameOf(cards, cardId, cardId)} (${categoryCatalog[slot].label})`,
      ],
    ),
    ...(receipt.resources ?? []).map(
      ({ cardId, copies }): [string, ReactNode] => [
        `${index}:${cardId}`,
        `${copies} × ${nameOf(cards, cardId, cardId)}`,
      ],
    ),
  ])
  if (items.length === 0) return null
  return (
    <ul className="event-paid" aria-label="Também pago">
      {items.map(([key, content]) => (
        <li key={key}>{content}</li>
      ))}
    </ul>
  )
}

const resourceName = { gold: 'Ouro', health: 'Vida', vigor: 'Vigor' }

/** O que falta pagar num requisito, numa linha só (T-406). */
function Due({ progress }: { progress: Encounter['requirements'][number] }) {
  const { remaining, status, amountDue } = progress
  if (status === 'paid' || (!remaining && amountDue === null))
    return requirementStatus[status]
  if (!remaining) return `Falta pagar ${amountDue}`
  if ('copies' in remaining)
    return remaining.copies === 1
      ? 'Falta 1 carta'
      : `Faltam ${remaining.copies} cartas`
  const parts: [string, ReactNode][] = [
    ...Object.entries(remaining.specific)
      .filter(([, count]) => count > 0)
      .map(([attribute, count]): [string, ReactNode] => [
        attribute,
        <>
          {count} <Term id={attribute as keyof typeof remaining.specific} />
        </>,
      ]),
    ...(remaining.any > 0
      ? [
          ['any', `${remaining.any} de qualquer atributo`] as [
            string,
            ReactNode,
          ],
        ]
      : []),
  ]
  if (parts.length === 0) return requirementStatus[status]
  return (
    <>
      Falta pagar{' '}
      {parts.map(([key, part], index) => (
        <span key={key}>
          {index > 0 && ' e '}
          {part}
        </span>
      ))}
    </>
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
        <li
          key={copyId}
          className="payment-card"
          data-paid=""
          data-payment-card={copyId}
        >
          <span className="payment-card__name">
            Paga: {nameOf(cards, cardId, cardId)}
          </span>
          {face(cardId)}
        </li>
      ))}
      {chosen.map(({ copyId, cardId }) => (
        <li key={copyId} className="payment-card" data-payment-card={copyId}>
          <button
            type="button"
            aria-label={`Tirar ${nameOf(cards, cardId, cardId)} do pagamento`}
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

  const { ref: dropRef, over } = useHandDrop({
    accepts: (id) =>
      !pending &&
      hand.some(({ copyId }) => copyId === id) &&
      (single || (!handCards.includes(id) && handCards.length < handCount)),
    drop: (id) =>
      single ? onPay({ handCards: [id] }) : onPick([...handCards, id]),
  })

  return (
    <fieldset disabled={pending}>
      <legend className="visually-hidden">Pagamento</legend>
      {random && <p>O jogo sorteia uma carta da mão.</p>}
      {handCount > 0 && hand.length > 0 && (
        <div
          ref={dropRef}
          className="event-drop"
          data-hand-drop=""
          data-over={over || undefined}
        >
          {/* T-406: o texto ensina a pagar e sai quando há cartas. */}
          {paid.length + (single ? 0 : handCards.length) === 0 && (
            <>
              <strong>
                {single
                  ? 'Solte aqui para pagar'
                  : 'Solte aqui para selecionar'}
              </strong>
              <span>
                {single
                  ? 'Arraste uma carta destacada da mão ou clique nela.'
                  : `Escolha ${handCount} da mão: arraste ou clique na carta.`}
              </span>
            </>
          )}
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
      {encounter.phase === 'anticipation' && <h2>Antecipação</h2>}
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
              const { requirementId } = progress
              const requirement = card.requirements.find(
                ({ id }) => id === requirementId,
              )
              const paidCards = encounter.payments
                .filter((p) => p.requirementId === requirementId)
                .flatMap((p) => p.handCards ?? [])
              const paying = allowed('payEventRequirement') && progress.payable
              const choices = paymentChoices(progress, requirement, player)
              const dropping =
                paying && choices.handCount > 0 && choices.hand.length > 0
              const resource = requirement && requirementResource(requirement)
              return (
                <li key={requirementId}>
                  <p className="event-due">
                    {resource && <ResourceIcon resource={resource} inline />}{' '}
                    <span>{requirement?.text ?? 'Requisito'}</span>{' '}
                    <strong aria-live="polite">
                      <span key={JSON.stringify(progress.remaining)}>
                        <Due progress={progress} />
                      </span>
                    </strong>
                  </p>
                  {!dropping && paidCards.length > 0 && (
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
          <OtherPayments payments={encounter.payments} cards={cards} />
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
              <LeaveAction
                kind="escapeEvent"
                escape={escape}
                pending={pending}
                onConfirm={() => send('escapeEvent')}
              />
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

const outcomePhase = { success: 'Êxito', setback: 'Revés', escaped: 'Fuga' }

/**
 * Fases do evento no topo do quadro (README 14.3, REQ-210, T-406). A fase e o
 * desfecho vêm do backend; fica montada entre o encontro e o resultado para a
 * luz correr de uma etapa à outra.
 */
export function EventPhases({
  phase,
}: {
  phase: Encounter['phase'] | RandomEventOutcome['resolution']
}) {
  const decided =
    phase === 'anticipation' || phase === 'encounter' ? undefined : phase
  const steps = [
    ['anticipation', 'Antecipação'],
    ['encounter', 'Encontro'],
    [decided ?? 'outcome', decided ? outcomePhase[decided] : 'Desfecho'],
  ] as const
  const current = decided ? 2 : phase === 'anticipation' ? 0 : 1
  return (
    <ol
      className="event-timeline"
      aria-label="Fases do evento"
      data-step={current}
      data-outcome={decided}
    >
      {steps.map(([id, label], index) => (
        <li
          key={index}
          data-phase={id}
          aria-current={index === current ? 'step' : undefined}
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
  onPaymentLeave,
}: PickProps & {
  party: Party
  host: PartyMember | undefined
  cards: Cards
  pending: boolean
  onAction: (action: RandomEventAction) => void
  error: Error | null
  /** Recebe a posição das cartas pagas quando o encontro sai da tela (T-391). */
  onPaymentLeave: (boxes: PaymentBoxes) => void
}) {
  useLayoutEffect(
    () => () => onPaymentLeave(measurePayment(document)),
    [onPaymentLeave],
  )
  const encounter = party.randomEventEncounter
  const owner = party.members.find(({ id }) => id === encounter?.memberId)
  if (!encounter || !owner) return null
  return (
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
  )
}

export type RandomEventOutcome = NonNullable<
  PartyMember['player']['lastRandomEvent']
>

/** Indicador do resultado com a própria ajuda (T-406). */
function Indicator({
  label,
  value,
  help,
}: {
  label: ReactNode
  value: string
  help: string
}) {
  return (
    <div>
      <dt>{label}</dt>
      <Tooltip text={help}>
        {(trigger) => (
          <dd {...trigger} tabIndex={0}>
            {value}
          </dd>
        )}
      </Tooltip>
    </div>
  )
}

function replacementHelp({
  drawn,
  requested,
}: RandomEventOutcome['replacement']) {
  const drew =
    requested === 0
      ? 'Nenhuma carta da mão foi usada nos requisitos.'
      : `Você comprou ${drawn} ${requested === 1 ? 'da 1 carta prevista' : `das ${requested} cartas previstas`}.`
  return `${drew} Ao fim do evento, você compra uma carta do deck de atributos por carta da mão usada nos requisitos, mesmo se desistir após pagar parte deles. Cartas gastas em efeitos não contam.`
}

const peakHelp =
  'O Pico é sua energia máxima. Ele limita o Vigor e influencia todos os modificadores. Este valor mostra quanto o evento aumentou ou diminuiu seu Pico. Aumentar o limite não recarrega o Vigor por si só.'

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
  const card = cards.get(result.cardId)
  const resultCard = card?.type === 'randomEvent' ? card : undefined
  const { peakDelta, replacement, escape, resolution } = result
  const panel = useRef<HTMLElement>(null)
  // REQ-342: o foco sai da mão, cuja carta ampliada cobriria "Voltar ao mapa".
  useEffect(() => panel.current?.focus({ preventScroll: true }), [])
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="campaign-panel campaign-outcome event-result"
      aria-label="Resultado do último evento"
      data-resolution={resolution}
    >
      {resultCard ? (
        <div className="campaign-reveal">
          <DetailEventCard
            card={resultCard}
            resolution={resolution}
            plainFace
          />
        </div>
      ) : (
        <p>{nameOf(cards, result.cardId, result.cardId)}</p>
      )}
      <div className="event-result__side">
        <h2>{resultText[result.cause]}</h2>
        {/* REQ-245: só o desfecho decidido (nenhum na fuga). */}
        {resultCard && resolution !== 'escaped' && (
          <OutcomeBlock
            title={resolution === 'success' ? 'Coisa boa' : 'Coisa ruim'}
            tone={resolution === 'success' ? 'good' : 'bad'}
            outcome={
              resolution === 'success'
                ? resultCard.goodOutcome
                : resultCard.badOutcome
            }
          />
        )}
        <dl className="event-result__numbers">
          <Indicator
            label="Reposição"
            value={`${replacement.drawn} de ${replacement.requested}`}
            help={replacementHelp(replacement)}
          />
          <Indicator
            label="Variação de Pico"
            value={
              peakDelta > 0
                ? `▲ +${peakDelta}`
                : peakDelta < 0
                  ? `▼ −${-peakDelta}`
                  : '0'
            }
            help={peakHelp}
          />
        </dl>
        {escape && (
          <ul className="event-result__escape">
            <li>
              <ResourceIcon resource="vigor" inline /> Vigor gasto:{' '}
              {escape.vigorSpent}
            </li>
            <li>
              {escape.naturalRoll === null
                ? 'Fuga automática'
                : `Rolagem ${escape.naturalRoll} · total ${escape.total} · limiar ${escape.threshold}`}
            </li>
            <li>PA perdidos: {escape.actionPointsLost}</li>
            <li>
              Dívida de PA na próxima vez: {escape.nextTurnActionPointDebtAdded}
            </li>
          </ul>
        )}
        <OtherPayments payments={result.payments} cards={cards} result />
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
  )
}
