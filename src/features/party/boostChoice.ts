import { useState } from 'react'
import type { Party } from '../../api/parties'

type Combat = NonNullable<Party['combat']>
export type BoostRole = Combat['boostableCards'][number]['role']

export const boostRoleLabel: Record<BoostRole, string> = {
  main: 'principal',
  secondary: 'secundária',
}

/** Escolha das cartas do Reforço em andamento, vista pela arena e pela mão (REQ-361). */
export type BoostChoice = {
  targetId: string
  /** Cópias que o backend aceita, com o papel, na ordem da mão. */
  roles: ReadonlyMap<string, BoostRole>
  /** Escolhidas, na ordem da mão. */
  picked: readonly string[]
  toggle: (copyId: string) => void
  cancel: () => void
}

/**
 * Estado da escolha do Reforço. Vale só para o `combat` em que começou: outro
 * estado do combate (ou `null`, sem poder agir) a desfaz sem enviar nada.
 */
export function useBoostChoice(combat: Combat | null) {
  const [state, setState] = useState<{
    combat: Combat
    targetId: string
    picked: ReadonlySet<string>
  } | null>(null)
  if (state && state.combat !== combat) setState(null)
  const choice: BoostChoice | null =
    state && state.combat === combat
      ? {
          targetId: state.targetId,
          roles: new Map(
            combat.boostableCards.map(({ copyId, role }) => [copyId, role]),
          ),
          picked: combat.boostableCards
            .map(({ copyId }) => copyId)
            .filter((copyId) => state.picked.has(copyId)),
          toggle: (copyId) => {
            const picked = new Set(state.picked)
            if (!picked.delete(copyId)) picked.add(copyId)
            setState({ ...state, picked })
          },
          cancel: () => setState(null),
        }
      : null
  const start = (targetId: string) => {
    if (combat) setState({ combat, targetId, picked: new Set() })
  }
  return { choice, start }
}
