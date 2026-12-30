import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { Tooltip } from '../../ui/overlays/Tooltip'

/** Zoom em pontos percentuais inteiros, para não acumular erro de arredondamento. */
const MIN_ZOOM = 50
const MAX_ZOOM = 200
const ZOOM_STEP = 10
/** Arrasto acima disto não conta como clique (REQ-140). */
const DRAG_THRESHOLD = 5
/** Deslocamento de uma seta do teclado, em px. */
const PAN_STEP = 40
const hostZone = '[aria-current="location"]'

type View = {
  zoom: number
  x: number
  y: number
  /** Desliza até a nova posição (T-404). */
  smooth?: boolean
}

/** Muda o zoom mantendo parado o ponto (px, py) do viewport. */
function zoomAt(view: View, delta: number, px: number, py: number): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom + delta))
  const ratio = zoom / view.zoom
  return {
    zoom,
    x: Math.round(px - (px - view.x) * ratio),
    y: Math.round(py - (py - view.y) * ratio),
  }
}

/** Controle discreto da câmera (REQ-334): só o ícone, com o nome no tooltip. */
function CameraButton({
  name,
  glyph,
  onClick,
  disabled,
}: {
  name: string
  glyph: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Tooltip text={name}>
      {(trigger) => (
        <button
          {...trigger}
          type="button"
          aria-label={name}
          onClick={onClick}
          disabled={disabled}
        >
          <span aria-hidden="true">{glyph}</span>
        </button>
      )}
    </Tooltip>
  )
}

/** Câmera do mapa (REQ-140): zoom, arrasto, botões e teclado, só no cliente. */
export function MapCamera({
  children,
  centerOnTrigger = false,
  followZoneId,
}: {
  children: ReactNode
  /** Quando passa a ser verdadeiro (inclusive ao abrir), centra na zona do host (REQ-295). */
  centerOnTrigger?: boolean
  /** Zona de quem joga (T-404): a câmera a acompanha e não obedece a quem assiste. */
  followZoneId?: string
}) {
  const locked = followZoneId !== undefined
  const [view, setView] = useState<View>({ zoom: 100, x: 0, y: 0 })
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  /** Parte do mapa que a mão e o inventário não cobrem (REQ-295). */
  const free = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    id: number
    x: number
    y: number
    from: View
    moving: boolean
  } | null>(null)
  const swallowClick = useRef(false)

  // A roda precisa de um ouvinte não passivo para não rolar a página.
  useEffect(() => {
    const element = viewport.current
    if (element === null || locked) return
    function onWheel(event: WheelEvent) {
      if (event.deltaY === 0 || element === null) return
      event.preventDefault()
      const box = element.getBoundingClientRect()
      const delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP
      setView((v) =>
        zoomAt(v, delta, event.clientX - box.left, event.clientY - box.top),
      )
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [locked])

  function zoomCenter(delta: number) {
    const element = viewport.current
    const area = free.current
    if (element === null || area === null) return
    const box = element.getBoundingClientRect()
    const clear = area.getBoundingClientRect()
    const x = clear.left - box.left + area.clientWidth / 2
    const y = clear.top - box.top + area.clientHeight / 2
    setView((v) => zoomAt(v, delta, x, y))
  }

  function centerOn(selector: string, smooth = false) {
    const element = free.current
    const map = content.current
    const here = map?.querySelector<HTMLElement>(selector)
    if (element === null || !map || !here) return
    // Mede com o deslize anterior já terminado.
    map.style.transition = 'none'
    // Desloca a câmera pela distância, na tela, entre a zona e o centro livre.
    const box = element.getBoundingClientRect()
    const zone = here.getBoundingClientRect()
    const dx = box.left + element.clientWidth / 2 - (zone.left + zone.width / 2)
    const dy = box.top + element.clientHeight / 2 - (zone.top + zone.height / 2)
    map.style.transition = ''
    setView((v) => ({
      zoom: v.zoom,
      x: Math.round(v.x + dx),
      y: Math.round(v.y + dy),
      smooth,
    }))
  }

  // REQ-295: centra ao abrir e quando a vez chega ao host; fora disso a câmera não se move sozinha.
  // A marca evita centrar duas vezes quando o StrictMode repete o efeito antes de renderizar.
  const centered = useRef(false)
  useLayoutEffect(() => {
    if (!centerOnTrigger) {
      centered.current = false
      return
    }
    if (centered.current) return
    centered.current = true
    centerOn(hostZone)
  }, [centerOnTrigger])

  // T-404: na vez de outro, acompanha a zona dele; só a primeira é sem deslize.
  // A marca evita repetir a mesma zona quando o StrictMode repete o efeito.
  const followed = useRef<string>(undefined)
  useLayoutEffect(() => {
    if (followed.current === followZoneId) return
    const smooth = followed.current !== undefined
    followed.current = followZoneId
    if (followZoneId === undefined) return
    drag.current = null
    centerOn(`[data-zone-id="${CSS.escape(followZoneId)}"]`, smooth)
  }, [followZoneId])

  // REQ-295: manter o centro vertical quando o HUD termina de carregar.
  useLayoutEffect(() => {
    const element = free.current
    if (!element || typeof ResizeObserver === 'undefined') return
    let height = element.clientHeight
    const observer = new ResizeObserver(() => {
      const next = element.clientHeight
      const dy = (next - height) / 2
      height = next
      if (dy) setView((v) => ({ ...v, y: v.y + dy }))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    swallowClick.current = false
    if (event.button !== 0 || locked) return
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: view,
      moving: false,
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (d === null) return
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    if (!d.moving && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return
    if (!d.moving) {
      d.moving = true
      viewport.current?.setPointerCapture?.(d.id)
    }
    setView({ ...d.from, x: d.from.x + dx, y: d.from.y + dy })
  }

  function onPointerUp() {
    swallowClick.current = drag.current?.moving ?? false
    drag.current = null
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (locked) return
    const pan: Record<string, [number, number]> = {
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP],
    }
    if (event.key === '+' || event.key === '=') zoomCenter(ZOOM_STEP)
    else if (event.key === '-' || event.key === '−') zoomCenter(-ZOOM_STEP)
    else if (event.key in pan) {
      const [dx, dy] = pan[event.key]
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
    } else return
    event.preventDefault()
  }

  return (
    <div className="map-camera">
      <div
        ref={viewport}
        role="group"
        aria-label="Câmera do mapa"
        tabIndex={0}
        className="map-camera-viewport"
        data-locked={locked || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        // REQ-298: o arrasto nativo de imagem ou texto cancelaria o da câmera.
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!swallowClick.current) return
          swallowClick.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
        onKeyDown={onKeyDown}
      >
        <div
          ref={content}
          data-camera-content=""
          className="map-camera-content"
          data-smooth={view.smooth || undefined}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom / 100})`,
          }}
        >
          {children}
        </div>
      </div>
      <div
        ref={free}
        data-camera-free=""
        className="map-camera-free"
        aria-hidden="true"
      />
      {!locked && (
        <div className="map-camera-controls">
          <CameraButton
            name="Aproximar"
            glyph="+"
            onClick={() => zoomCenter(ZOOM_STEP)}
            disabled={view.zoom >= MAX_ZOOM}
          />
          <CameraButton
            name="Afastar"
            glyph="−"
            onClick={() => zoomCenter(-ZOOM_STEP)}
            disabled={view.zoom <= MIN_ZOOM}
          />
          <CameraButton
            name="Centralizar em mim"
            glyph="◎"
            onClick={() => centerOn(hostZone)}
          />
          <span className="map-camera-zoom">{view.zoom}%</span>
        </div>
      )}
    </div>
  )
}
