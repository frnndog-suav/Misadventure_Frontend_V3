import { useRef, useState, type ReactNode } from 'react'
import { HelpIcon } from './HelpIcon'
import { Popover } from './overlays/Popover'
import { Tooltip } from './overlays/Tooltip'
import { splitRuleCitations } from './rules/citations'
import { RulesModal } from './rules/RulesModal'
import './kit.css'

/**
 * "?" de ajuda (D-87, REQ-199, REQ-219): botão pequeno cujo tooltip abre por foco e
 * hover. `label` diz de que é a ajuda (nome acessível "Ajuda: {label}").
 * Com citação do README no texto, vira um popover clicável (REQ-226).
 */
export function HelpBadge({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const parts = typeof children === 'string' ? splitRuleCitations(children) : []
  if (parts.some((part) => typeof part !== 'string'))
    return <CitedHelpBadge label={label} parts={parts} />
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

/** Ajuda com citações: cada uma é o link "Regras 24.3" que abre o modal das regras (REQ-226). */
function CitedHelpBadge({
  label,
  parts,
}: {
  label: string
  parts: ReturnType<typeof splitRuleCitations>
}) {
  const badge = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<string | null>(null)
  return (
    <>
      <button
        ref={badge}
        type="button"
        className="help-badge"
        aria-label={`Ajuda: ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <HelpIcon />
      </button>
      <Popover
        open={open}
        anchor={badge}
        title={`Ajuda: ${label}`}
        onClose={() => setOpen(false)}
      >
        <p>
          {parts.map((part, index) =>
            typeof part === 'string' ? (
              part
            ) : (
              <button
                key={index}
                type="button"
                className="rule-link"
                onClick={() => {
                  setOpen(false)
                  setSection(part.section)
                }}
              >
                Regras {part.section}
              </button>
            ),
          )}
        </p>
      </Popover>
      <RulesModal
        section={section}
        onClose={() => setSection(null)}
        returnFocusRef={badge}
      />
    </>
  )
}
