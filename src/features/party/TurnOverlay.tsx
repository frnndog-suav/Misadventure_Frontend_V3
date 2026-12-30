import {
  animated,
  easings,
  useReducedMotion,
  useSpring,
} from '@react-spring/web'
import { useEffect, useState } from 'react'
import { useClasses } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import { classGlyph, turnTitle } from './memberLabels'
import { MemberAvatar } from './MemberAvatar'
import './TurnOverlay.css'

const LEAVE_AFTER_MS = 1050
const GONE_AFTER_MS = 1400

/**
 * Início da vez (REQ-320): entra, fica legível e sai sozinho em até 1,5 s,
 * sem foco nem ponteiro. É só visual: o anúncio fica com quem o usa. Uma vez
 * nova troca a `key` e substitui o anterior.
 */
export function TurnOverlay({
  member,
  round,
  onDone,
}: {
  member: PartyMember
  round: number
  onDone?: () => void
}) {
  const classes = useClasses()
  const still = useReducedMotion() ?? false
  const [phase, setPhase] = useState<'in' | 'out' | 'gone'>('in')
  useEffect(() => {
    const leave = window.setTimeout(() => setPhase('out'), LEAVE_AFTER_MS)
    const gone = window.setTimeout(() => setPhase('gone'), GONE_AFTER_MS)
    return () => {
      window.clearTimeout(leave)
      window.clearTimeout(gone)
    }
  }, [])
  useEffect(() => {
    if (phase === 'gone') onDone?.()
  }, [phase, onDone])
  const shown = phase === 'in'
  const style = useSpring({
    from: { opacity: 0, y: still ? 0 : 24 },
    to: { opacity: shown ? 1 : 0, y: still || shown ? 0 : -24 },
    // Retrato e texto no mesmo movimento: chegam devagar e saem sem corte.
    config: {
      duration: still ? 120 : 340,
      easing: shown ? easings.easeOutCubic : easings.easeInCubic,
    },
  })

  if (phase === 'gone') return null
  return (
    <div className="turn-overlay" data-testid="turn-overlay" aria-hidden="true">
      <animated.div
        className="turn-overlay__shade"
        style={{ opacity: style.opacity }}
      />
      <animated.div
        className="turn-overlay__card"
        style={{
          opacity: style.opacity,
          transform: still
            ? undefined
            : style.y.to((y) => `translateY(${y}px)`),
        }}
      >
        <MemberAvatar
          member={member}
          className="turn-overlay__avatar"
          fallback={
            <span className="turn-overlay__avatar">
              {classGlyph(member, classes.data ?? [])}
            </span>
          }
        />
        <p className="turn-overlay__title">{turnTitle(member)}</p>
        <p>Rodada {round}</p>
      </animated.div>
    </div>
  )
}
