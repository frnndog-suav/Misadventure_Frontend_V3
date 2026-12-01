import { describe, expect, it } from 'vitest'
import { avatarArtFromFiles } from './avatarArt'

describe('avatarArtFromFiles', () => {
  const art = avatarArtFromFiles({
    '../assets/avatars/test-avatar-a.webp': '/assets/test-avatar-a-abc.webp',
  })

  it('REQ-152: id → arquivo avatars/{id}.webp', () => {
    expect(art('test-avatar-a')).toBe('/assets/test-avatar-a-abc.webp')
  })

  it('REQ-152: sem arquivo, sem imagem (null)', () => {
    expect(art('test-avatar-b')).toBeNull()
  })
})
