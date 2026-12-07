import type { ReactNode } from 'react'
import './kit.css'

/**
 * Texto que explica a opção escolhida num seletor (REQ-202, D-87). Sem
 * escolha, ou sem texto para ela, não renderiza nada.
 */
export function OptionExplanation({
  value,
  explanations,
}: {
  value: string
  explanations: Readonly<Record<string, ReactNode>>
}) {
  const text = Object.hasOwn(explanations, value) ? explanations[value] : null
  if (text === null || text === undefined) return null
  return (
    <p className="option-explanation" aria-live="polite">
      {text}
    </p>
  )
}
