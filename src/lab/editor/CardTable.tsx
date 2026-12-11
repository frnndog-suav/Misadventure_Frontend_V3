import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react'
import type { EditorCard, EditorCardFilters } from '../../api/editor'
import { CardFrame } from '../../ui/CardFrame'
import { cardFace } from '../../ui/cards/cardFace'
import { cardTypeLabels } from '../../ui/labels'
import {
  cardSize,
  organizeTable,
  placeCards,
  readTableState,
  saveTableState,
  zoomAround,
  zoomLimits,
  zoomStep,
  type Point,
  type StackLabel,
  type TableOrganization,
  type TableState,
} from './tableLayout'
import { statusLabels } from './editorPaths'

/** Colunas da grade inicial quando a mesa ainda não tem largura medida. */
const fallbackColumns = 6

type Drag =
  | { kind: 'card'; id: string; start: Point; origin: Point; moved: boolean }
  | { kind: 'pan'; start: Point; origin: Point; moved: boolean }

/** Deslocamento (px) a partir do qual o gesto é arrasto, não clique. */
const clickSlop = 3

export type CardTableHandle = { organize: (mode: TableOrganization) => void }

/**
 * Mesa de cartas (REQ-166): cartas pelos componentes do catálogo, arrasto,
 * pan, zoom e teclado; o arranjo fica neste navegador, por coleção (D-81).
 */
