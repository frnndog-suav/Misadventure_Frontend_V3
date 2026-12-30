import {
  animated,
  easings,
  useReducedMotion,
  useSpring,
} from '@react-spring/web'
import { useEffect } from 'react'
import type { Card } from '../../api/catalog'
import { DetailCard } from '../../ui/cards/DetailCard'
import './FoundCard.css'

const DURATION_MS = 2800

/**
 * Carta achada em Vasculhar (T-404), no centro da mesa: some sozinha ou no
 * primeiro clique ou tecla, sem prender a entrada. Outra carta troca a `key`.
 */
export function FoundCard({
  card,
  text,
  onDone,
}: {
  card: Card | undefined
  text: string
  onDone: () => void
}) {
  const still = useReducedMotion() ?? false
  useEffect(() => {
    const timer = window.setTimeout(onDone, DURATION_MS)
    window.addEventListener('pointerdown', onDone)
    window.addEventListener('keydown', onDone)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', onDone)
      window.removeEventListener('keydown', onDone)
    }
  }, [onDone])
  const { t } = useSpring({
    from: { t: 0 },
    to: { t: 1 },
    config: { duration: DURATION_MS, easing: easings.linear },
    immediate: still,
  })
  return (
    <div className="found-card">
      <animated.div
        className="found-card__body"
        style={
          still
            ? undefined
            : {
                opacity: t.to([0, 0.1, 0.88, 1], [0, 1, 1, 0]),
                transform: t
                  .to([0, 0.12, 1], [24, 0, 0])
                  .to((y) => `translateY(${y}px)`),
              }
        }
      >
        {card && (
          <div className="found-card__face" aria-hidden="true">
            <DetailCard card={card} framed />
          </div>
        )}
        <p role="status">{text}</p>
      </animated.div>
    </div>
  )
}
