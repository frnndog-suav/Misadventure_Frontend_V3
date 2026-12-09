import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HelpBadge } from '../HelpBadge'

const scrollIntoView = vi.fn()
beforeEach(() => {
  scrollIntoView.mockClear()
  Element.prototype.scrollIntoView = function (this: Element) {
    scrollIntoView(this.id)
  }
})

describe('REQ-226: ajuda com citação do README', () => {
  it('abre um popover clicável, com a citação como link "Regras 24.3"', () => {
    render(
      <HelpBadge label="Raridade">
        Aparece em boosters (README 24.3).
      </HelpBadge>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ajuda: Raridade' }))
    const popover = screen.getByRole('dialog', { name: 'Ajuda: Raridade' })
    expect(popover).toHaveTextContent('Aparece em boosters (')
    expect(
      screen.getByRole('button', { name: 'Regras 24.3' }),
    ).toBeInTheDocument()
  })

  it('o link abre o modal com as regras rolado até a seção; Esc fecha só o modal', async () => {
    render(
      <HelpBadge label="Raridade">
        Aparece em boosters (README 24.3).
      </HelpBadge>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ajuda: Raridade' }))
    fireEvent.click(screen.getByRole('button', { name: 'Regras 24.3' }))
    const modal = await screen.findByRole(
      'dialog',
      { name: 'Regras 24.3' },
      { timeout: 5000 },
    )
    await screen.findByRole(
      'heading',
      { name: /^24\.3 Boosters/ },
      { timeout: 5000 },
    )
    expect(scrollIntoView).toHaveBeenCalledWith('243-boosters')
    fireEvent.keyDown(modal, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Regras 24.3' })).toBeNull()
  })

  it('ajuda sem citação segue como tooltip (REQ-199)', () => {
    render(<HelpBadge label="Etiquetas">Sem citação.</HelpBadge>)
    fireEvent.focus(screen.getByRole('button', { name: 'Ajuda: Etiquetas' }))
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
  })
})
