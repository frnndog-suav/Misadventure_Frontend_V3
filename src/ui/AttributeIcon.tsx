import { attributeIcons } from './attributeIcons'
import { Tooltip } from './overlays/Tooltip'
import { termCatalog } from './terms'
import type { Attribute } from '../api/catalog'
import './kit.css'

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
          <img src={attributeIcons[attribute]} alt="" width={32} height={32} />
        </span>
      )}
    </Tooltip>
  )
}
