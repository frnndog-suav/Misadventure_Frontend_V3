import {
  animated,
  easings,
  useReducedMotion,
  useSpring,
} from '@react-spring/web'
import { useEffect } from 'react'
import './EscapeBanner.css'

const DURATION_MS = 1500

/**
 * "Fuga!" sobre a tela, na fuga do próprio jogador (T-406): some sozinho ou no
 * primeiro clique ou tecla, sem prender a entrada. Uma fuga nova troca a `key`.
 */
export function EscapeBanner({ onDone }: { onDone: () => void }) {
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
    <div className="escape-banner" role="status">
      <animated.strong
        style={
          still
            ? undefined
            : {
                opacity: t.to([0, 0.15, 0.8, 1], [0, 1, 1, 0]),
                // Entra pela esquerda, quase para e sai correndo.
                transform: t
                  .to([0, 0.2, 0.75, 1], [-60, -4, 4, 70])
                  .to((x) => `translateX(${x}vw) skewX(-12deg)`),
              }
        }
      >
        Fuga!
      </animated.strong>
    </div>
  )
}
