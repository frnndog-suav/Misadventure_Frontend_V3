import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import {
  clampViewerWidth,
  readViewerWidth,
  saveViewerWidth,
  viewerWidth,
} from './editorLayout'

/**
 * Área abaixo da barra (REQ-165): "Mesa de cartas" à esquerda e
 * "Visualizador" à direita, com o divisor "Largura do visualizador".
 */
export function EditorSplit({
  table,
  viewer,
}: {
  table: ReactNode
  viewer: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const [width, setWidth] = useState(readViewerWidth)
  const [top, setTop] = useState(0)

  useEffect(() => saveViewerWidth(width), [width])

  // Ocupa o resto da altura da janela a partir de onde começa.
  useLayoutEffect(() => {
    const node = ref.current
    if (node === null) return
    setTop(node.getBoundingClientRect().top + window.scrollY)
  }, [])

  function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = true
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>): void {
    const node = ref.current
    if (!dragging.current || node === null) return
    const right = node.getBoundingClientRect().right
    setWidth(clampViewerWidth(right - event.clientX))
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>): void {
    dragging.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }

  function onKeyDown(event: KeyboardEvent): void {
    // O visualizador fica à direita: levar o divisor para a esquerda o alarga.
    const next =
      event.key === 'ArrowLeft'
        ? width + viewerWidth.step
        : event.key === 'ArrowRight'
          ? width - viewerWidth.step
          : event.key === 'Home'
            ? viewerWidth.max
            : event.key === 'End'
              ? viewerWidth.min
              : null
    if (next === null) return
    event.preventDefault()
    setWidth(clampViewerWidth(next))
  }

  return (
    <div
      ref={ref}
      className="editor-split"
      style={{
        gridTemplateColumns: `minmax(0, 1fr) auto ${width}px`,
        blockSize: `calc(100vh - ${top}px)`,
      }}
    >
      <section aria-label="Mesa de cartas" className="editor-split__table">
        {table}
      </section>
      <div
        role="separator"
        aria-label="Largura do visualizador"
        aria-orientation="vertical"
        aria-valuenow={width}
        aria-valuemin={viewerWidth.min}
        aria-valuemax={viewerWidth.max}
        tabIndex={0}
        className="editor-split__divider"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      />
      <section aria-label="Visualizador" className="editor-split__viewer">
        {viewer}
      </section>
    </div>
  )
}
