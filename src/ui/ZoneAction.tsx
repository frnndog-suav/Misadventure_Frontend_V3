import type { ComponentProps } from 'react'
import { HelpBadge } from './HelpBadge'
import { actionCatalog } from './terms'
import './ZoneAction.css'

/**
 * Botão de ação do popover da zona (REQ-307): o "?" dentro da área do botão é
 * um controle irmão e é o único que mostra a descrição da ação (REQ-150).
 */
export function ZoneAction({
  action,
  label,
  ...props
}: {
  action: keyof typeof actionCatalog
  label: string
} & Omit<ComponentProps<'button'>, 'children'>) {
  return (
    <span className="zone-action">
      <button type="button" {...props}>
        {label}
      </button>
      <HelpBadge label={label}>{actionCatalog[action]}</HelpBadge>
    </span>
  )
}
