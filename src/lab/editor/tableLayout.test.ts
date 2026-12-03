import { afterEach, describe, expect, it } from 'vitest'
import {
  cardSize,
  defaultTableState,
  organizeTable,
  placeCards,
  readTableState,
  saveTableState,
  tableStorageKey,
  zoomAround,
  zoomStep,
} from './tableLayout'

afterEach(() => localStorage.clear())

describe('REQ-172: organizar a mesa', () => {
  const cards = [
    { id: 'a', type: 'equipment', rarity: 'rare' },
    { id: 'b', type: 'zone' },
    { id: 'c', type: 'equipment', rarity: 'common' },
    { id: 'd', type: 'equipment', rarity: 'rare' },
  ] as const

  it('usa o maior zoom de grade que cabe e mantém a ordem', () => {
    const { state, labels } = organizeTable(cards, 'grid', { x: 250, y: 330 })
    expect(state).toEqual({
      positions: {
        a: { x: 0, y: 0 },
        b: { x: 192, y: 0 },
        c: { x: 0, y: 280 },
        d: { x: 192, y: 280 },
      },
      zoom: 60,
      pan: { x: 0, y: 0 },
    })
    expect(labels).toEqual([])
    expect(organizeTable(cards, 'grid', { x: 30, y: 30 }).state).toMatchObject({
      zoom: 25,
      positions: { d: { x: 0, y: 840 } },
    })
    expect(organizeTable(cards, 'grid', { x: 2000, y: 1000 }).state.zoom).toBe(
      100,
    )
  })

  it('ordena os tipos e mantém a ordem recebida dentro do leque', () => {
    const { state, labels } = organizeTable(cards, 'type', { x: 400, y: 400 })
    expect(state).toEqual({
      positions: {
        b: { x: 0, y: 24 },
        a: { x: 224, y: 24 },
        c: { x: 240, y: 56 },
        d: { x: 256, y: 88 },
      },
      pan: { x: 0, y: 0 },
      zoom: 90,
    })
    expect(labels).toEqual([
      { text: 'Zona (1)', x: 0 },
      { text: 'Equipamento (3)', x: 224 },
    ])
  })

  it('ordena as raridades e coloca as cartas sem raridade por último', () => {
    const { state, labels } = organizeTable(cards, 'rarity', { x: 300, y: 200 })
    expect(state.zoom).toBe(40)
    expect(state.positions).toEqual({
      c: { x: 0, y: 24 },
      a: { x: 224, y: 24 },
      d: { x: 240, y: 56 },
      b: { x: 464, y: 24 },
    })
    expect(labels.map(({ text }) => text)).toEqual([
      'Comum (1)',
      'Rara (2)',
      'Sem raridade (1)',
    ])
  })
})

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
