import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'

/** Destino de uma carta da mão, como a área de pagamento (REQ-336). */
type HandDrop = {
  accepts: (copyId: string) => boolean
  drop: (copyId: string) => void
}

const targets = new WeakMap<
  Element,
  HandDrop & { setOver: (over: boolean) => void }
>()

const targetAt = (x: number, y: number, copyId: string) => {
  const element = document.elementFromPoint?.(x, y)?.closest('[data-hand-drop]')
  const target = element ? targets.get(element) : undefined
  return target?.accepts(copyId) ? target : undefined
}

/** Liga o elemento de `ref` ao arrasto da mão; ele precisa de `data-hand-drop`. */
export function useHandDrop({ accepts, drop }: HandDrop) {
  const ref = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    targets.set(element, { accepts, drop, setOver })
    return () => {
      targets.delete(element)
    }
  }, [accepts, drop])
  return { ref, over }
}

/** Posição de cada cópia: a ordem do jogador e, no fim, as que chegaram depois. */
export function orderHand(
  order: readonly string[],
  copyIds: readonly string[],
): string[] {
  const has = new Set(copyIds)
  const kept = order.filter((id) => has.has(id))
  const known = new Set(kept)
  return [...kept, ...copyIds.filter((id) => !known.has(id))]
}

export function moveCopy(
  order: readonly string[],
  copyId: string,
  index: number,
): string[] {
  const rest = order.filter((id) => id !== copyId)
  return [...rest.slice(0, index), copyId, ...rest.slice(index)]
}

/** Quanto o ponteiro anda até o clique virar arrasto. */
const threshold = 6
/** Folga acima do leque em que soltar ainda ordena. */
const reach = 24
/** Tamanho da carta na ponta do ponteiro, em relação à ampliada. */
const heldScale = 0.6

export type HandDragState = {
  copyId: string
  /** Lugar da carta se for solta agora; `null` fora do leque. */
  index: number | null
  /** Largura da carta ampliada e o ponto dela que ficou sob o ponteiro. */
  width: number
  grab: { x: number; y: number }
}

type Target = ReturnType<typeof targetAt>
type Gesture = {
  pointerId: number
  copyId: string
  slot: HTMLElement
  x: number
  y: number
  state: HandDragState | null
  target: Target
}

/**
 * Arrasto de uma carta da mão (T-416, T-418): só a carta pega acompanha o
 * ponteiro, pelo ponto em que foi pega. Soltar no leque ordena, soltar num
 * destino que a aceita aciona o destino uma vez, e o resto cancela.
 */
