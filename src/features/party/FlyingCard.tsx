import { animated, useSpring } from '@react-spring/web'
import type { HandMove } from './handMoves'
import './Playmat.css'

export type Box = { x: number; y: number; width: number; height: number }
export type Flight = HandMove & {
  id: string
  from: Box
  to: Box
  delay: number
}

/** Uma carta em voo, com o verso à mostra (REQ-349). */
export function FlyingCard({
  flight: { id, kind, from, to, delay },
  onLand,
}: {
  flight: Flight
  onLand: (id: string) => void
}) {
  const thrown = kind === 'discard'
  const { t } = useSpring({
    from: { t: 0 },
    to: { t: 1 },
    delay,
    config: { duration: thrown ? 420 : 340 },
    onRest: () => onLand(id),
  })
  // Só `transform`: a caixa tem o tamanho do destino.
  const start = from.height / to.height
  return (
    <animated.span
      className="hand-flight"
      aria-hidden="true"
      style={{
        left: to.x + to.width / 2 - (to.height * 5) / 14,
        top: to.y,
        blockSize: to.height,
        transform: t.to((v) => {
          const eased = 1 - (1 - v) ** 2
          const rest = 1 - eased
          const x = (from.x + from.width / 2 - to.x - to.width / 2) * rest
          const y =
            (from.y + from.height / 2 - to.y - to.height / 2) * rest -
            // Arremesso em arco; a compra desliza.
            (thrown ? 90 : 24) * Math.sin(Math.PI * v)
          return `translate(${x}px, ${y}px) rotate(${thrown ? -400 * rest + 6 : -8 * rest}deg) scale(${1 + (start - 1) * rest})`
        }),
      }}
    />
  )
}
