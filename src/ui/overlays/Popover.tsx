import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { focusables } from './focus'
import { placeBelowOrAbove } from './place'
import './overlays.css'

/**
 * Popover ancorado (REQ-137): no `body`, sem `aria-modal`; Esc, "Fechar" ou
 * clique fora fecham e devolvem o foco à âncora.
 */
export function Popover({
  open,
  anchor,
  title,
  onClose,
  children,
}: {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  title: string
  onClose: () => void
  children: ReactNode
}) {
  if (!open) return null
  return (
    <PopoverContent anchor={anchor} title={title} onClose={onClose}>
      {children}
    </PopoverContent>
  )
}

function PopoverContent({
  anchor,
  title,
  onClose,
  children,
}: {
  anchor: RefObject<HTMLElement | null>
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useLayoutEffect(() => {
    function place() {
      const target = anchor.current
      const self = ref.current
      if (target === null || self === null) return
      const own = self.getBoundingClientRect()
      setPosition(
        placeBelowOrAbove(
          target.getBoundingClientRect(),
          { width: own.width, height: own.height },
          { width: window.innerWidth, height: window.innerHeight },
        ),
      )
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor])

  useEffect(() => {
    const target = anchor.current
    const self = ref.current
    if (self !== null) (focusables(self)[0] ?? self).focus()
    function outside(event: PointerEvent) {
      const node = event.target
      if (!(node instanceof Node)) return
      if (self?.contains(node) || target?.contains(node)) return
      closeRef.current()
    }
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      target?.focus()
    }
  }, [anchor])

  return createPortal(
    <div
      ref={ref}
      className="overlay-popover"
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="overlay-popover__header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" onClick={onClose}>
          Fechar
        </button>
      </div>
      {children}
    </div>,
    document.body,
  )
}
