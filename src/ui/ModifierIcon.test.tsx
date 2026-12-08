import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { modifierSchema } from '../api/vocabulary'
import { ModifierIcon } from './ModifierIcon'
import { termCatalog } from './terms'

describe('ModifierIcon', () => {
  it.each(modifierSchema.options)(
    'REQ-215: %s usa a moldura comum e o ícone próprio, com o nome acessível',
    (modifier) => {
      const { container } = render(<ModifierIcon modifier={modifier} />)
      const icon = screen.getByRole('img', {
        name: termCatalog[modifier].name,
      })
      const images = container.querySelectorAll('img')
      expect(images).toHaveLength(2)
      expect(images[0]).toHaveClass('modifier-icon__frame')
      expect(images[1]).toHaveClass('modifier-icon__glyph')
      expect(images[0].getAttribute('src')).toContain('frame')
      expect(images[1].getAttribute('src')).toContain(modifier)
      expect(icon).toHaveAttribute('tabindex', '0')
    },
  )

  it('REQ-215: com foco ou cursor, o tooltip traz o nome e a frase do impacto', () => {
    render(<ModifierIcon modifier="attack" />)
    const icon = screen.getByRole('img', { name: 'Ataque' })
    fireEvent.focus(icon)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Ataque')
    expect(tip).toHaveTextContent(termCatalog.attack.description)
    fireEvent.blur(icon)
    fireEvent.mouseEnter(icon)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
  })

  it('REQ-215: com value, o nome acessível leva o valor e ele aparece no ícone; detail entra no tooltip', () => {
    render(
      <ModifierIcon
        modifier="attack"
        value={6}
        detail={<span>Valor final: 6</span>}
      />,
    )
    const icon = screen.getByRole('img', { name: 'Ataque: 6' })
    expect(icon).toHaveTextContent('6')
    fireEvent.focus(icon)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent(termCatalog.attack.description)
    expect(tip).toHaveTextContent('Valor final: 6')
  })
})
