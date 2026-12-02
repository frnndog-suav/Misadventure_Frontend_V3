import { afterEach, describe, expect, it } from 'vitest'
import {
  cardSize,
  defaultTableState,
  placeCards,
  readTableState,
  saveTableState,
  tableStorageKey,
  zoomAround,
  zoomStep,
} from './tableLayout'

afterEach(() => localStorage.clear())

describe('tableLayout', () => {
  it('REQ-166: cartas sem posição entram na primeira vaga livre da grade, na ordem recebida', () => {
    const cellX = cardSize.width + cardSize.gap
    const cellY = cardSize.height + cardSize.gap
    const placed = placeCards(['a', 'b', 'c'], { b: { x: 500, y: 9 } }, 2)
    expect(placed).toEqual({
      a: { x: 0, y: 0 },
      b: { x: 500, y: 9 },
      c: { x: cellX, y: 0 },
    })
    // Vaga ocupada por uma posição guardada é pulada.
    const skipped = placeCards(['a', 'b'], { a: { x: cellX, y: 0 } }, 2)
    expect(skipped.b).toEqual({ x: 0, y: 0 })
    const wrapped = placeCards(['a', 'b', 'c'], {}, 2)
    expect(wrapped.c).toEqual({ x: 0, y: cellY })
  })

  it('REQ-166: zoom em passos de 10% entre 25% e 200%', () => {
    expect(zoomStep(100, 1)).toBe(110)
    expect(zoomStep(100, -1)).toBe(90)
    expect(zoomStep(25, 1)).toBe(30)
    expect(zoomStep(30, -1)).toBe(25)
    expect(zoomStep(25, -1)).toBe(25)
    expect(zoomStep(200, 1)).toBe(200)
  })

  it('REQ-166: o zoom mantém fixo o ponto sob o ponteiro', () => {
    const pan = { x: 10, y: 20 }
    const next = zoomAround(pan, 100, 200, { x: 110, y: 120 })
    // O ponto do mundo sob o ponteiro (100, 100) continua em (110, 120).
    expect(next).toEqual({ x: -90, y: -80 })
  })

  it('REQ-166, D-81: guarda e lê por coleção; inválido = padrão', () => {
    expect(readTableState('c1')).toEqual(defaultTableState)
    const state = {
      positions: { 'c1.a': { x: 1, y: 2 } },
      pan: { x: 3, y: 4 },
      zoom: 150,
    }
    saveTableState('c1', state)
    expect(readTableState('c1')).toEqual(state)
    expect(readTableState('c2')).toEqual(defaultTableState)

    localStorage.setItem(tableStorageKey('c1'), '{quebrado')
    expect(readTableState('c1')).toEqual(defaultTableState)
    localStorage.setItem(
      tableStorageKey('c1'),
      JSON.stringify({
        positions: { ok: { x: 1, y: 1 }, ruim: { x: 'a' } },
        pan: null,
        zoom: 999,
      }),
    )
    expect(readTableState('c1')).toEqual({
      positions: { ok: { x: 1, y: 1 } },
      pan: { x: 0, y: 0 },
      zoom: 200,
    })
    expect(tableStorageKey('c1')).toBe('misadventures.editor.table.c1')
  })
})
