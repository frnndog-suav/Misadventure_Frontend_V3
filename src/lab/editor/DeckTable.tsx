import { useState, useEffect, type ReactNode } from 'react'
import { useCatalogCard } from '../../api/catalog'
import { cardTitle } from '../../ui/cards/cardDetail'
import type { Errors } from './formHelpers'
import './DeckTable.css'

export function DeckCardName({ id }: { id: string }) {
  const [lookup, setLookup] = useState(id)
  useEffect(() => {
    const timer = setTimeout(() => setLookup(id), 350)
    return () => clearTimeout(timer)
  }, [id])
  return id.trim() && lookup === id ? <CatalogName id={id.trim()} /> : '—'
}

function CatalogName({ id }: { id: string }) {
  const { data } = useCatalogCard(id)
  return data ? cardTitle(data) : '—'
}

export function DeckTable<T>({
  label,
  path,
  items,
  onChange,
  newItem,
  headers,
  cells,
  onEdit,
  errors,
}: {
  label: string
  path: string
  items: T[]
  onChange: (items: T[]) => void
  newItem: () => T
  headers: string[]
  cells: (item: T, index: number, update: (value: T) => void) => ReactNode
  onEdit?: (index: number) => void
  errors: Errors
}) {
  const [size, setSize] = useState(5)
  const [page, setPage] = useState(0)
  const last = Math.max(0, Math.ceil(items.length / size) - 1)
  const current = Math.min(page, last)
  const start = current * size
  function move(from: number, to: number) {
    const next = [...items]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
    setPage(Math.floor(to / size))
  }
  function add() {
    onChange([...items, newItem()])
    setPage(Math.floor(items.length / size))
    onEdit?.(items.length)
  }
  return (
    <fieldset aria-describedby={errors.describedBy(path)}>
      <legend>{label}</legend>
      {errors.errorText(path)}
      <div className="ability-scroll deck-table">
        <table aria-label={label}>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            {!items.length && (
              <tr>
                <td colSpan={headers.length + 1}>Nenhum registro.</td>
              </tr>
            )}
            {items.slice(start, start + size).map((item, offset) => {
              const index = start + offset
              return (
                <tr key={index}>
                  {cells(item, index, (value) =>
                    onChange(
                      items.map((old, i) => (i === index ? value : old)),
                    ),
                  )}
                  <td>
                    <div className="deck-controls">
                      {onEdit && (
                        <button type="button" onClick={() => onEdit(index)}>
                          Editar
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Subir"
                        title="Subir"
                        disabled={!index}
                        onClick={() => move(index, index - 1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label="Descer"
                        title="Descer"
                        disabled={index === items.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange(items.filter((_, i) => i !== index))
                        }
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <footer className="deck-controls">
        <button type="button" onClick={add}>
          Adicionar
        </button>
        <label>
          Por página{' '}
          <select
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value))
              setPage(0)
            }}
          >
            {[5, 10, 20].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!current}
          onClick={() => setPage(current - 1)}
        >
          Anterior
        </button>
        <span aria-live="polite">
          {current + 1} / {last + 1}
        </span>
        <button
          type="button"
          disabled={current === last}
          onClick={() => setPage(current + 1)}
        >
          Próxima
        </button>
      </footer>
    </fieldset>
  )
}
