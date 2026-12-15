import { Tooltip } from './overlays/Tooltip'
import {
  resourceCatalog,
  trendIcons,
  type ResourceEntry,
  type ResourceHelp,
  type ResourceId,
  type Trend,
} from './resourceIcons'
import './kit.css'

const helpParts: [keyof ResourceHelp, string][] = [
  ['whatIs', 'O que é'],
  ['whatItDoes', 'O que faz'],
  ['example', 'Exemplo'],
  ['inGame', 'No jogo'],
]

/**
 * Ícone de recurso (REQ-249, D-126), no padrão do `ModifierIcon`. O tooltip
 * traz o nome e as quatro partes do autor (D-130). `label` (valor pronto, sem cálculo) aparece no ícone e
 * no nome acessível; `trend` põe a seta de ganho ou perda no canto.
 */
export function ResourceIcon({
  resource,
  label,
  trend,
  inline,
}: {
  resource: ResourceId
  label?: string
  trend?: Trend
  /** Pequeno, na altura do texto, com o rótulo ao lado (REQ-248). */
  inline?: boolean
}) {
  const entry: ResourceEntry = resourceCatalog[resource]
  return (
    <Tooltip
      text={
        <>
          <strong>{entry.name}</strong>
          <dl className="resource-icon__help">
            {helpParts.map(([key, title]) => (
              <div key={key}>
                <dt>{title}</dt>
                <dd>{entry.help[key]}</dd>
              </div>
            ))}
          </dl>
        </>
      }
    >
      {(trigger) => (
        <span
          className={
            inline ? 'resource-icon resource-icon--inline' : 'resource-icon'
          }
          role="img"
          aria-label={
            label === undefined ? entry.name : `${entry.name}: ${label}`
          }
          tabIndex={0}
          {...trigger}
        >
          <img className="resource-icon__glyph" src={entry.icon} alt="" />
          {trend && (
            <img
              className="resource-icon__trend"
              src={trendIcons[trend]}
              alt=""
            />
          )}
          {label !== undefined && (
            <span className="resource-icon__label" aria-hidden="true">
              {label}
            </span>
          )}
        </span>
      )}
    </Tooltip>
  )
}
