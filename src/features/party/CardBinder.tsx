import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { Card } from '../../api/catalog'
import type { CardCopies } from '../../api/parties'
import { useCardDetail } from '../../ui/cards/cardDetail'
import { FramedCard } from '../../ui/cards/FramedCard'
import { nameOf } from './cardNames'

/** Uma divisória da pasta: a build, a pasta de TCG ou a pasta extra. */
export type BinderSection = {
  id: string
  label: string
  copies: CardCopies[]
  /** Capacidade recebida; `null`: sem limite (a build). */
  capacity: number | null
  /** Controle da carta escolhida (Levar/Trazer, REQ-85); sem ele, nada se escolhe. */
  control?: (cardId: string, total: number) => ReactNode
}

const pocketsPerPage = 9
const pocketsPerSpread = pocketsPerPage * 2

/** Largura em que a moldura é desenhada antes de reduzir; igual à do detalhe. */
const baseWidth = 352
const cardRatio = 848 / 1264

/**
 * Largura do bolso para as 6 colunas e 3 linhas caberem no modal largo
 * (`overlay-modal--wide`, 72rem até 92% da janela). Em rem, porque a fonte
 * raiz cresce em telas largas.
 */
function fittingPocket(): number {
  const rem =
    parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const byWidth = (Math.min(72 * rem, window.innerWidth * 0.92) - 8 * rem) / 6
  const byHeight = ((window.innerHeight * 0.9 - 14.5 * rem) / 3) * cardRatio
  return Math.max(48, Math.min(byWidth, byHeight))
}

function useFittingPocket(): number {
  const [width, setWidth] = useState(fittingPocket)
  useEffect(() => {
    const update = () => setWidth(fittingPocket())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return width
}

/** Um bolso ocupado: a carta, que abre o detalhe (REQ-306), e o controle dela. */
function Pocket({
  card,
  name,
  chosen,
  onChoose,
  children,
}: {
  card: Card | undefined
  name: string
  chosen: boolean
  onChoose: (() => void) | undefined
  children: ReactNode
}) {
  const { ref, handlers, modal } = useCardDetail<HTMLDivElement>(card)
  return (
    <li className="card-binder__pocket">
      <div
        ref={ref}
        className="card-binder__card"
        role={onChoose ? 'button' : 'group'}
        aria-label={name}
        aria-pressed={onChoose ? chosen : undefined}
        tabIndex={0}
        onClick={onChoose}
        onContextMenu={handlers.onContextMenu}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          if (onChoose && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            onChoose()
          } else handlers.onKeyDown(event)
        }}
      >
        {card === undefined ? (
          name
        ) : (
          <div className="card-binder__face" aria-hidden={onChoose && true}>
            <FramedCard card={card} eventView="inGame" />
          </div>
        )}
      </div>
      {modal}
      {chosen && <div className="card-binder__control">{children}</div>}
    </li>
  )
}

/** As duas páginas abertas; entram deslizando do lado para onde se virou. */
function Spread({
  direction,
  children,
}: {
  direction: -1 | 0 | 1
  children: ReactNode
}) {
  const still = useReducedMotion() ?? false
  const style = useSpring({
    from: { opacity: 0, x: direction * 48 },
    to: { opacity: 1, x: 0 },
    immediate: still,
    config: { tension: 320, friction: 32 },
  })
  return (
    <animated.div
      className="card-binder__spread"
      style={{
        opacity: style.opacity,
        transform: style.x.to((x) => `translateX(${x}px)`),
      }}
    >
      {children}
    </animated.div>
  )
}

/**
 * Pasta aberta em duas páginas de 3×3 bolsos, uma cópia por bolso, com
 * divisórias (REQ-310). Vira pelos botões, pelo canto externo da página e
 * pelas setas do teclado.
 */
