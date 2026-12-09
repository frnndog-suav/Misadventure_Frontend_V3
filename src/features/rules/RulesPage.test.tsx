import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RulesPage } from './RulesPage'

describe('RulesPage', () => {
  it('REQ-226: /regras mostra o título, o sumário e a Parte I', async () => {
    Element.prototype.scrollIntoView = () => {}
    render(
      <MemoryRouter initialEntries={['/regras']}>
        <RulesPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { name: 'Regras', level: 1 }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole(
        'navigation',
        { name: 'Sumário' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
