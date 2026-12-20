import { useEffect, useRef, useState } from 'react'
import {
  useAbilities,
  useAbility,
  type AbilityQuery,
  type LibraryAbility,
} from '../../api/abilities'
import { elementLabels } from '../../ui/labels'
import { Popover } from '../../ui/overlays/Popover'
import { abilityFormLabels } from './abilityOptionHelp'
import { statusLabels } from './filterOptions'
import { AbilityDetails } from './AbilityDetails'
import type { Errors } from './formHelpers'
import './abilityReferences.css'

function Actions({
  id,
  holder,
  choice = false,
}: {
  id: string
  holder: LibraryAbility['holder']
  choice?: boolean
}) {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" ref={anchor} onClick={() => setOpen(true)}>
        {choice ? 'Ver habilidade' : 'Ver'}
      </button>
      <a
        href={'/lab/editor/habilidades/' + encodeURIComponent(id)}
        target="_blank"
        rel="noopener noreferrer"
      >
        {choice ? 'Editar habilidade' : 'Editar'}
      </a>
      <Popover
        title="Ver habilidade"
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
      >
        <AbilityDetails
          id={id}
          holder={
            { player: 'Jogador', enemy: 'Inimigo', both: 'Ambos' }[holder]
          }
        />
      </Popover>
    </>
  )
}

function Selected({ id }: { id: string }) {
  const { data, error } = useAbility(id)
  return (
    <>
      <td>{data?.ability.name ?? id}</td>
      <td>
        {data ? statusLabels[data.status] : (error?.message ?? 'Carregando…')}
      </td>
      <td>{data && <Actions id={id} holder={data.ability.holder} />}</td>
    </>
  )
}

function Choices({
  fit,
  ids,
  choose,
}: {
  fit: AbilityQuery
  ids: string[]
  choose: (id: string) => void
}) {
  const [q, search] = useState('')
  const [page, go] = useState(1)
  const { data, error } = useAbilities({ ...fit, q: q || undefined, page })
  const items = data?.items.filter((a) => !ids.includes(a.id))
  return (
    <div className="ability-choices">
      <input
        type="search"
        aria-label="Buscar habilidade"
        placeholder="Buscar por nome ou id"
        value={q}
        onChange={(e) => {
          search(e.target.value)
          go(1)
        }}
      />
      {error ? (
        <p role="alert">{error.message}</p>
      ) : !data ? (
        'Carregando…'
      ) : !items?.length ? (
        'Nenhuma habilidade disponível nesta página.'
      ) : (
        items.map((a) => (
          <div key={a.id}>
            <button type="button" onClick={() => choose(a.id)}>
              {a.name}
            </button>
            <span>
              {abilityFormLabels[a.form]} ·{' '}
              {a.element ? elementLabels[a.element] : 'Sem elemento'} ·{' '}
              {statusLabels[a.status]}
            </span>
            <Actions id={a.id} holder={a.holder} choice />
          </div>
        ))
      )}
      {data && data.total > data.pageSize && (
        <div>
          <button
            type="button"
            disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            Anterior
          </button>
          {page}
          <button
            type="button"
            disabled={page * data.pageSize >= data.total}
            onClick={() => go(page + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  )
}

export function AbilityReferences({
  ids,
  change,
  errors,
  fit,
  path = 'abilityIds',
  label = 'Habilidades',
  single = false,
}: {
  ids: string[]
  change: (ids: string[]) => void
  errors: Errors
  fit: AbilityQuery
  path?: string
  label?: string
  single?: boolean
}) {
  const [open, setOpen] = useState(false)
  const drag = useRef<number | null>(null)
  const root = useRef<HTMLFieldSetElement>(null)
  useEffect(() => {
    if (!open) return
    function outside(e: PointerEvent) {
      if (
        e.target instanceof Element &&
        !root.current?.contains(e.target) &&
        !e.target.closest('[role="dialog"]')
      )
        setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <fieldset
      ref={root}
      className="ability-references"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && e.currentTarget.contains(e.target as Node))
          setOpen(false)
      }}
    >
      <legend>{label}</legend>
      {errors.errorText(path)}
      {ids.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Situação</th>
              <th colSpan={2}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {ids.map((id, i) => {
              const field = path + '.' + i
              return (
                <tr
                  key={id}
                  draggable={!single}
                  aria-describedby={errors.describedBy(field)}
                  onDragStart={() => {
                    drag.current = i
                  }}
                  onDragEnd={() => {
                    drag.current = null
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const from = drag.current
                    if (from === null || from === i) return
                    const next = [...ids]
                    next.splice(i, 0, ...next.splice(from, 1))
                    change(next)
                  }}
                >
                  <Selected id={id} />
                  <td>
                    <button
                      type="button"
                      onClick={() => change(ids.filter((x) => x !== id))}
                    >
                      Remover
                    </button>
                    {errors.errorText(field)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {single ? 'Habilidade' : 'Adicionar'}
      </button>
      {open && (
        <Choices
          key={JSON.stringify(fit)}
          fit={fit}
          ids={ids}
          choose={(id) => {
            change(single ? [id] : [...ids, id])
            setOpen(false)
          }}
        />
      )}
    </fieldset>
  )
}
