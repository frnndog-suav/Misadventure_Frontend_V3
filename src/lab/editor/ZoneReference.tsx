import { useId, useRef, useState } from 'react'
import type { Card } from '../../api/catalog'
import type { EditorCard } from '../../api/editor'
import type { Errors } from './formHelpers'

export type ZoneReferenceKind = 'quest' | 'stock' | 'mount' | 'material'

export interface ZoneReferences {
  cards: EditorCard[]
  eligible: (entry: EditorCard, kind: ZoneReferenceKind) => boolean
  loading: boolean
  failed: boolean
  registrationLabel: (kind: ZoneReferenceKind) => string
  register: (kind: ZoneReferenceKind, trigger: HTMLInputElement | null) => void
}

function name(card: Card): string {
  return 'name' in card ? card.name : card.title
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function ZoneReferenceSummary({
  value,
  cards,
  placeholder,
  detail,
}: {
  value: string
  cards?: EditorCard[]
  placeholder: string
  detail?: string
}) {
  const card = cards?.find((entry) => entry.card.id === value)?.card
  return (
    <div className="lab-reference-summary">
      {card?.imageUrl && <img src={card.imageUrl} loading="lazy" alt="" />}
      <span>
        {card ? name(card) : value || placeholder}
        {detail && ' ' + detail}
      </span>
    </div>
  )
}

export function ZoneReference({
  kind,
  label,
  path,
  value,
  excluded,
  onChange,
  references,
  errors,
  disabled = false,
}: {
  kind: ZoneReferenceKind
  label: string
  path: string
  value: string
  excluded: readonly string[]
  onChange: (id: string) => void
  references: ZoneReferences
  errors: Errors
  disabled?: boolean
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState<string | null>(null)
  const selected = references.cards.find(({ card }) => card.id === value)
  const needle = normalize(search?.trim() ?? '')
  const matches =
    open && !disabled
      ? references.cards.filter(
          (entry) =>
            references.eligible(entry, kind) &&
            !excluded.includes(entry.card.id) &&
            [entry.card.id, name(entry.card)].some((text) =>
              normalize(text).includes(needle),
            ),
        )
      : []

  function close() {
    setOpen(false)
    setSearch(null)
  }

  return (
    <div
      className="lab-zone-reference"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          event.stopPropagation()
          close()
        }
        if (event.key === 'Enter' && event.target === input.current) {
          event.preventDefault()
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        type="text"
        autoComplete="off"
        disabled={disabled}
        value={search ?? (selected ? name(selected.card) : value)}
        placeholder="Buscar por nome ou ID"
        aria-describedby={errors.describedBy(path)}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setOpen(true)
          setSearch(event.target.value)
        }}
      />
      {errors.errorText(path)}
      {open && !disabled && (
        <div
          className="lab-zone-reference-options"
          role="group"
          aria-label={`Opções de ${label}`}
        >
          {references.loading && <small>Carregando cartas…</small>}
          {references.failed && (
            <small>Foi impossível consultar todas as cartas.</small>
          )}
          {!references.loading && matches.length === 0 && (
            <small>Nenhuma carta compatível encontrada.</small>
          )}
          {matches.length > 0 && (
            <ul>
              {matches.map(({ card, status }) => (
                <li key={card.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(card.id)
                      close()
                    }}
                  >
                    {card.imageUrl && (
                      <img
                        className="lab-reference-option-art"
                        src={card.imageUrl}
                        loading="lazy"
                        alt=""
                      />
                    )}
                    {name(card)} · {card.id}
                    {status === 'draft' && ' · Rascunho'}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => references.register(kind, input.current)}
          >
            {references.registrationLabel(kind)}
          </button>
        </div>
      )}
    </div>
  )
}
