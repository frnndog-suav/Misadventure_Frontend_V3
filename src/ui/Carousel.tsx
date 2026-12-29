import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'
import './Carousel.css'

/** Arrasto menor que isto é clique, não rolagem. */
const dragThreshold = 4

/**
 * Lista horizontal sem barra (REQ-354): os botões só aparecem quando há mais
 * itens naquele lado; também anda por arrasto e pelas setas do teclado.
 */
export function Carousel({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const list = useRef<HTMLUListElement>(null)
  const drag = useRef<{ x: number; left: number } | null>(null)
  const [more, setMore] = useState({ before: false, after: false })
  const measure = useCallback(() => {
    const self = list.current
    if (self === null) return
    const before = self.scrollLeft > 1
    const after = self.scrollLeft + self.clientWidth < self.scrollWidth - 1
    setMore((old) =>
      old.before === before && old.after === after ? old : { before, after },
    )
  }, [])
  useEffect(() => {
    measure()
    const self = list.current
    if (self === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(self)
    return () => observer.disconnect()
  }, [measure, children])

  function step(direction: 1 | -1) {
    const self = list.current
    self?.scrollBy({ left: direction * self.clientWidth * 0.8 })
  }
  function move(event: PointerEvent<HTMLUListElement>) {
    const start = drag.current
    const self = list.current
    if (!start || !self || event.buttons !== 1) return
    const distance = event.clientX - start.x
    if (Math.abs(distance) > dragThreshold)
      self.scrollTo({ left: start.left - distance, behavior: 'instant' })
  }

  return (
    <div className="carousel">
      <ul
        ref={list}
        aria-label={label}
        tabIndex={more.before || more.after ? 0 : undefined}
        onScroll={measure}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && list.current)
            drag.current = {
              x: event.clientX,
              left: list.current.scrollLeft,
            }
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          step(event.key === 'ArrowRight' ? 1 : -1)
        }}
      >
        {children}
      </ul>
      {more.before && (
        <button
          type="button"
          className="carousel__button carousel__button--before"
          aria-label="Ver cartas anteriores"
          onClick={() => step(-1)}
        >
          ‹
        </button>
      )}
      {more.after && (
        <button
          type="button"
          className="carousel__button carousel__button--after"
          aria-label="Ver mais cartas"
          onClick={() => step(1)}
        >
          ›
        </button>
      )}
    </div>
  )
}
