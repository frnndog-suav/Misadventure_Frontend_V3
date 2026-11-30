import { beforeEach, describe, expect, it } from 'vitest'
import { readInventorySide, writeInventorySide } from './preferences'

describe('preferências locais', () => {
  beforeEach(() => localStorage.clear())

  it('REQ-130: o lado do inventário é "right" por padrão', () => {
    expect(readInventorySide()).toBe('right')
  })

  it('REQ-130: a escolha persiste no navegador', () => {
    writeInventorySide('left')
    expect(readInventorySide()).toBe('left')
  })

  it('REQ-130: valor inválido no storage volta ao padrão', () => {
    localStorage.setItem('misadventures:inventory-side', 'top')
    expect(readInventorySide()).toBe('right')
  })
})
