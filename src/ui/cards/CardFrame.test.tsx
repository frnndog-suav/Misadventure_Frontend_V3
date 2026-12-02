import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import relicImage from '../test-assets/test-relic-image.svg'
import defaultCardArt from './default-card-art.webp'
import { CardFrame } from './parts'

describe('CardFrame — arte da carta', () => {
  it('REQ-155: com imageUrl, mostra a imagem decorativa logo abaixo do nome', () => {
    render(
      <CardFrame imageUrl={relicImage} name="Carta com arte">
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

  it('REQ-155: imageUrl null → arte padrão "?" e o resto da carta igual', () => {
    render(
      <CardFrame imageUrl={null} name="Carta sem arte">
        <p>Texto da carta</p>
      </CardFrame>,
    )
    const card = screen.getByRole('article', { name: 'Carta sem arte' })
    const frame = card.querySelector('.game-card-art--pending')
    expect(frame).not.toBeNull()
    expect(frame).toHaveAttribute('aria-hidden', 'true')
    expect(frame).toHaveAttribute('src', defaultCardArt)
    expect(frame).toHaveAttribute('alt', '')
    expect(card.querySelectorAll('img')).toHaveLength(1)
    expect(screen.getByText('Texto da carta')).toBeVisible()
  })

  it('REQ-155: imagem que não carrega → arte padrão "?", sem loop', () => {
    render(
      <CardFrame imageUrl="/quebrada.webp" name="Carta quebrada">
        <p>Texto da carta</p>
      </CardFrame>,
    )
    const card = screen.getByRole('article', { name: 'Carta quebrada' })
    fireEvent.error(card.querySelector('img')!)
    const fallback = card.querySelector('img.game-card-art--pending')
    expect(fallback).toHaveAttribute('src', defaultCardArt)
    expect(card.querySelectorAll('img')).toHaveLength(1)
    // erro na própria arte padrão não troca nada (sem loop)
    fireEvent.error(fallback!)
    expect(card.querySelector('img.game-card-art--pending')).toBe(fallback)
  })
})
