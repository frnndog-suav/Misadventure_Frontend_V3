import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useAbilities,
  useAbilityMutation,
  editorAbilitySchema,
  type AbilityQuery,
  type AbilityPage,
} from '../../api/abilities'
import { useClasses } from '../../api/catalog'
import { ApiError } from '../../api/http'
import { categoryCatalog } from '../../ui/categories'
import {
  abilityTimingLabels,
  elementLabels,
  playerClassLabels,
  rarityLabels,
} from '../../ui/labels'
import { Popover } from '../../ui/overlays/Popover'
import { slots, statusLabels } from './filterOptions'
import { FilterPanel } from './CardFilters'
import { abilityFormLabels } from './abilityOptionHelp'
import { AbilityDetails } from './AbilityDetails'

const holders = { player: 'Jogador', enemy: 'Inimigo', both: 'Ambos' }
const path = '/lab/editor/habilidades/'
type Row = AbilityPage['items'][number]

function Filters({
  query,
  change,
}: {
  query: AbilityQuery
  change: (value: AbilityQuery) => void
}) {
  const classes = useClasses()
  const specs = Object.fromEntries(
    (classes.data ?? []).flatMap((c) =>
      c.specializations.map((s) => [
        c.playerClass + ':' + s.id,
        c.name + ' · ' + s.name,
      ]),
    ),
  )
  function select(
    key: keyof AbilityQuery,
    label: string,
    options: Record<string, string>,
  ) {
    return (
      <label>
        {label}
        <select
          value={String(query[key] ?? '')}
          onChange={(e) => {
            const v = e.target.value
            change({
              ...query,
              [key]: v === '' ? undefined : key === 'inUse' ? v === 'true' : v,
            })
          }}
        >
          <option value="">Todas</option>
          {Object.entries(options).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  function input(key: 'q' | 'tag', label: string) {
    return (
      <label>
        {label}
        <input
          type="search"
          value={query[key] ?? ''}
          onChange={(e) =>
            change({ ...query, [key]: e.target.value || undefined })
          }
        />
      </label>
    )
  }
  return (
    <FilterPanel
      title="Filtros de habilidades"
      count={Object.values(query).filter((v) => v !== undefined).length}
    >
      {input('q', 'Buscar por nome ou id')}
      {select('status', 'Situação', statusLabels)}
      {select('form', 'Forma', abilityFormLabels)}
      {select('element', 'Elemento', {
        none: 'Sem elemento',
        ...elementLabels,
      })}
      {select('timing', 'Momento de uso', abilityTimingLabels)}
      {select('holder', 'Quem pode ter', holders)}
      {select('classId', 'Classe', playerClassLabels)}
      {select('specialization', 'Especialização', specs)}
      {classes.error && <span role="alert">{classes.error.message}</span>}
      {select(
        'slot',
        'Categoria',
        Object.fromEntries(slots.map((id) => [id, categoryCatalog[id].label])),
      )}
      {input('tag', 'Etiqueta')}
      {select('rarity', 'Raridade', rarityLabels)}
      {select('inUse', 'Em uso', { true: 'Em uso', false: 'Sem uso' })}
      <button onClick={() => change({})}>Limpar filtros</button>
    </FilterPanel>
  )
}

function Actions({
  row,
  run,
  disabled,
}: {
  row: Row
  run: (action: 'delete' | 'duplicate') => void
  disabled: boolean
}) {
  const [open, setOpen] = useState<'view' | 'delete' | null>(null)
  const view = useRef<HTMLButtonElement>(null)
  const remove = useRef<HTMLButtonElement>(null)
  return (
    <div className="ability-actions">
      <button ref={view} onClick={() => setOpen('view')}>
        Ver
      </button>
      <Link to={path + encodeURIComponent(row.id)}>Editar</Link>
      <button disabled={disabled} onClick={() => run('duplicate')}>
        Duplicar
      </button>
      <button
        disabled={disabled}
        ref={remove}
        onClick={() => setOpen('delete')}
      >
        Remover
      </button>
      <Popover
        title={row.name}
        open={open === 'view'}
        anchor={view}
        onClose={() => setOpen(null)}
      >
        <AbilityDetails id={row.id} holder={holders[row.holder]} />
      </Popover>
      <Popover
        title={'Remover ' + row.name + '?'}
        open={open === 'delete'}
        anchor={remove}
        onClose={() => setOpen(null)}
      >
        <p>Esta ação não pode ser desfeita.</p>
        <button onClick={() => setOpen(null)}>Cancelar</button>
        <button
          onClick={() => {
            setOpen(null)
            run('delete')
          }}
        >
          Remover
        </button>
      </Popover>
    </div>
  )
}

export function AbilitiesSection() {
  const [filters, setFilters] = useState<AbilityQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setSize] = useState<AbilityPage['pageSize']>(25)
  const { data, error, isPlaceholderData } = useAbilities(
    { ...filters, page, pageSize },
    true,
  )
  const mutation = useAbilityMutation()
  const failure = mutation.error
  const refs =
    failure instanceof ApiError && failure.code === 'CONTENT_IN_USE'
      ? editorAbilitySchema.pick({ usedBy: true }).safeParse(failure.details)
          .data?.usedBy
      : undefined
  const total = data?.total ?? 0
  // A faixa é a da página mostrada; a pedida pode ainda estar a caminho.
  const start = data ? (data.page - 1) * data.pageSize : 0
  if (data && !isPlaceholderData && page > 1 && start >= total)
    setPage(Math.max(1, Math.ceil(total / pageSize)))
  return (
    <section className="ability-library" aria-label="Habilidades">
      <div className="ability-actions">
        <Filters
          query={filters}
          change={(value) => {
            setFilters(value)
            setPage(1)
          }}
        />
        <Link to={path + 'nova'}>Nova habilidade</Link>
      </div>
      {failure && (
        <div role="alert">
          {failure.message}
          {refs && (
            <ul>
              {refs.map((r) => (
                <li key={[r.collectionId, r.cardId, r.enchantmentId].join(':')}>
                  {r.name} ({r.cardId})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {mutation.data && (
        <p role="status">Rascunho criado · {mutation.data.ability.name}</p>
      )}
      {error ? (
        <p role="alert">{error.message}</p>
      ) : !data ? (
        <p role="status">Carregando habilidades…</p>
      ) : (
        <>
          <div className="ability-scroll" aria-busy={isPlaceholderData}>
            <table aria-label="Habilidades">
              <thead>
                <tr>
                  {[
                    'Nome',
                    'Id',
                    'Forma',
                    'Elemento',
                    'Momento',
                    'Quem pode ter',
                    'Situação',
                    'Em uso',
                    'Ações',
                  ].map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">{row.name}</th>
                    <td>{row.id}</td>
                    <td>{abilityFormLabels[row.form]}</td>
                    <td>
                      {row.element
                        ? elementLabels[row.element]
                        : 'Sem elemento'}
                    </td>
                    <td>{abilityTimingLabels[row.timing]}</td>
                    <td>{holders[row.holder]}</td>
                    <td>{statusLabels[row.status]}</td>
                    <td>{row.usedByCount}</td>
                    <td>
                      <Actions
                        row={row}
                        disabled={mutation.isPending}
                        run={(action) =>
                          mutation.mutate({ action, id: row.id })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!total && <p>Nenhuma habilidade encontrada.</p>}
          <footer className="ability-actions">
            <span>
              {total ? start + 1 : 0}–{start + data.items.length} de {total}
            </span>
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Anterior
            </button>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage(page + 1)}
            >
              Próxima
            </button>
            <label>
              Por página{' '}
              <select
                value={pageSize}
                onChange={(e) => {
                  setSize(Number(e.target.value) as AbilityPage['pageSize'])
                  setPage(1)
                }}
              >
                {[25, 50, 100].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </footer>
        </>
      )}
    </section>
  )
}
