import { Tooltip } from './overlays/Tooltip'
import { termCatalog } from './terms'
import type { Attribute } from '../api/catalog'
import './kit.css'

/**
 * Ícone redondo de atributo (REQ-213). A arte é do autor e ainda não foi
 * entregue (/assets, `art: 'pending'`): a moldura mostra a inicial do nome,
 * e o nome é o rótulo acessível e o tooltip.
 */
export function AttributeIcon({ attribute }: { attribute: Attribute }) {
  const { name } = termCatalog[attribute]
  return (
    <Tooltip text={<strong>{name}</strong>}>
      {(trigger) => (
        <span
          className="attribute-icon"
          role="img"
          aria-label={name}
          tabIndex={0}
          {...trigger}
        >
          <span aria-hidden="true">{name.slice(0, 1)}</span>
        </span>
      )}
    </Tooltip>
  )
}
