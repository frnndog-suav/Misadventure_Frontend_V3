import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ReadOnlyFields } from './ReadOnlyFields'

describe('REQ-232: tabelas compactas e "Ver" limpo', () => {
  it('REQ-232: cada campo mostra o rótulo e o valor logo abaixo, e valor vazio vira "—"', () => {
    render(
      <ReadOnlyFields
        entries={[
          ['Nome', 'Golpe'],
          ['Poder', ''],
        ]}
      />,
    )
    expect(
      screen.getByText('Nome', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('Golpe')
    expect(
      screen.getByText('Poder', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('—')
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})
