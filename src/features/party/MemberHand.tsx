import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type SyntheticEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type { Card } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import { DetailCard } from '../../ui/cards/DetailCard'
import { FramedCard } from '../../ui/cards/FramedCard'
import { Tooltip } from '../../ui/overlays/Tooltip'
import { boostRoleLabel, type BoostChoice } from './boostChoice'
import { nameOf } from './cardNames'
import type { HandCommand } from './eventPayment'
import { moveCopy, orderHand, useHandDrag } from './handDrag'
import { DiscardViewer } from './DiscardViewer'
import { useHandFlights } from './handFlights'
import {
  interactionSuffix,
  useInteractionMenu,
  type InteractionControls,
} from './interaction'
import { Playmat } from './Playmat'
import './MemberHand.css'

type Cards = ReadonlyMap<string, Card>

/** Distância mínima entre a carta ampliada da mão e a borda da tela. */
const handScreenMargin = 8

/**
 * A carta ampliada da mão (REQ-198) é centrada na vaga; perto de uma borda da
 * tela, desliza o que for preciso para aparecer inteira. A vaga não se move e
 * a largura é a do layout, então a transição em curso não afeta a conta.
 */
function keepInScreen(event: SyntheticEvent<HTMLElement>): void {
  const slot = event.currentTarget
  const card = slot.firstElementChild
  if (!(card instanceof HTMLElement)) return
  const { left, width } = slot.getBoundingClientRect()
  const center = left + width / 2
  const half = card.offsetWidth / 2
  const screen = document.documentElement.clientWidth
  const shift =
    Math.max(0, handScreenMargin + half - center) -
    Math.max(0, center + half - (screen - handScreenMargin))
  slot.style.setProperty('--hand-shift', `${shift}px`)
}

/**
 * Mão em leque na borda inferior; a carta sob o ponteiro ou o foco aumenta
 * (REQ-128). O jogador arrasta as cartas para ordenar a própria mão ou para um
 * destino do jogo; a ordem é só visual (REQ-325).
 */
