import { describe, expect, it } from 'vitest'
import { formatPlayTime } from './formatPlayTime'

describe('REQ-317: formato do tempo', () => {
  it.each([
    [0, 'menos de 1 min'],
    [59, 'menos de 1 min'],
    [60, '1 min'],
    [3599, '59 min'],
    [3600, '1 h 0 min'],
    [7325, '2 h 2 min'],
    [90000, '25 h 0 min'],
  ])('REQ-317: %i s vira "%s"', (seconds, text) => {
    expect(formatPlayTime(seconds)).toBe(text)
  })
})
