import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from '@react-spring/web'
import type { PlayerState } from '../../api/parties'
import { FlyingCard, type Box, type Flight } from './FlyingCard'
import { handMoves } from './handMoves'

const boxOf = (element: Element): Box => {
  const { x, y, width, height } = element.getBoundingClientRect()
  return { x, y, width, height }
}

const slotsOf = (fan: HTMLElement | null) => {
  const slots = new Map<string, Box>()
  fan
    ?.querySelectorAll<HTMLElement>('[data-hand-copy]')
    .forEach((slot) => slots.set(slot.dataset.handCopy!, boxOf(slot)))
  return slots
}

/**
 * Cartas em voo entre as pilhas e a mão (REQ-349): sai só da comparação entre o
 * estado anterior e o recebido, e não prende a entrada.
 */
export function useHandFlights(
  player: PlayerState,
  fan: RefObject<HTMLElement | null>,
  deck: RefObject<HTMLElement | null>,
  discard: RefObject<HTMLElement | null>,
  held?: ReadonlySet<string>,
) {
  const reduced = useReducedMotion()
  const [flights, setFlights] = useState<readonly Flight[]>([])
  const last = useRef<{ player: PlayerState; slots: Map<string, Box> }>(null)
  const land = useCallback(
    (id: string) => setFlights((all) => all.filter((f) => f.id !== id)),
    [],
  )
  useLayoutEffect(() => {
    const slots = slotsOf(fan.current)
    const before = last.current
    if (!before || before.player === player || reduced) return
    if (!deck.current || !discard.current) return
    const piles = {
      deck: boxOf(deck.current),
      discard: boxOf(discard.current),
    }
    // Sem leiaute (aba oculta, teste) não há de onde sair.
    if (piles.deck.width === 0) return
    const next = handMoves(before.player, player, held).flatMap((move, i) => {
      const hand = (move.kind === 'draw' ? slots : before.slots).get(
        move.copyId,
      )
      if (!hand) return []
      const pile = piles[move.kind === 'discard' ? 'discard' : 'deck']
      return {
        ...move,
        id: `${move.kind}:${move.copyId}`,
        from: move.kind === 'draw' ? pile : hand,
        to: move.kind === 'draw' ? hand : pile,
        delay: i * 70,
      }
    })
    if (next.length > 0) setFlights(next)
  }, [player, reduced, fan, deck, discard, held])
  // Depois do cálculo acima e em toda pintura: as cartas do catálogo chegam
  // depois do estado, e a saída parte de onde a carta estava por último.
  useLayoutEffect(() => {
    last.current = { player, slots: slotsOf(fan.current) }
    // O leque ainda desliza: a posição de partida é a do fim do movimento.
    const element = fan.current
    const measure = () => {
      if (last.current) last.current.slots = slotsOf(element)
    }
    element?.addEventListener('transitionend', measure)
    return () => element?.removeEventListener('transitionend', measure)
  })
  return {
    arriving: new Set(
      flights.filter(({ kind }) => kind === 'draw').map((f) => f.copyId),
    ),
    flights:
      flights.length > 0 &&
      createPortal(
        flights.map((flight) => (
          <FlyingCard key={flight.id} flight={flight} onLand={land} />
        )),
        document.body,
      ),
  }
}