export function CardBinder({
  sections,
  cards,
}: {
  sections: BinderSection[]
  cards: ReadonlyMap<string, Card>
}) {
  const [sectionId, setSectionId] = useState(sections[0]?.id)
  const [turned, setTurned] = useState<{ at: number; direction: -1 | 0 | 1 }>({
    at: 0,
    direction: 0,
  })
  const [chosen, setChosen] = useState<{ index: number; cardId: string }>()
  const root = useRef<HTMLDivElement>(null)
  const pocketWidth = useFittingPocket()
  const section = sections.find(({ id }) => id === sectionId) ?? sections[0]
  if (section === undefined) return null

  const pockets = section.copies.flatMap(({ cardId, copies }) =>
    Array.from({ length: copies }, () => cardId),
  )
  const slots = Math.max(section.capacity ?? 0, pockets.length)
  const spreads = Math.max(1, Math.ceil(slots / pocketsPerSpread))
  // Sem capacidade, os bolsos vazios completam o par de páginas.
  const limit = section.capacity === null ? spreads * pocketsPerSpread : slots
  const spread = Math.min(turned.at, spreads - 1)
  const pages = spreads * 2
  const first = spread * 2 + 1
  const hasPrevious = spread > 0
  const hasNext = spread < spreads - 1

  function turn(direction: -1 | 1): void {
    if (direction < 0 ? !hasPrevious : !hasNext) return
    // O que tinha o foco sai da tela; ele fica na pasta, e Esc continua no modal.
    if (document.activeElement?.closest('.card-binder__spread') && root.current)
      root.current.focus()
    setTurned({ at: spread + direction, direction })
    setChosen(undefined)
  }

  function open(id: string): void {
    setSectionId(id)
    setTurned({ at: 0, direction: 0 })
    setChosen(undefined)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const target = event.target
    // O detalhe é um portal: as teclas dele sobem até aqui pelo React.
    if (!(target instanceof Element) || !root.current?.contains(target)) return
    if (target.closest('input, select, textarea')) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    turn(event.key === 'ArrowLeft' ? -1 : 1)
  }

  const page = (side: 0 | 1) => {
    const start = (spread * 2 + side) * pocketsPerPage
    const length = Math.max(0, Math.min(pocketsPerPage, limit - start))
    const turns = side === 0 ? hasPrevious : hasNext
    return (
      <div
        className={`card-binder__page card-binder__page--${side === 0 ? 'left' : 'right'}`}
      >
        <ul
          className="card-binder__pockets"
          aria-label={`Página ${first + side}`}
        >
          {Array.from({ length }, (_, i) => {
            const index = start + i
            const cardId = pockets[index]
            if (cardId === undefined)
              return (
                <li
                  key={index}
                  className="card-binder__pocket card-binder__empty"
                  aria-hidden="true"
                />
              )
            const isChosen = chosen?.index === index && chosen.cardId === cardId
            return (
              <Pocket
                key={`${index}-${cardId}`}
                card={cards.get(cardId)}
                name={nameOf(cards, cardId)}
                chosen={section.control !== undefined && isChosen}
                onChoose={
                  section.control &&
                  (() => setChosen(isChosen ? undefined : { index, cardId }))
                }
              >
                {section.control?.(
                  cardId,
                  pockets.filter((id) => id === cardId).length,
                )}
              </Pocket>
            )
          })}
        </ul>
        {turns && (
          // Atalho de ponteiro; teclado e leitor usam os botões e as setas.
          <button
            type="button"
            className="card-binder__corner"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => turn(side === 0 ? -1 : 1)}
          />
        )}
      </div>
    )
  }

  return (
    <div
      ref={root}
      className="card-binder"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      style={
        {
          '--pocket-inline': `${pocketWidth}px`,
          '--pocket-zoom': pocketWidth / baseWidth,
        } as CSSProperties
      }
    >
      <div
        className="card-binder__dividers"
        role="group"
        aria-label="Divisórias"
      >
        {sections.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === section.id}
            onClick={() => open(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <Spread key={`${section.id}-${spread}`} direction={turned.direction}>
        {page(0)}
        {page(1)}
      </Spread>
      <div className="card-binder__pager">
        <button
          type="button"
          className="card-binder__previous"
          aria-disabled={!hasPrevious}
          onClick={() => turn(-1)}
        >
          Página anterior
        </button>
        <p aria-live="polite">{`Páginas ${first}–${first + 1} de ${pages}`}</p>
        <button
          type="button"
          className="card-binder__next"
          aria-disabled={!hasNext}
          onClick={() => turn(1)}
        >
          Próxima página
        </button>
      </div>
    </div>
  )
}