export function useHandDrag({
  fan,
  order,
  disabled,
  onReorder,
}: {
  fan: RefObject<HTMLElement | null>
  order: readonly string[]
  disabled: boolean
  onReorder: (order: string[]) => void
}) {
  const [drag, setDrag] = useState<HandDragState | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const dragged = useRef(false)
  const pointer = useRef({ x: 0, y: 0 })
  /** A carta na ponta do ponteiro. */
  const held = useRef<HTMLDivElement>(null)
  const stop = useRef<() => void>(() => {})
  const latest = useRef({ order, onReorder })
  useEffect(() => {
    latest.current = { order, onReorder }
  })

  // Direto no elemento: o ponteiro se move mais que a tela precisa renderizar.
  const follow = () => {
    const { x, y } = pointer.current
    if (held.current) held.current.style.translate = `${x}px ${y}px`
  }
  // Antes da primeira pintura dela, senão a carta pisca no canto da tela.
  useLayoutEffect(() => {
    const { x, y } = pointer.current
    if (drag && held.current) held.current.style.translate = `${x}px ${y}px`
  }, [drag])

  /** Leva a carta solta até a vaga antes de ela reaparecer no leque. */
  const settle = (slot: HTMLElement, done: () => void) => {
    const card = held.current
    const reduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (!card?.animate || reduced) return done()
    const from = (card.firstElementChild ?? card).getBoundingClientRect()
    const to = slot.getBoundingClientRect()
    const x = to.x + to.width / 2 - (from.x + from.width / 2)
    const y = to.y - from.y
    card
      .animate([{}, { transform: `translate(${x}px, ${y}px)` }], {
        duration: 160,
        easing: 'ease-out',
        fill: 'forwards',
      })
      .finished.then(done, done)
  }

  const start = (event: ReactPointerEvent<HTMLElement>, copyId: string) => {
    const slot = event.currentTarget
    // O mini menu é filho em React, mas não está na carta.
    if (!slot.contains(event.target as Node)) return
    if (disabled || event.button !== 0 || !event.isPrimary) return
    stop.current()
    dragged.current = false
    const current: Gesture = {
      pointerId: event.pointerId,
      copyId,
      slot,
      x: event.clientX,
      y: event.clientY,
      state: null,
      target: undefined,
    }
    gesture.current = current

    const aim = (target: Target) => {
      if (target === current.target) return
      current.target?.setOver(false)
      target?.setOver(true)
      current.target = target
    }
    const update = (x: number, y: number) => {
      const area = fan.current?.getBoundingClientRect()
      const count = latest.current.order.length
      const index =
        area && y >= area.top - reach
          ? Math.min(
              count - 1,
              Math.max(
                0,
                Math.round(
                  (x - area.x - area.width / 2) / (slot.offsetWidth || 1) +
                    (count - 1) / 2,
                ),
              ),
            )
          : null
      aim(index === null ? targetAt(x, y, copyId) : undefined)
      if (current.state && current.state.index !== index) {
        current.state = { ...current.state, index }
        setDrag(current.state)
      }
      pointer.current = { x, y }
      follow()
    }
    const end = (animate: boolean) => {
      stop.current()
      if (!current.state) return
      const done = () => {
        if (gesture.current === current) {
          gesture.current = null
          setDrag(null)
        }
      }
      if (animate) settle(slot, done)
      else done()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== current.pointerId) return
      if (!current.state) {
        if (
          Math.hypot(e.clientX - current.x, e.clientY - current.y) < threshold
        )
          return
        const card = slot.firstElementChild as HTMLElement
        const box = card.getBoundingClientRect()
        // Fora da carta (a faixa de baixo da vaga) passa de 100%, sem salto.
        const part = (at: number, from: number, size: number) =>
          size > 0 ? ((at - from) / size) * 100 : 50
        dragged.current = true
        current.state = {
          copyId,
          index: latest.current.order.indexOf(copyId),
          width: card.offsetWidth,
          grab: {
            x: part(current.x, box.x, box.width),
            y: part(current.y, box.y, box.height),
          },
        }
        slot.setPointerCapture?.(current.pointerId)
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur()
        setDrag(current.state)
      }
      update(e.clientX, e.clientY)
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== current.pointerId) return
      const { state, target } = current
      aim(undefined)
      if (!state) return end(false)
      if (target) {
        end(false)
        target.drop(copyId)
        return
      }
      if (state.index !== null) {
        const next = moveCopy(latest.current.order, copyId, state.index)
        if (next.some((id, i) => id !== latest.current.order[i]))
          latest.current.onReorder(next)
      }
      end(true)
    }
    const cancel = () => {
      aim(undefined)
      end(true)
    }
    const onCancel = (e: PointerEvent) => {
      if (e.pointerId === current.pointerId) cancel()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !current.state) return
      e.preventDefault()
      e.stopPropagation()
      cancel()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    slot.addEventListener('lostpointercapture', onCancel)
    window.addEventListener('keydown', onKeyDown, true)
    stop.current = () => {
      stop.current = () => {}
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      slot.removeEventListener('lostpointercapture', onCancel)
      window.removeEventListener('keydown', onKeyDown, true)
      current.target?.setOver(false)
    }
  }
  useEffect(() => () => stop.current(), [])

  // A carta saiu da mão, ou a escolha do Reforço começou, durante o gesto.
  const gone = drag !== null && (disabled || !order.includes(drag.copyId))
  useEffect(() => {
    if (!gone) return
    stop.current()
    gesture.current = null
  }, [gone])
  if (gone) setDrag(null)

  return {
    drag,
    held,
    heldScale,
    start,
    /** O clique que encerra um arrasto não abre o menu da carta. */
    swallowClick: (event: { stopPropagation: () => void }) => {
      if (!dragged.current) return
      dragged.current = false
      event.stopPropagation()
    },
  }
}
