import { useEffect, useEffectEvent, useState } from 'react'
import type { WatchNotice, WatchStep } from './turnWatch'

/** Avisos do último lote assistido e o que ficou para o resumo ao pular. */
export type WatchLog = { shown: WatchNotice[]; skipped: WatchNotice[] }

export type TurnWatch = {
  index: number
  fast: boolean
  setFast: (fast: boolean) => void
  skip: () => void
}

/**
 * Avança pelos passos das vezes dos outros (T-404). `onFinish` recebe quantos
 * passos foram vistos. Sem passos, `null`.
 */
export function useTurnWatch(
  steps: readonly WatchStep[],
  onFinish: (shown: number) => void,
): TurnWatch | null {
  const [fast, setFast] = useState(false)
  // Um lote novo recomeça do primeiro passo.
  const first = steps[0]?.event.id
  const [at, setAt] = useState({ first, index: 0 })
  if (at.first !== first) setAt({ first, index: 0 })
  const index = at.first === first ? Math.min(at.index, steps.length - 1) : 0
  const step = steps[index]
  const duration = step && step.duration / (fast ? 2 : 1)
  const last = index + 1 >= steps.length
  const finish = useEffectEvent(onFinish)
  useEffect(() => {
    if (duration === undefined) return
    const timer = window.setTimeout(() => {
      if (last) finish(index + 1)
      else setAt({ first, index: index + 1 })
    }, duration)
    return () => window.clearTimeout(timer)
  }, [duration, last, index, first])
  return step ? { index, fast, setFast, skip: () => onFinish(index + 1) } : null
}
