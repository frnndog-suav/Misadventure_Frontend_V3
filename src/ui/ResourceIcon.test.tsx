import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ResourceIcon } from './ResourceIcon'
import { resourceCatalog, resourceIds } from './resourceIcons'
import { termCatalog } from './terms'

describe('ResourceIcon', () => {
  it.each(resourceIds)(
    'REQ-249: %s tem a imagem do autor, o nome acessível e foco',
    (resource) => {
      const { container } = render(<ResourceIcon resource={resource} />)
      const icon = screen.getByRole('img', {
        name: resourceCatalog[resource].name,
      })
      expect(icon).toHaveAttribute('tabindex', '0')
      const image = container.querySelector('img.resource-icon__glyph')
      expect(image?.getAttribute('src')).toBe(resourceCatalog[resource].icon)
      expect(image).toHaveAttribute('alt', '')
    },
  )

  it('REQ-249: os nomes do catálogo são os da spec', () => {
    expect(
      Object.fromEntries(
        resourceIds.map((id) => [id, resourceCatalog[id].name]),
      ),
    ).toEqual({
      gold: 'Ouro',
      health: 'Vida',
      peak: 'Pico',
      vigor: 'Vigor',
      actionPoints: 'Pontos de ação',
      moveDistanceBonus: 'Movimento extra',
      attributeDeck: 'Baralho de atributos',
    })
  })

  it('REQ-249: sem os textos do autor, o tooltip mostra o nome e a descrição atual do termo', () => {
    render(<ResourceIcon resource="vigor" />)
    fireEvent.focus(screen.getByRole('img', { name: 'Vigor' }))
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Vigor')
    expect(tip).toHaveTextContent(termCatalog.vigor.description)
  })

  it('REQ-249: sem textos nem descrição, o tooltip mostra só o nome', () => {
    render(<ResourceIcon resource="gold" />)
    fireEvent.mouseEnter(screen.getByRole('img', { name: 'Ouro' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent(/^Ouro$/)
  })

  it('REQ-249: com os quatro textos, o tooltip mostra nome e as partes na ordem', () => {
    render(
      <ResourceIcon
        resource="gold"
        help={{
          whatIs: 'A moeda.',
          whatItDoes: 'Paga compras.',
          example: 'Comprar um item.',
          inGame: 'Limita o mercado.',
        }}
      />,
    )
    fireEvent.focus(screen.getByRole('img', { name: 'Ouro' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'OuroO que éA moeda.O que fazPaga compras.ExemploComprar um item.No jogoLimita o mercado.',
    )
  })

  it('REQ-249: o rótulo entra no ícone e no nome acessível; a seta aparece só quando pedida', () => {
    const { container, rerender } = render(
      <ResourceIcon resource="gold" label="+3" trend="positive" />,
    )
    const icon = screen.getByRole('img', { name: 'Ouro: +3' })
    expect(icon).toHaveTextContent('+3')
    const arrow = container.querySelector('img.resource-icon__trend')
    expect(arrow?.getAttribute('src')).toContain('positive')
    rerender(<ResourceIcon resource="gold" label="−2" trend="negative" />)
    expect(
      container.querySelector('img.resource-icon__trend')?.getAttribute('src'),
    ).toContain('negative')
    rerender(<ResourceIcon resource="gold" />)
    expect(container.querySelector('img.resource-icon__trend')).toBeNull()
  })
})
