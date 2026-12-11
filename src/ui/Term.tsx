import { Tooltip } from './overlays/Tooltip'
import { termCatalog, type TermId } from './terms'
import './Term.css'

/**
 * Termo do jogo com destaque e tooltip explicativo (REQ-03). `label` troca o
 * texto exibido quando a frase pede outra flexão (ex.: "ponto de ação").
 */
export function Term({ id, label }: { id: TermId; label?: string }) {
  const entry = termCatalog[id]

  return (
    <Tooltip text={entry.description}>
      {(trigger) => (
        <span {...trigger} className="term" tabIndex={0}>
          {label ?? entry.name}
        </span>
      )}
    </Tooltip>
  )
}
