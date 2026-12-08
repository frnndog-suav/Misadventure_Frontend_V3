import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AttributeIcon } from './AttributeIcon'

describe('REQ-213: ícone de atributo', () => {
  it('REQ-213: tem o nome do atributo como rótulo acessível', () => {
    render(<AttributeIcon attribute="strength" />)
    expect(screen.getByRole('img', { name: 'Força' })).toBeInTheDocument()
  })

  it('REQ-213: com o cursor ou o foco aparece o nome do atributo', () => {
    render(<AttributeIcon attribute="endurance" />)
    const icon = screen.getByRole('img', { name: 'Resistência' })
    fireEvent.mouseEnter(icon)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Resistência')
    fireEvent.mouseLeave(icon)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    fireEvent.focus(icon)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Resistência')
  })
})
