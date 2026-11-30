import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { whisperingGroveFixture } from '../../mocks/catalogFixtures'
import { DetailCard } from './DetailCard'

function target() {
  return screen.getByRole('group', { name: 'Bosque Sussurrante' })
}

describe('DetailCard', () => {
  it('REQ-129: clique direito abre o modal com a carta e impede o menu do navegador', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    expect(fireEvent.contextMenu(target())).toBe(false)
    const dialog = screen.getByRole('dialog', {
      name: 'Detalhe: Bosque Sussurrante',
    })
    expect(dialog).toBeVisible()
  })

  it('REQ-129: Shift+F10 e a tecla de menu abrem o modal; Esc fecha', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    target().focus()
    fireEvent.keyDown(target(), { key: 'F10', shiftKey: true })
    expect(screen.getByRole('dialog')).toBeVisible()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(target()).toHaveFocus()
    fireEvent.keyDown(target(), { key: 'ContextMenu' })
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('REQ-129: "Fechar" fecha e devolve o foco à carta', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    target().focus()
    fireEvent.contextMenu(target())
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(target()).toHaveFocus()
  })
})
