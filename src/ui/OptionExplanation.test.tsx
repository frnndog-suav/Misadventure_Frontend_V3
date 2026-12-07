import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OptionExplanation } from './OptionExplanation'

const explanations = {
  onStart: 'Dispara quando o combate começa.',
  onHit: (
    <>
      Dispara quando o ataque <strong>acerta</strong>.
    </>
  ),
}

describe('OptionExplanation', () => {
  it('REQ-202: mostra o texto da opção escolhida e troca ao mudar a escolha', () => {
    const { rerender } = render(
      <OptionExplanation value="onStart" explanations={explanations} />,
    )
    expect(screen.getByText('Dispara quando o combate começa.')).toBeVisible()

    rerender(<OptionExplanation value="onHit" explanations={explanations} />)
    expect(screen.queryByText('Dispara quando o combate começa.')).toBeNull()
    expect(screen.getByText('acerta')).toBeInTheDocument()
  })

  it('REQ-202: sem escolha ou sem texto para a opção, não renderiza nada', () => {
    const { container, rerender } = render(
      <OptionExplanation value="" explanations={explanations} />,
    )
    expect(container).toBeEmptyDOMElement()
    rerender(<OptionExplanation value="outra" explanations={explanations} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('REQ-202: o texto é anunciado ao mudar (região polite)', () => {
    render(<OptionExplanation value="onStart" explanations={explanations} />)
    expect(
      screen.getByText('Dispara quando o combate começa.'),
    ).toHaveAttribute('aria-live', 'polite')
  })
})
