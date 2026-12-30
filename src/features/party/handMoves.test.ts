import { describe, expect, it } from 'vitest'
import { handMoves } from './handMoves'

const hand = (ids: string[], deck: number, discard: number) => ({
  handCopies: ids.map((copyId) => ({ copyId, cardId: 'c' })),
  attributeDeckCount: deck,
  attributeDiscardPileCount: discard,
})

describe('REQ-349: cartas entre a mão e as pilhas', () => {
  it('REQ-349: carta nova sai do deck', () => {
    expect(handMoves(hand(['a'], 10, 0), hand(['a', 'b'], 9, 0))).toEqual([
      { copyId: 'b', kind: 'draw' },
    ])
  })

  it('REQ-349: carta que saiu vai para o descarte, no tanto que ele cresceu', () => {
    expect(handMoves(hand(['a', 'b'], 5, 1), hand(['b'], 5, 2))).toEqual([
      { copyId: 'a', kind: 'discard' },
    ])
  })

  it('REQ-354: a carta paga no evento não voa, e a descartada junto, sim', () => {
    expect(
      handMoves(hand(['a', 'b'], 5, 1), hand([], 5, 3), new Set(['a'])),
    ).toEqual([{ copyId: 'b', kind: 'discard' }])
  })

  it('REQ-349: mão no deck volta ao deck antes das novas', () => {
    expect(handMoves(hand(['a', 'b'], 5, 0), hand(['c'], 6, 0))).toEqual([
      { copyId: 'a', kind: 'return' },
      { copyId: 'b', kind: 'return' },
      { copyId: 'c', kind: 'draw' },
    ])
  })

  it('REQ-349: sem destino nas pilhas, nada voa; mão igual, nada muda', () => {
    expect(handMoves(hand(['a'], 5, 0), hand([], 5, 0))).toEqual([])
    expect(handMoves(hand(['a'], 5, 0), hand(['a'], 5, 0))).toEqual([])
  })
})
