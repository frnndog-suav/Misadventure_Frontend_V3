import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EffectIcons } from './EffectIcons'

describe('EffectIcons (REQ-247, D-136)', () => {
  it('REQ-247: ícones de descarte e de seleção de atributo com nome acessível', () => {
    render(
      <EffectIcons
        text="Descarte 1 carta e compre 2."
        items={[
          {
            glyph: { kind: 'action', id: 'discard' },
            label: '−1',
            trend: 'negative',
          },
          {
            glyph: { kind: 'action', id: 'attributeSelect' },
            label: '+2',
            trend: 'positive',
          },
        ]}
      />,
    )
    const discard = screen.getByRole('img', { name: 'Descarte: −1' })
    expect(discard.querySelector('.resource-icon__glyph')).toHaveAttribute(
      'src',
      expect.stringContaining('discard'),
    )
    const select = screen.getByRole('img', { name: 'Seleção de atributo: +2' })
    expect(select.querySelector('.resource-icon__glyph')).toHaveAttribute(
      'src',
      expect.stringContaining('attribute-select'),
    )
  })
})
