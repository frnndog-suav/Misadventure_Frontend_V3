import { Fragment } from 'react'
import { Tooltip } from './overlays/Tooltip'
import { splitTerms } from './splitTerms'
import { termCatalog } from './terms'
import './Term.css'

/**
 * Texto com os termos do catálogo em destaque e tooltip (REQ-223). Usa o
 * `Tooltip` em portal: o do `Term` seria cortado pela rolagem da carta.
 */
export function TermText({ text }: { text: string }) {
  return (
    <>
      {splitTerms(text).map((part, index) => {
        const { id } = part
        if (id === undefined)
          return <Fragment key={index}>{part.text}</Fragment>
        return (
          <Tooltip key={index} text={termCatalog[id].description}>
            {(trigger) => (
              <span className="term" tabIndex={0} {...trigger}>
                {part.text}
              </span>
            )}
          </Tooltip>
        )
      })}
    </>
  )
}
