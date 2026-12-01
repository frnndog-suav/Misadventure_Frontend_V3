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
  children,
}: {
  text: ReactNode
  children: (props: TooltipTriggerProps) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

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
        <TooltipBubble id={id} anchor={anchor} text={text} />
      )}
    </>
  )
}

function TooltipBubble({
  id,
  anchor,
  text,
}: {
  id: string
  anchor: HTMLElement
  text: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const self = ref.current
    if (self === null) return
    const own = self.getBoundingClientRect()
    setPosition(
      placeBelowOrAbove(
        anchor.getBoundingClientRect(),
        { width: own.width, height: own.height },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    )
  }, [anchor])

  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className="overlay-tooltip"
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
    >
      {text}
    </div>,
    document.body,
  )
}
