import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { buildRules } from './rulesDocument'
import readme from '../../../docs/README.md?raw'
import './rules.css'

const rules = buildRules(readme)

/** Parte I do README com sumário (REQ-226). Carregado sob demanda por `RulesText`. */
export default function RulesBody({ section }: { section?: string }) {
  const root = useRef<HTMLDivElement>(null)
  // Em tela estreita o sumário começa recolhido, acima do texto (T-423).
  const [tocOpen, setTocOpen] = useState(
    () => !window.matchMedia?.('(max-width: 60rem)').matches,
  )
  const targetId = section === undefined ? null : rules.sectionId(section)

  useLayoutEffect(() => {
    if (targetId !== null) scrollToId(root.current, targetId)
  }, [targetId])

  // Âncoras (sumário e referências cruzadas do README) rolam dentro do texto,
  // sem trocar a rota.
  function onClick(event: MouseEvent<HTMLElement>) {
    const link = (event.target as Element).closest('a')
    const href = link?.getAttribute('href')
    if (href === null || href === undefined || !href.startsWith('#')) return
    event.preventDefault()
    scrollToId(root.current, decodeURIComponent(href.slice(1)))
  }

  return (
    <div ref={root} className="rules" onClick={onClick}>
      <nav aria-label="Sumário" className="rules__toc">
        <details
          open={tocOpen}
          onToggle={(event) => setTocOpen(event.currentTarget.open)}
        >
          <summary>Sumário</summary>
          <ul>
            {rules.toc.map((entry) => (
              <li key={entry.id} data-depth={entry.depth}>
                <a href={`#${entry.id}`}>{entry.text}</a>
              </li>
            ))}
          </ul>
        </details>
      </nav>
      <div
        className="rules__text"
        dangerouslySetInnerHTML={{ __html: rules.html }}
      />
    </div>
  )
}

function scrollToId(root: HTMLElement | null, id: string) {
  root?.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({
    block: 'start',
  })
}
