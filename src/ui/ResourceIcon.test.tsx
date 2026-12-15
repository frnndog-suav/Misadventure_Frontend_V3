import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ResourceIcon } from './ResourceIcon'
import {
  requirementResource,
  resourceCatalog,
  resourceIds,
} from './resourceIcons'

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

  it.each(resourceIds)(
    'REQ-249: %s mostra no tooltip o nome e as quatro partes na ordem',
    (resource) => {
      const { name, help } = resourceCatalog[resource]
      render(<ResourceIcon resource={resource} />)
      fireEvent.focus(screen.getByRole('img', { name }))
      for (const part of Object.values(help)) expect(part).not.toBe('')
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        `${name}O que é${help.whatIs}O que faz${help.whatItDoes}` +
          `Exemplo${help.example}No jogo${help.inGame}`,
      )
    },
  )

  it('REQ-249: os textos do Ouro são os aprovados pelo autor', () => {
    render(<ResourceIcon resource="gold" />)
    fireEvent.mouseEnter(screen.getByRole('img', { name: 'Ouro' }))
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent(
      'O que éO dinheiro do jogo. São moedas de ouro que ficam na bolsa e não ocupam slot.',
    )
    expect(tip).toHaveTextContent(
      'No jogoA bolsa comporta 300 moedas e o cofre 2.000. As duas capacidades podem ser expandidas no mercado.',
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

describe('ResourceIcon inline (REQ-248)', () => {
  it('REQ-248: a versão inline leva a classe pequena, o rótulo e o nome acessível', () => {
    render(<ResourceIcon resource="gold" label="12" inline />)
    const icon = screen.getByRole('img', { name: 'Ouro: 12' })
    expect(icon).toHaveClass('resource-icon', 'resource-icon--inline')
    expect(icon).toHaveTextContent('12')
  })
})

describe('requirementResource (REQ-248)', () => {
  it.each([
    [{ kind: 'payGold' }, 'gold'],
    [{ kind: 'spendVigor' }, 'vigor'],
    [{ kind: 'minimum', stat: 'peak' }, 'peak'],
    [{ kind: 'minimum', stat: 'vigor' }, 'vigor'],
    [{ kind: 'minimum', stat: 'attack' }, null],
    [{ kind: 'attributes' }, null],
    [{ text: 'sem tipo' }, null],
  ])('REQ-248: %j → %s', (requirement, expected) => {
    expect(requirementResource(requirement)).toBe(expected)
  })
})
