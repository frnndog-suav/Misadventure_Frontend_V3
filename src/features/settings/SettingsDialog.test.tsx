import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { readInventorySide } from './preferences'
import { SettingsButton } from './SettingsDialog'

describe('Configurações', () => {
  beforeEach(() => localStorage.clear())

  it('REQ-130: o diálogo oferece "Inventário à direita" (padrão) e "Inventário à esquerda"', () => {
    render(<SettingsButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Configurações' }))
    expect(screen.getByRole('dialog', { name: 'Configurações' })).toBeVisible()
    expect(
      screen.getByRole('radio', { name: 'Inventário à direita' }),
    ).toBeChecked()
    fireEvent.click(
      screen.getByRole('radio', { name: 'Inventário à esquerda' }),
    )
    expect(readInventorySide()).toBe('left')
    expect(
      screen.getByRole('radio', { name: 'Inventário à esquerda' }),
    ).toBeChecked()
  })

  it('REQ-130: Esc fecha e devolve o foco ao botão', () => {
    render(<SettingsButton />)
    const button = screen.getByRole('button', { name: 'Configurações' })
    button.focus()
    fireEvent.click(button)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(button).toHaveFocus()
  })
})
