import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import { healingPotionFixture } from '../../mocks/catalogFixtures'
import { CardStage } from './CardStage'

const spins = (card: Card) =>
  render(
    <CardStage card={card} outcome={undefined} onClose={() => {}} />,
  ).container.querySelector('.card-detail__card--material') !== null

describe('T-426: fundo do material no detalhe', () => {
  it('REQ-306: só a carta de material gira o fundo', () => {
    expect(spins({ ...healingPotionFixture, itemCategory: 'material' })).toBe(
      true,
    )
    expect(spins({ ...healingPotionFixture, itemCategory: 'consumable' })).toBe(
      false,
    )
  })
})
