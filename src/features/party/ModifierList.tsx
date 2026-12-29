import type { PlayerState } from '../../api/parties'
import { modifierSchema } from '../../api/catalog'
import { ModifierIcon } from '../../ui/ModifierIcon'
import { formatComponent } from './modifierBreakdown'

/** Modificadores efetivos com as parcelas no tooltip (REQ-147, REQ-151). */
export function ModifierList({ player }: { player: PlayerState }) {
  return (
    <ul>
      {modifierSchema.options.map((m) => (
        <li key={m}>
          <ModifierIcon
            modifier={m}
            value={player.effectiveModifiers[m]}
            detail={
              <>
                {/* Parcelas como vieram do backend; o frontend não soma (REQ-151). */}
                <ul className="hud-rail__text">
                  {player.modifierBreakdown[m].map((c, i) => (
                    <li key={i}>
                      {c.label} {formatComponent(c)}
                    </li>
                  ))}
                </ul>
                <span className="hud-rail__text">
                  Valor final: {player.effectiveModifiers[m]}
                </span>
              </>
            }
          />
        </li>
      ))}
    </ul>
  )
}
