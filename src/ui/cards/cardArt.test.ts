import { describe, expect, it } from 'vitest'
import { cardArtFromFiles } from './cardArt'

describe('cardArtFromFiles', () => {
  const art = cardArtFromFiles({
    '../../assets/cards/base/crown-city.webp': '/assets/crown-city-abc.webp',
    '../../assets/cards/montressor/red-potion.webp': '/assets/red-potion.webp',
  })

  it('REQ-154: id {coleção}.{slug} → arquivo cards/{coleção}/{slug}.webp', () => {
    expect(art('base.crown-city')).toBe('/assets/crown-city-abc.webp')
    expect(art('montressor.red-potion')).toBe('/assets/red-potion.webp')
  })

  it('REQ-154: sem arquivo, sem arte (null)', () => {
    expect(art('base.red-potion')).toBeNull()
    expect(art('fixture.unknown')).toBeNull()
    expect(art('sem-ponto')).toBeNull()
  })
})
