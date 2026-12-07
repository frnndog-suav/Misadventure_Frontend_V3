import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GlassPanel } from './GlassPanel'

describe('GlassPanel', () => {
  it('D-87: renderiza o conteúdo sobre a superfície de vidro e repassa atributos', () => {
    render(
      <GlassPanel className="extra" aria-label="Builds salvas">
        Conteúdo
      </GlassPanel>,
    )
    const panel = screen.getByLabelText('Builds salvas')
    expect(panel).toHaveTextContent('Conteúdo')
    expect(panel).toHaveClass('glass-panel', 'extra')
  })
})