export function MemberHand({
  payments,
  boost = null,
  member,
  cards,
  interactions,
  order = [],
  onOrder,
  paidCopies,
}: {
  /** Cópias pagas no evento: ficam na área de pagamento (T-391). */
  paidCopies?: ReadonlySet<string> | undefined
  /** Escolha do Reforço em andamento: só as cartas dela respondem (REQ-361). */
  boost?: BoostChoice | null
  /** Pagamentos do evento por cópia da mão (REQ-336). */
  payments?: ReadonlyMap<string, HandCommand[]> | undefined
  member: PartyMember
  cards: Cards
  interactions: InteractionControls | null
  /** Ordem dada pelo jogador; o que falta nela vai para o fim. */
  order?: readonly string[]
  /** Sem ele, a mão não é arrastada. */
  onOrder?: ((order: string[]) => void) | undefined
}) {
  const { player } = member
  const fan = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLSpanElement>(null)
  const discard = useRef<HTMLSpanElement>(null)
  const [moved, setMoved] = useState('')
  const [discardOpen, setDiscardOpen] = useState(false)
  const pile = player.attributeDiscardPile
  const { arriving, flights } = useHandFlights(
    player,
    fan,
    deck,
    discard,
    paidCopies,
  )
  const boostTargetId = boost?.targetId
  useEffect(() => {
    // O menu do inimigo fechou: o foco segue para a primeira carta válida.
    if (boostTargetId !== undefined)
      fan.current
        ?.querySelector<HTMLElement>('[data-boost=ready] > .detail-card')
        ?.focus({ preventScroll: true })
  }, [boostTargetId])

  // Sem cópia recebida para a posição, a carta aparece, mas sem ações.
  const copies = new Map<string, { cardId: string; copyId?: string }>(
    player.hand.map((cardId, i) => {
      const copy = player.handCopies[i]
      return copy?.cardId === cardId
        ? [copy.copyId, { cardId, copyId: copy.copyId }]
        : [`sem-copia-${i}`, { cardId }]
    }),
  )
  const shownOrder = orderHand(order, [...copies.keys()])
  const { drag, held, heldScale, start, swallowClick } = useHandDrag({
    fan,
    order: shownOrder,
    disabled: boost !== null || !onOrder,
    onReorder: (next) => onOrder?.(next),
  })
  // Só o índice muda durante o arrasto: mover o elemento perderia o ponteiro.
  const preview =
    drag === null
      ? shownOrder
      : drag.index === null
        ? shownOrder.filter((id) => id !== drag.copyId)
        : moveCopy(shownOrder, drag.copyId, drag.index)
  const heldCard = drag && cards.get(copies.get(drag.copyId)?.cardId ?? '')

  function moveWithKeys(event: KeyboardEvent<HTMLElement>, id: string) {
    if (
      boost ||
      !onOrder ||
      !event.shiftKey ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key) ||
      !event.currentTarget.contains(event.target as Node)
    )
      return
    event.preventDefault()
    const from = shownOrder.indexOf(id)
    const to = from + (event.key === 'ArrowLeft' ? -1 : 1)
    if (to < 0 || to >= shownOrder.length) return
    onOrder(moveCopy(shownOrder, id, to))
    const cardId = copies.get(id)!.cardId
    setMoved(
      `${nameOf(cards, cardId)}: posição ${to + 1} de ${shownOrder.length}`,
    )
  }

  return (
    <section
      className="table-hand"
      aria-labelledby={`hand-${member.id}`}
      data-boosting={boost ? '' : undefined}
      data-dragging={drag ? '' : undefined}
      style={{ '--hand-size': Math.max(1, preview.length) } as CSSProperties}
    >
      <h3 id={`hand-${member.id}`} tabIndex={-1}>
        Mão ({player.hand.length})
      </h3>
      <Playmat
        player={player}
        deck={deck}
        discard={discard}
        onOpenDiscard={pile ? () => setDiscardOpen(true) : undefined}
      />
      {pile && discardOpen && (
        <DiscardViewer
          pile={pile}
          cards={cards}
          onClose={() => setDiscardOpen(false)}
        />
      )}
      {flights}
      <p className="table-hand__moved" aria-live="polite">
        {moved}
      </p>
      <div className="table-hand__fan" ref={fan}>
        {shownOrder.map((id) => {
          const { cardId, copyId } = copies.get(id)!
          const card = cards.get(cardId)
          const commands = copyId ? payments?.get(copyId) : undefined
          const role = copyId ? boost?.roles.get(copyId) : undefined
          const picked = Boolean(copyId && boost?.picked.includes(copyId))
          const index = preview.indexOf(id)
          return card === undefined ? null : (
            <Tooltip
              key={id}
              text={role && `Carta ${boostRoleLabel[role]} do Reforço`}
              nearPointer
              avoid=".boost-strip"
            >
              {(trigger) => (
                <div
                  {...(role && trigger)}
                  className="table-hand__card"
                  data-boost={
                    boost
                      ? picked
                        ? 'picked'
                        : role
                          ? 'ready'
                          : 'off'
                      : undefined
                  }
                  data-hand-copy={copyId}
                  data-arriving={(copyId && arriving.has(copyId)) || undefined}
                  data-held={drag?.copyId === id || undefined}
                  data-payment-copy={commands ? copyId : undefined}
                  onDragStart={(event) => event.preventDefault()}
                  onPointerDown={(event) => start(event, id)}
                  onClickCapture={swallowClick}
                  style={
                    {
                      '--hand-index':
                        index === -1 ? shownOrder.indexOf(id) : index,
                    } as CSSProperties
                  }
                  onPointerEnter={keepInScreen}
                  onFocus={(event) => {
                    keepInScreen(event)
                    if (role) trigger.onFocus()
                  }}
                  onKeyDown={(event) => {
                    if (role) trigger.onKeyDown(event)
                    moveWithKeys(event, id)
                  }}
                >
                  <HandCard
                    card={card}
                    cardId={cardId}
                    interactions={interactions}
                    payments={commands}
                    choice={
                      boost && role && copyId
                        ? {
                            label: `carta ${boostRoleLabel[role]} do Reforço, ${picked ? 'escolhida' : 'não escolhida'}`,
                            toggle: () => boost.toggle(copyId),
                          }
                        : undefined
                    }
                  />
                </div>
              )}
            </Tooltip>
          )
        })}
      </div>
      {drag &&
        heldCard &&
        createPortal(
          <div
            ref={held}
            className="held-card"
            aria-hidden="true"
            inert
            style={
              {
                inlineSize: drag.width,
                '--held-x': `${drag.grab.x}%`,
                '--held-y': `${drag.grab.y}%`,
                '--held-scale': heldScale,
              } as CSSProperties
            }
          >
            <div className="held-card__face">
              <FramedCard card={heldCard} eventView="inGame" />
            </div>
          </div>,
          document.body,
        )}
    </section>
  )
}

/** Carta da mão; com efeito `source: 'hand'` ou pagamento, ganha destaque e mini menu (REQ-297, REQ-336). */
function HandCard({
  card,
  cardId,
  interactions,
  payments,
  choice,
}: {
  /** Marca e desmarca a carta, no lugar do mini menu (REQ-361). */
  choice: { label: string; toggle: () => void } | undefined
  card: Card
  cardId: string
  interactions: InteractionControls | null
  payments: HandCommand[] | undefined
}) {
  const anchor = useRef<HTMLElement>(null)
  const name = nameOf(new Map([[cardId, card]]), cardId)
  const { active, open, onKeyDown, menu } = useInteractionMenu(
    anchor,
    interactions,
    name,
    (a) => a.source === 'hand' && a.cardId === cardId,
    () => false,
    undefined,
    payments,
  )
  return (
    <>
      <DetailCard
        card={card}
        framed
        {...((choice || active) && {
          interaction: {
            anchorRef: (node: HTMLElement | null) => {
              anchor.current = node
            },
            label: name + (choice ? `, ${choice.label}` : interactionSuffix),
            open: choice?.toggle ?? open,
            onKeyDown: choice
              ? (event: KeyboardEvent<HTMLElement>) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  choice.toggle()
                }
              : onKeyDown,
          },
        })}
      />
      {menu}
    </>
  )
}
