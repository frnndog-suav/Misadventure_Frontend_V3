import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import relicImage from '../test-assets/test-relic-image.svg'
import { CardFrame } from './parts'

vi.mock('./cardArt', () => ({
  cardArt: (cardId: string) => (cardId === 'test.with-art' ? relicImage : null),
}))

describe('CardFrame — arte da carta', () => {
  it('REQ-154: com arquivo, mostra a imagem decorativa logo abaixo do nome', () => {
    render(
      <CardFrame cardId="test.with-art" name="Carta com arte">
        <p>Texto da carta</p>
      </CardFrame>,
    )
    const card = screen.getByRole('article', { name: 'Carta com arte' })
    const img = card.querySelector('img.game-card-art')
    expect(img).not.toBeNull()
    expect(img).toHaveAttribute('src', relicImage)
    expect(img).toHaveAttribute('alt', '')
    expect(card.querySelector('.game-card-name')?.nextElementSibling).toBe(img)
    expect(card.querySelector('.game-card-art--pending')).toBeNull()
  })

  it('REQ-154: sem arquivo, moldura de arte pendente e o resto da carta igual', () => {
    render(
      <CardFrame cardId="test.no-art" name="Carta sem arte">
        <p>Texto da carta</p>
      </CardFrame>,
    )
    const card = screen.getByRole('article', { name: 'Carta sem arte' })
    const frame = card.querySelector('.game-card-art--pending')
    expect(frame).not.toBeNull()
    expect(frame).toHaveAttribute('aria-hidden', 'true')
    expect(card.querySelector('img')).toBeNull()
    expect(screen.getByText('Texto da carta')).toBeVisible()
  })
})
