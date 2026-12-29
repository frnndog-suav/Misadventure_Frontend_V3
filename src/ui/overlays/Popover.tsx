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
import { placeBelowOrAbove, placeTowardCenter } from './place'
import { CloseButton } from './CloseButton'
import './overlays.css'

/**
 * Popover ancorado (REQ-137): no `body`, sem `aria-modal`; Esc, "Fechar" ou
 * clique fora fecham e devolvem o foco à âncora.
 */
export function Popover({
  open,
  anchor,
  returnFocusRef,
  title,
  onClose,
  restoreFocusOnOutsidePress = false,
  preferSide = false,
  towardCenter = false,
  className,
  children,
}: {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  returnFocusRef?: RefObject<HTMLElement | null>
  title: string
  onClose: () => void
  restoreFocusOnOutsidePress?: boolean
  preferSide?: boolean
  /** Abre do lado da âncora mais perto do centro da janela (REQ-351). */
  towardCenter?: boolean
  /** Variante de layout, somada à classe do popover. */
  className?: string
  children: ReactNode
}) {
  const [visible, setVisible] = useState(open)
  if (open && !visible) setVisible(true)
  const closing = !open && visible
  if (!open && !closing) return null
  return (
    <PopoverContent
      closing={closing}
      onExited={() => setVisible(false)}
      anchor={anchor}
      returnFocusRef={returnFocusRef}
      title={title}
      onClose={onClose}
      restoreFocusOnOutsidePress={restoreFocusOnOutsidePress}
      preferSide={preferSide}
      towardCenter={towardCenter}
      className={className}
    >
      {children}
    </PopoverContent>
  )
}

function PopoverContent({
  closing,
  onExited,
  anchor,
  returnFocusRef,
  title,
  onClose,
  restoreFocusOnOutsidePress = false,
  preferSide,
  towardCenter,
  className,
  children,
}: {
  towardCenter: boolean
  closing: boolean
  onExited: () => void
  anchor: RefObject<HTMLElement | null>
  returnFocusRef?: RefObject<HTMLElement | null>
  title: string
  onClose: () => void
  restoreFocusOnOutsidePress?: boolean
  preferSide: boolean
  className?: string
  children: ReactNode
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{
    top: number
    left: number
    maxHeight?: number
  }>({ top: 0, left: 0 })
  useLayoutEffect(() => {
    if (!closing) return
    const animations = ref.current?.getAnimations?.() ?? []
    if (!animations.length) {
      onExited()
      return
    }
    let active = true
    void Promise.allSettled(
      animations.map((animation) => animation.finished),
    ).then(() => {
      if (active) onExited()
    })
    return () => {
      active = false
    }
  }, [closing, onExited])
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
        (towardCenter ? placeTowardCenter : placeBelowOrAbove)(
          target.getBoundingClientRect(),
          // `offset`: a entrada animada encolhe o retângulo, não o tamanho.
          // Altura natural: com `maxHeight` o retângulo fica menor que o conteúdo.
          {
            width: Math.max(own.width, self.offsetWidth),
            height: Math.max(
              own.height,
              self.offsetHeight,
              self.scrollHeight + self.offsetHeight - self.clientHeight,
            ),
          },
          { width: window.innerWidth, height: window.innerHeight },
          preferSide,
        ),
      )
    }
    place()
    // O conteúdo pode crescer depois de aberto (ex.: carta recebida): reposiciona.
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    const self = ref.current
    if (observer !== null && self !== null)
      for (const child of Array.from(self.children)) observer.observe(child)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor, preferSide, towardCenter])

  useEffect(() => {
    if (closing) return
    const target = anchor.current
    const opener = returnFocusRef?.current ?? target
    const self = ref.current
    if (self !== null)
      (focusables(self)[0] ?? self).focus({ preventScroll: true })
    function outside(event: PointerEvent) {
      const node = event.target
      if (!(node instanceof Node)) return
      if (
        self?.contains(node) ||
        target?.contains(node) ||
        opener?.contains(node)
      )
        return
      // Um modal aberto por cima (ex.: detalhe da carta) não é "fora" (REQ-306).
      const above =
        node instanceof Element ? node.closest('.overlay-backdrop') : null
      if (above !== null && !above.contains(self)) return
      // A ação padrão do ponteiro pode tirar o foco devolvido à âncora.
      if (restoreFocusOnOutsidePress) event.preventDefault()
      closeRef.current()
    }
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      opener?.focus({ preventScroll: true })
    }
  }, [anchor, returnFocusRef, restoreFocusOnOutsidePress, closing])

  return createPortal(
    <div
      ref={ref}
      className={[
        'overlay-popover',
        preferSide && 'overlay-popover--card',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      inert={closing}
      data-closing={closing || undefined}
      aria-hidden={closing || undefined}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        maxBlockSize:
          position.maxHeight === undefined
            ? undefined
            : `${position.maxHeight}px`,
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="overlay-popover__header">
        <h2 id={titleId}>{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      {children}
    </div>,
    anchor.current?.closest('.overlay-modal, dialog[open]') ?? document.body,
  )
}