export function CardTable({
  ref,
  collectionId,
  cards,
  filters,
  complete,
  onOpen,
  onViewArt = () => {},
  onEnlarge = () => {},
  onInfo,
  pinnedId = null,
  onPin = () => {},
  onPreview = () => {},
  overlay,
}: {
  ref?: Ref<CardTableHandle>
  collectionId: string
  cards: readonly EditorCard[]
  filters?: EditorCardFilters
  /** A lista veio sem filtro: carta ausente não existe mais no backend. */
  complete: boolean
  onOpen: (cardId: string) => void
  /** "Visualizar arte" do menu de ações rápidas (REQ-197). */
  onViewArt?: (card: EditorCard['card'], from: HTMLElement) => void
  onInfo?: (card: EditorCard['card'], from: HTMLElement) => void
  onEnlarge?: (card: EditorCard['card'], from: HTMLElement) => void
  /** Carta fixada no visualizador (REQ-167). */
  pinnedId?: string | null
  /** Fixa uma carta, ou solta com `null`. */
  onPin?: (cardId: string | null) => void
  /** Carta sob o ponteiro ou com foco, ou `null` ao sair. */
  onPreview?: (cardId: string | null) => void
  overlay?: ReactNode
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [state, setState] = useState<TableState>(() =>
    readTableState(collectionId),
  )
  const [columns, setColumns] = useState(fallbackColumns)
  const [top, setTop] = useState<string | null>(null)
  const [stacks, setStacks] = useState<{
    filters: EditorCardFilters | undefined
    labels: StackLabel[]
  } | null>(null)
  if (stacks !== null && stacks.filters !== filters) setStacks(null)
  const [menu, setMenu] = useState<{
    id: string
    card: EditorCard['card']
    name: string
    from: HTMLElement
    point: Point
  } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const activeMenu =
    menu !== null && cards.some(({ card }) => card.id === menu.id) ? menu : null

  function openMenu(
    card: EditorCard['card'],
    from: HTMLElement,
    point: Point,
  ): void {
    setMenu({
      id: card.id,
      card,
      name: 'name' in card ? card.name : card.title,
      from,
      point,
    })
  }

  useLayoutEffect(() => {
    const node = menuRef.current
    const table = viewport.current
    if (activeMenu === null || node === null || table === null) return
    const bounds = table.getBoundingClientRect()
    const { x, y } = activeMenu.point
    node.style.left = `${Math.max(0, Math.min(x - bounds.left, bounds.width - node.offsetWidth))}px`
    const cursorY = y - bounds.top
    const below = cursorY + 8
    const above = cursorY - node.offsetHeight - 8
    node.style.top = `${Math.max(0, below + node.offsetHeight <= bounds.height ? below : above)}px`
    node.querySelector('button')?.focus({ preventScroll: true })

    const dismiss = (event: MouseEvent): void => {
      if (
        event.type === 'click' &&
        event.target instanceof Node &&
        (node.contains(event.target) || activeMenu.from.contains(event.target))
      )
        return
      if (
        event.type === 'contextmenu' &&
        event.target instanceof Node &&
        (table.contains(event.target) || node.contains(event.target))
      ) {
        event.preventDefault()
        event.stopPropagation()
      }
      setMenu(null)
      activeMenu.from.focus({ preventScroll: true })
    }
    document.addEventListener('click', dismiss, true)
    document.addEventListener('contextmenu', dismiss, true)
    return () => {
      document.removeEventListener('click', dismiss, true)
      document.removeEventListener('contextmenu', dismiss, true)
    }
  }, [activeMenu])

  useLayoutEffect(() => {
    const width = viewport.current?.clientWidth ?? 0
    if (width > 0)
      setColumns(Math.floor(width / (cardSize.width + cardSize.gap)))
  }, [])

  const ids = cards.map(({ card }) => card.id)
  // Com a lista completa, posição de carta que sumiu do backend é descartada;
  // com filtro, a posição das cartas escondidas fica guardada.
  const kept = complete
    ? Object.fromEntries(
        Object.entries(state.positions).filter(([id]) => ids.includes(id)),
      )
    : state.positions
  const positions = { ...kept, ...placeCards(ids, kept, columns) }

  useImperativeHandle(ref, () => ({
    organize(mode) {
      const node = viewport.current
      if (node === null) return
      const next = organizeTable(
        cards.map(({ card }) => ({
          id: card.id,
          type: card.type,
          rarity: 'rarity' in card ? card.rarity : undefined,
        })),
        mode,
        { x: node.clientWidth, y: node.clientHeight },
      )
      setState({
        ...next.state,
        positions: { ...kept, ...next.state.positions },
      })
      setTop(null)
      setStacks(
        next.labels.length > 0 ? { filters, labels: next.labels } : null,
      )
    },
  }))

  // Guarda o arranjo como está na tela, inclusive as vagas da grade.
  useEffect(() => saveTableState(collectionId, { ...state, positions }))

  const zoom = state.zoom / 100
  const transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${zoom})`

  function setZoom(
    value: number | ((zoom: number) => number),
    at?: Point,
  ): void {
    setState((current) => {
      const next = typeof value === 'number' ? value : value(current.zoom)
      if (next === current.zoom) return current
      const node = viewport.current
      const point = at ?? {
        x: (node?.clientWidth ?? 0) / 2,
        y: (node?.clientHeight ?? 0) / 2,
      }
      return {
        ...current,
        zoom: next,
        pan: zoomAround(current.pan, current.zoom, next, point),
      }
    })
  }

  const routeWheel = useEffectEvent(
    (event: WheelEvent, node: HTMLDivElement) => {
      event.preventDefault()
      if (event.deltaY === 0) return
      const rect = node.getBoundingClientRect()
      const direction = event.deltaY < 0 ? 1 : -1
      setZoom((zoom) => zoomStep(zoom, direction), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      })
    },
  )

  // A roda precisa de um listener não passivo para impedir a ação do navegador.
  useEffect(() => {
    const node = viewport.current
    if (node === null) return
    const onWheel = (event: WheelEvent) => routeWheel(event, node)
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [])

  function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0) return
    const target = event.target as HTMLElement
    const cardNode = target.closest<HTMLElement>('[data-card-id]')
    const start = { x: event.clientX, y: event.clientY }
    if (cardNode !== null) {
      const id = cardNode.dataset.cardId ?? ''
      const origin = positions[id]
      if (origin === undefined) return
      drag.current = { kind: 'card', id, start, origin, moved: false }
      setTop(id)
      // Captura na própria carta: o duplo clique continua chegando a ela.
      cardNode.setPointerCapture(event.pointerId)
      return
    }
    drag.current = { kind: 'pan', start, origin: state.pan, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>): void {
    const current = drag.current
    if (current === null) return
    const dx = event.clientX - current.start.x
    const dy = event.clientY - current.start.y
    if (!current.moved && Math.hypot(dx, dy) < clickSlop) return
    current.moved = true
    if (current.kind === 'pan') {
      setState((s) => ({
        ...s,
        pan: { x: current.origin.x + dx, y: current.origin.y + dy },
      }))
      return
    }
    moveCard(current.id, {
      x: current.origin.x + dx / zoom,
      y: current.origin.y + dy / zoom,
    })
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>): void {
    const current = drag.current
    drag.current = null
    // Clique sem arrastar: na carta fixa, no fundo solta (REQ-167).
    if (current !== null && !current.moved && event.type === 'pointerup')
      onPin(current.kind === 'card' ? current.id : null)
    const target = event.target as Element
    if (
      current?.kind === 'card' &&
      !current.moved &&
      event.type === 'pointerup'
    ) {
      const from = target.closest<HTMLElement>('[data-card-id]')
      const entry = cards.find(({ card }) => card.id === current.id)
      if (from && entry && onInfo)
        openMenu(entry.card, from, { x: event.clientX, y: event.clientY })
    }
    if (target.hasPointerCapture(event.pointerId))
      target.releasePointerCapture(event.pointerId)
  }

  function moveCard(id: string, point: Point): void {
    setStacks(null)
    setState((s) => ({
      ...s,
      positions: {
        ...s.positions,
        [id]: { x: Math.round(point.x), y: Math.round(point.y) },
      },
    }))
  }

  function onCardKeyDown(
    event: KeyboardEvent<HTMLElement>,
    card: EditorCard['card'],
  ): void {
    const id = card.id
    if (
      event.key === 'ContextMenu' ||
      (event.key === 'F10' && event.shiftKey)
    ) {
      event.preventDefault()
      const bounds = event.currentTarget.getBoundingClientRect()
      openMenu(card, event.currentTarget, { x: bounds.left, y: bounds.bottom })
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      onOpen(id)
      return
    }
    const step = event.shiftKey ? 40 : 8
    const delta: Point | null =
      event.key === 'ArrowLeft'
        ? { x: -step, y: 0 }
        : event.key === 'ArrowRight'
          ? { x: step, y: 0 }
          : event.key === 'ArrowUp'
            ? { x: 0, y: -step }
            : event.key === 'ArrowDown'
              ? { x: 0, y: step }
              : null
    const origin = positions[id]
    if (delta === null || origin === undefined) return
    event.preventDefault()
    setTop(id)
    moveCard(id, { x: origin.x + delta.x, y: origin.y + delta.y })
  }

  return (
    <div className="card-table">
      <div
        ref={viewport}
        className="card-table__viewport"
        data-testid="card-table-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onPin(null)
        }}
      >
        {stacks !== null && (
          <div
            className="card-table__world card-table__labels"
            style={{ transform }}
          >
            {stacks.labels.map(({ text, x }) => (
              <span
                key={text}
                className="card-table__stack-label"
                style={{ left: x }}
              >
                {text}
              </span>
            ))}
          </div>
        )}
        <ul
          aria-label="Cartas"
          className="card-table__world"
          style={{ transform }}
        >
          {cards.map(({ card, status }) => {
            const point = positions[card.id] ?? { x: 0, y: 0 }
            const name = 'name' in card ? card.name : card.title
            return (
              <li
                key={card.id}
                className="card-table__slot"
                style={{
                  left: point.x,
                  top: point.y,
                  zIndex: top === card.id ? 1 : undefined,
                }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`${name} · ${cardTypeLabels[card.type]} · ${statusLabels[status]}`}
                  aria-pressed={pinnedId === card.id}
                  aria-haspopup="menu"
                  aria-expanded={activeMenu?.id === card.id}
                  data-card-id={card.id}
                  className="card-table__card"
                  style={{
                    inlineSize: cardSize.width,
                    blockSize: cardSize.height,
                  }}
                  onDragStart={(event) => event.preventDefault()}
                  onDoubleClick={() => onOpen(card.id)}
                  // Remover a ampliação pode disparar pointerenter sob o cursor.
                  onPointerMove={() => onPreview(card.id)}
                  onPointerLeave={() => onPreview(null)}
                  onFocus={() => onPreview(card.id)}
                  onBlur={() => onPreview(null)}
                  onKeyDown={(event) => onCardKeyDown(event, card)}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    openMenu(card, event.currentTarget, {
                      x: event.clientX,
                      y: event.clientY,
                    })
                  }}
                >
                  <CardFrame {...cardFace(card)} compact />
                </div>
              </li>
            )
          })}
        </ul>
      </div>
      {activeMenu !== null && (
        <div
          ref={menuRef}
          role="menu"
          className="card-table__menu"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setMenu(null)
            activeMenu.from.focus({ preventScroll: true })
          }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null)
              onOpen(activeMenu.id)
            }}
          >
            Editar carta <strong>{activeMenu.name}</strong>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null)
              onViewArt(activeMenu.card, activeMenu.from)
            }}
          >
            Visualizar arte
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null)
              onEnlarge(activeMenu.card, activeMenu.from)
            }}
          >
            Ampliar visualização
          </button>
          {onInfo && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(null)
                onInfo(activeMenu.card, activeMenu.from)
              }}
            >
              Ver informações da carta
            </button>
          )}
        </div>
      )}
      {overlay}
      <div className="card-table__zoom">
        <button
          type="button"
          aria-label="Diminuir zoom"
          disabled={state.zoom <= zoomLimits.min}
          onClick={() => setZoom(zoomStep(state.zoom, -1))}
        >
          −
        </button>
        <button type="button" onClick={() => setZoom(100)}>
          {`${state.zoom}%`}
        </button>
        <button
          type="button"
          aria-label="Aumentar zoom"
          disabled={state.zoom >= zoomLimits.max}
          onClick={() => setZoom(zoomStep(state.zoom, 1))}
        >
          +
        </button>
      </div>
    </div>
  )
}
