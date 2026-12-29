import { expect, it } from 'vitest'
import { moveCopy, orderHand } from './handDrag'

it('REQ-325: a ordem do jogador fica, quem saiu some e quem chegou vai para o fim', () => {
  expect(orderHand([], ['a', 'b', 'c'])).toEqual(['a', 'b', 'c'])
  expect(orderHand(['c', 'a', 'b'], ['a', 'b', 'c'])).toEqual(['c', 'a', 'b'])
  expect(orderHand(['c', 'a', 'b'], ['b', 'c', 'd', 'e'])).toEqual([
    'c',
    'b',
    'd',
    'e',
  ])
})

it.each([
  [0, ['b', 'a', 'c']],
  [1, ['a', 'b', 'c']],
  [2, ['a', 'c', 'b']],
])(
  'REQ-325: mover para o lugar %i preserva a ordem das demais',
  (to, order) => {
    expect(moveCopy(['a', 'b', 'c'], 'b', to)).toEqual(order)
  },
)
