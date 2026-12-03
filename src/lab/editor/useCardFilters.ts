import { useEffect, useState } from 'react'
import type { EditorCardFilters } from '../../api/editor'

/** Espera da busca depois da última tecla (D-42). */
const searchDelayMs = 300

/** Filtros da mesa (REQ-169): o que vai ao backend e o texto da busca. */
export interface CardFiltersState {
  filters: EditorCardFilters
  search: string
}

export const emptyCardFilters: CardFiltersState = { filters: {}, search: '' }

/** Quantos filtros estão ativos (REQ-169). */
export function activeFilterCount({ filters }: CardFiltersState): number {
  return Object.values(filters).filter((v) => v !== undefined && v !== '')
    .length
}

/**
 * Estado dos filtros da coleção (REQ-169): a busca vai ao backend ao parar
 * de digitar ou com Enter (REQ-20, D-42).
 */
export function useCardFilters(): {
  state: CardFiltersState
  set: (patch: Partial<EditorCardFilters>) => void
  setSearch: (text: string) => void
  submitSearch: () => void
  clear: () => void
} {
  const [state, setState] = useState<CardFiltersState>(emptyCardFilters)

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setState((prev) =>
          (prev.filters.q ?? '') === prev.search
            ? prev
            : {
                ...prev,
                filters: { ...prev.filters, q: prev.search || undefined },
              },
        ),
      searchDelayMs,
    )
    return () => clearTimeout(timer)
  }, [state.search])

  return {
    state,
    set: (patch) =>
      setState((prev) => ({ ...prev, filters: { ...prev.filters, ...patch } })),
    setSearch: (search) => setState((prev) => ({ ...prev, search })),
    submitSearch: () =>
      setState((prev) => ({
        ...prev,
        filters: { ...prev.filters, q: prev.search || undefined },
      })),
    clear: () => setState(emptyCardFilters),
  }
}
