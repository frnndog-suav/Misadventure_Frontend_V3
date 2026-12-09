import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HelpBadge } from './HelpBadge'

describe('HelpBadge', () => {
  it('REQ-199: mostra o "?" com nome acessível e o tooltip no foco e no hover', () => {
    render(<HelpBadge label="Etiquetas">O que são etiquetas.</HelpBadge>)
    const badge = screen.getByRole('button', { name: 'Ajuda: Etiquetas' })
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.focus(badge)
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'O que são etiquetas.',
    )
    expect(badge).toHaveAccessibleDescription('O que são etiquetas.')

    fireEvent.blur(badge)
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.mouseEnter(badge)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    fireEvent.mouseLeave(badge)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-219: mostra a imagem de ajuda no lugar do caractere "?"', () => {
    const { container } = render(
      <HelpBadge label="Etiquetas">Ajuda.</HelpBadge>,
    )
    const badge = screen.getByRole('button', { name: 'Ajuda: Etiquetas' })
    expect(badge).not.toHaveTextContent('?')
    const icon = container.querySelector('img')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('alt', '')
    expect(icon?.getAttribute('src')).toMatch(/help/)
  })

  it('REQ-199: Esc fecha só o tooltip', () => {
    render(<HelpBadge label="Etiquetas">Ajuda.</HelpBadge>)
    const badge = screen.getByRole('button', { name: 'Ajuda: Etiquetas' })
    fireEvent.focus(badge)
    fireEvent.keyDown(badge, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })
})
