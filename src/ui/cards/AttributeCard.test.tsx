import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { attributeSchema } from '../../api/vocabulary'
import { strengthBasicFixture } from '../../mocks/catalogFixtures'
import { AttributeCard } from './AttributeCard'
import { DetailCard } from './DetailCard'
import defaultCardArt from './default-card-art.webp'

if (strengthBasicFixture.type !== 'attribute') throw new Error('fixture')
const basic = { ...strengthBasicFixture, attributeArt: 'standard' as const }
const exclusive = {
  ...basic,
  attributeArt: 'exclusive' as const,
  imageUrl: '/fixtures/chosen-art.webp',
}

describe('REQ-182: carta de atributo', () => {
  it('usa o fundo local e um ícone distinto para cada um dos nove atributos', () => {
    const { rerender } = render(<AttributeCard card={basic} />)
    const icons = attributeSchema.options.map((attribute) => {
      rerender(<AttributeCard card={{ ...basic, attributes: [attribute] }} />)
      const face = screen.getByRole('article', { name: 'Atributo Básico' })
      expect(face).toHaveTextContent(/^Atributo Básico$/)
      expect(face.querySelector('.game-card-art')).toHaveAttribute(
        'src',
        expect.stringContaining('attribute_background_image.webp'),
      )
      const icon = face.querySelector('.attribute-card-icon')
      expect(icon).toBeInTheDocument()
      return icon?.getAttribute('src')
    })
    expect(icons.map((src) => src?.split('/').at(-1))).toEqual([
      'strength.webp',
      'dexteriety.webp',
      'endurance.webp',
      'intelligence.webp',
      'wisdom.webp',
      'charisma.webp',
      'spirit.webp',
      'sanity.webp',
      'lucky.webp',
    ])
  })

  it.each([
    ['basic', 'Atributo Básico'],
    ['synergy', 'Atributo Sinérgico'],
    ['enhanced', 'Atributo Aprimorado'],
  ] as const)(
    'mostra apenas o título e a arte vinculada para %s',
    (attributeKind, title) => {
      render(<AttributeCard card={{ ...exclusive, attributeKind }} />)
      const face = screen.getByRole('article', { name: title })
      expect(face.textContent).toBe(title)
      expect(face.querySelector('img')).toHaveAttribute(
        'src',
        exclusive.imageUrl,
      )
    },
  )

  it('usa a arte genérica para uma exclusiva sem URL ou com URL quebrada', () => {
    const { rerender } = render(<AttributeCard card={exclusive} />)
    fireEvent.error(document.querySelector('.game-card-art')!)
    expect(document.querySelector('.game-card-art')).toHaveAttribute(
      'src',
      defaultCardArt,
    )
    rerender(<AttributeCard card={{ ...exclusive, imageUrl: null }} />)
    expect(document.querySelector('.game-card-art')).toHaveAttribute(
      'src',
      defaultCardArt,
    )
  })

  it('REQ-306: mostra atributos e efeitos somente nas informações do detalhe', () => {
    render(
      <DetailCard
        card={{
          ...exclusive,
          attributeKind: 'enhanced',
          attributes: ['charisma', 'wisdom'],
          effects: [
            {
              trigger: null,
              cost: [],
              activation: [],
              duration: { kind: 'immediate' },
              text: '+1 de Ataque neste combate.',
              mark: null,
            },
          ],
        }}
      />,
    )
    expect(screen.queryByRole('list', { name: 'Atributos' })).toBeNull()
    expect(screen.queryByText('+1 de Ataque neste combate.')).toBeNull()
    fireEvent.contextMenu(screen.getByRole('group'))
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver informações da carta' }),
    )
    const detail = within(screen.getByRole('dialog', { name: /^Informações:/ }))
    expect(detail.getByRole('list', { name: 'Atributos' })).toHaveTextContent(
      '1 Carisma1 Sabedoria',
    )
    expect(detail.getByText('+1 de Ataque neste combate.')).toBeVisible()
  })
})
