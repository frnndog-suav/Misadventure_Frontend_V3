import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AnySymbolIcon } from './AnySymbolIcon'

describe('REQ-246: ícone de símbolos quaisquer', () => {
  it('REQ-246: mostra a quantidade no centro e tem nome acessível no plural', () => {
    render(<AnySymbolIcon count={2} />)
    const icon = screen.getByRole('img', { name: '2 símbolos quaisquer' })
    expect(icon).toHaveTextContent('2')
  })

  it('REQ-246: no singular, "1 símbolo qualquer"', () => {
    render(<AnySymbolIcon count={1} />)
    expect(
      screen.getByRole('img', { name: '1 símbolo qualquer' }),
    ).toBeInTheDocument()
  })

  it('REQ-246: com o cursor ou o foco aparece o tooltip', () => {
    render(<AnySymbolIcon count={3} />)
    const icon = screen.getByRole('img', { name: '3 símbolos quaisquer' })
    fireEvent.focus(icon)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Símbolos quaisquer')
  })
})
