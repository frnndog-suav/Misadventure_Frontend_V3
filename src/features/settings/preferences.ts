import { useSyncExternalStore } from 'react'

/** Preferências de apresentação do cliente (D-71): ficam no navegador, não vão ao backend. */
export type InventorySide = 'left' | 'right'

const inventorySideKey = 'misadventures:inventory-side'
const listeners = new Set<() => void>()

export function readInventorySide(): InventorySide {
  try {
    return localStorage.getItem(inventorySideKey) === 'left' ? 'left' : 'right'
  } catch {
    return 'right'
  }
}

export function writeInventorySide(side: InventorySide): void {
  try {
    localStorage.setItem(inventorySideKey, side)
  } catch {
    // O navegador pode bloquear o storage: a escolha vale só nesta sessão da página.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useInventorySide(): InventorySide {
  return useSyncExternalStore(subscribe, readInventorySide)
}
