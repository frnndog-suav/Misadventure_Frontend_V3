import type { ReactNode } from 'react'
import { HelpIcon } from './HelpIcon'
import { Tooltip } from './overlays/Tooltip'
import './kit.css'

/**
 * "?" de ajuda (D-87, REQ-199, REQ-219): botão pequeno cujo tooltip abre por foco e
 * hover. `label` diz de que é a ajuda (nome acessível "Ajuda: {label}").
 */
export function HelpBadge({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <Tooltip text={children}>
      {(trigger) => (
        <button
          type="button"
          className="help-badge"
          aria-label={`Ajuda: ${label}`}
          {...trigger}
        >
          <HelpIcon />
        </button>
      )}
    </Tooltip>
  )
}
