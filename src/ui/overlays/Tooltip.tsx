import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { placeBelowOrAbove, placeNearPoint } from './place'
import './overlays.css'

export type TooltipTriggerProps = {
  ref: (node: HTMLElement | null) => void
  'aria-describedby': string | undefined
  onMouseEnter: (event: MouseEvent) => void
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
  nearPointer = false,
  avoid,
  children,
}: {
  text: ReactNode
  /** Abre junto do ponteiro e o segue, com entrada e saída animadas (REQ-358). */
  nearPointer?: boolean
  /** Seletor do que a dica junto do ponteiro não deve cobrir (REQ-321). */
  avoid?: string
  children: (props: TooltipTriggerProps) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [point, setPoint] = useState<Point | null>(null)
  const [exited, setExited] = useState(true)
  if (open && exited) setExited(false)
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
        onMouseEnter: ({ clientX, clientY }) => {
          setPoint(nearPointer ? { x: clientX, y: clientY } : null)
          setOpen(true)
        },
        onMouseLeave: () => setOpen(false),
        onFocus: () => {
          // Clicar num botão também o foca: aí vale o ponteiro.
          if (!anchor?.matches(':hover')) setPoint(null)
          setOpen(true)
        },
        onBlur: () => setOpen(false),
        onKeyDown: (event) => {
          // Aberto, o Esc fecha só o tooltip, não a camada de baixo.
          if (event.key === 'Escape' && open) {
            event.stopPropagation()
            setOpen(false)
          }
        },
      })}
      {(open || (nearPointer && !exited)) && anchor !== null && (
        <TooltipBubble
          id={id}
          anchor={anchor}
          text={text}
          point={point}
          avoid={avoid}
          animate={nearPointer}
          closing={!open}
          onExited={() => setExited(true)}
        />
      )}
    </>
  )
}

type Point = { x: number; y: number }

function TooltipBubble({
  id,
  anchor,
  text,
  point,
  avoid,
  animate,
  closing,
  onExited,
}: {
  point: Point | null
  avoid?: string
  animate: boolean
  closing: boolean
  onExited: () => void
  id: string
  anchor: HTMLElement
  text: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0, visible: true })

  useLayoutEffect(() => {
    const popover = anchor.closest('.overlay-popover')
    let pointer = point
    function follow({ clientX, clientY }: globalThis.MouseEvent) {
      pointer = { x: clientX, y: clientY }
      place()
    }
    function place() {
      const self = ref.current
      if (self === null) return
      // `offset`: a entrada animada encolhe o retângulo, não o tamanho.
      const own = { width: self.offsetWidth, height: self.offsetHeight }
      const view = { width: window.innerWidth, height: window.innerHeight }
      const target = anchor.getBoundingClientRect()
      const clip = popover?.getBoundingClientRect()
      setPosition({
        ...(pointer
          ? placeNearPoint(
              pointer,
              own,
              view,
              avoid
                ? Array.from(document.querySelectorAll(avoid), (el) =>
                    el.getBoundingClientRect(),
                  )
                : [],
            )
          : placeBelowOrAbove(target, own, view)),
        visible:
          !clip || (target.bottom >= clip.top && target.top <= clip.bottom),
      })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    if (point) anchor.addEventListener('mousemove', follow)
    return () => {
      anchor.removeEventListener('mousemove', follow)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor, point, avoid])

  useLayoutEffect(() => {
    if (!closing) return
    const animations = ref.current?.getAnimations?.() ?? []
    if (animations.length === 0) return onExited()
    let active = true
    void Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      if (active) onExited()
    })
    return () => {
      active = false
    }
  }, [closing, onExited])

  return createPortal(
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className="overlay-tooltip"
      data-animate={animate ? (closing ? 'out' : 'in') : undefined}
      aria-hidden={closing || undefined}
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
