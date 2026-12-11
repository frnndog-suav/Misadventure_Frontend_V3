import { describe, expect, it } from 'vitest'
import { placeBelowOrAbove } from './place'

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
