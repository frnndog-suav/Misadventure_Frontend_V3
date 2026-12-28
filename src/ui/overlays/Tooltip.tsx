import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { placeBelowOrAbove } from './place'
import './overlays.css'

export type TooltipTriggerProps = {
  ref: (node: HTMLElement | null) => void
  'aria-describedby': string | undefined
  onMouseEnter: () => void
  onMouseLeave: () => void
  onFocus: () => void
  onBlur: () => void
  onKeyDown: (event: KeyboardEvent) => void
}

/**
 * Tooltip (REQ-137): abre ao passar o mouse ou focar, ligado por
 * `aria-describedby`; some ao sair ou com Esc. Renderizado no `body`, fora
 * do elemento que o abriu e sem cobri-lo.
 */
export function Tooltip({
  text,
  sideOf,
  children,
}: {
  text: ReactNode
  /** Seletor do ancestral a manter livre ao posicionar a dica lateralmente. */
  sideOf?: string
  children: (props: TooltipTriggerProps) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => {
    if (!open || !anchor?.closest('.overlay-popover')) return
    function dismiss(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
    document.addEventListener('keydown', dismiss, true)
    return () => document.removeEventListener('keydown', dismiss, true)
  }, [anchor, open])

  return (
    <>
      {children({
        ref: setAnchor,
        'aria-describedby': open ? id : undefined,
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => setOpen(false),
        onFocus: () => setOpen(true),
        onBlur: () => setOpen(false),
        onKeyDown: (event) => {
          // Aberto, o Esc fecha só o tooltip, não a camada de baixo.
          if (event.key === 'Escape' && open) {
            event.stopPropagation()
            setOpen(false)
          }
        },
      })}
      {open && anchor !== null && (
        <TooltipBubble id={id} anchor={anchor} text={text} sideOf={sideOf} />
      )}
    </>
  )
}

function TooltipBubble({
  id,
  anchor,
  text,
  sideOf,
}: {
  sideOf?: string
  id: string
  anchor: HTMLElement
  text: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0, visible: true })

  useLayoutEffect(() => {
    const popover = anchor.closest('.overlay-popover')
    const region = sideOf ? anchor.closest(sideOf) : null
    function place() {
      const self = ref.current
      if (self === null) return
      const own = self.getBoundingClientRect()
      const target = anchor.getBoundingClientRect()
      const clip = popover?.getBoundingClientRect()
      setPosition({
        ...placeBelowOrAbove(
          region?.getBoundingClientRect() ?? target,
          { width: own.width, height: own.height },
          { width: window.innerWidth, height: window.innerHeight },
          region !== null,
        ),
        visible:
          !clip || (target.bottom >= clip.top && target.top <= clip.bottom),
      })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor, sideOf])

  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className="overlay-tooltip"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        visibility: position.visible ? undefined : 'hidden',
      }}
    >
      {text}
    </div>,
    anchor.closest('dialog[open]') ?? document.body,
  )
}
