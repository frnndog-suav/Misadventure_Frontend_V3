import type { ReactNode } from 'react'
import './kit.css'

export type ReadOnlyEntry = readonly [label: string, value: ReactNode]

/**
 * Campos só para leitura (REQ-232, D-121): cada rótulo com o valor logo abaixo,
 * sem os controles do formulário. Valor vazio aparece como "—".
 */
export function ReadOnlyFields({
  entries,
}: {
  entries: readonly ReadOnlyEntry[]
}) {
  return (
    <dl className="read-only-fields">
      {entries.map(([label, value], index) => (
        <div key={index}>
          <dt>{label}</dt>
          <dd>{value === '' || value == null ? '—' : value}</dd>
        </div>
      ))}
    </dl>
  )
}
