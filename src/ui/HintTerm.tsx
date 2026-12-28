import { Tooltip } from './overlays/Tooltip'
import './Term.css'
import './kit.css'

/** Dica de um termo em três partes, como o autor pediu (REQ-335, REQ-339). */
export type Hint = {
  name: string
  whatIs: string
  howItWorks: string
  example: string
}

/** Termo com destaque e tooltip: o que é, como funciona e exemplo. */
export function HintTerm({ hint, label }: { hint: Hint; label?: string }) {
  return (
    <Tooltip
      text={
        <>
          <strong>{hint.name}</strong>
          <dl className="resource-icon__help">
            {(
              [
                ['O que é', hint.whatIs],
                ['Como funciona', hint.howItWorks],
                ['Exemplo', hint.example],
              ] as const
            ).map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </>
      }
    >
      {(trigger) => (
        <span {...trigger} className="term" tabIndex={0}>
          {label ?? hint.name}
        </span>
      )}
    </Tooltip>
  )
}
