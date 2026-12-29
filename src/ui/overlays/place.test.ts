import { describe, expect, it } from 'vitest'
import { placeBelowOrAbove, placeNearPoint, placeTowardCenter } from './place'

const view = { width: 1280, height: 720 }
const anchor = (top: number, bottom: number) =>
  ({ top, bottom, left: 100, right: 200 }) as DOMRect

describe('REQ-137: posição do popover', () => {
  it('REQ-244: prefere a lateral com mais espaço', () => {
    expect(
      placeBelowOrAbove(
        anchor(100, 150),
        { width: 300, height: 200 },
        view,
        true,
      ),
    ).toEqual({ top: 100, left: 208, maxHeight: 704 })
  })

  it('REQ-244: centraliza se a âncora não deixa espaço legível', () => {
    const bounds = { top: 50, bottom: 670, left: 100, right: 1180 } as DOMRect
    expect(
      placeBelowOrAbove(bounds, { width: 400, height: 400 }, view, true),
    ).toEqual({ top: 160, left: 440, maxHeight: 704 })
  })
  it('REQ-137: cabe abaixo → fica abaixo da âncora', () => {
    expect(
      placeBelowOrAbove(anchor(100, 150), { width: 300, height: 200 }, view),
    ).toEqual({ top: 158, left: 100 })
  })

  it('REQ-137: sem espaço abaixo e com espaço acima → fica acima', () => {
    expect(
      placeBelowOrAbove(anchor(600, 650), { width: 300, height: 200 }, view),
    ).toEqual({ top: 392, left: 100 })
  })

  it('REQ-137: maior que os dois lados → lado com mais espaço, altura limitada, sem cobrir a âncora', () => {
    expect(
      placeBelowOrAbove(anchor(100, 150), { width: 300, height: 900 }, view),
    ).toEqual({ top: 158, left: 100, maxHeight: 554 })
    expect(
      placeBelowOrAbove(anchor(500, 550), { width: 300, height: 900 }, view),
    ).toEqual({ top: 8, left: 100, maxHeight: 484 })
  })
})

describe('REQ-358: quadro junto do ponteiro', () => {
  const size = { width: 200, height: 100 }

  it('REQ-358: abre abaixo e à direita, sem cobrir o ponteiro', () => {
    expect(placeNearPoint({ x: 100, y: 100 }, size, view)).toEqual({
      top: 118,
      left: 118,
    })
  })

  it('REQ-358: perto da borda, passa para o outro lado e fica na janela', () => {
    expect(placeNearPoint({ x: 1200, y: 700 }, size, view)).toEqual({
      top: 582,
      left: 982,
    })
  })

  it('REQ-321: usa outro canto para não cobrir o contador', () => {
    const counter = { top: 140, bottom: 240, left: 100, right: 330 } as DOMRect
    expect(placeNearPoint({ x: 300, y: 150 }, size, view, [counter])).toEqual({
      top: 32,
      left: 318,
    })
  })
})

describe('REQ-351: popover da zona para o centro da janela', () => {
  const size = { width: 300, height: 200 }
  const zone = (left: number, top: number) =>
    ({
      left,
      top,
      right: left + 100,
      bottom: top + 100,
      width: 100,
      height: 100,
    }) as DOMRect

  it.each([
    ['à esquerda', zone(100, 310), { left: 208, top: 260 }],
    ['à direita', zone(1080, 310), { left: 772, top: 260 }],
    ['no alto', zone(590, 20), { left: 490, top: 128 }],
    ['embaixo', zone(590, 600), { left: 490, top: 392 }],
  ])('REQ-351: zona %s → abre para o centro', (_, anchor, expected) => {
    expect(placeTowardCenter(anchor, size, view)).toMatchObject(expected)
  })
})
