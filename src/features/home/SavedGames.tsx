import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../api/http'
import { homeReturnState } from './homeReturn'
import {
  useAbandonParty,
  useParties,
  type PartyQuery,
  type PartySort,
  type PartyPageSize,
  type PartyStatus,
  type PartySummary,
} from '../../api/parties'
import { formatPlayTime } from '../../ui/formatPlayTime'
import { formatSavedAt } from '../../ui/formatSavedAt'

/** Erro → texto da área de status (D-01): `message` do §1.4 ou genérico. */
function errorText(error: Error | null): string {
  return error instanceof ApiError
    ? error.message
    : 'Servidor indisponível. Tente novamente.'
}

const statusLabel: Record<PartyStatus, string> = {
  idle: 'Pausado',
  inSession: 'Em sessão',
  frozen: 'Congelado · aguardando a próxima dimensão',
}

/** Mensagem deixada por outra tela ao voltar a `/` (D-37). */
function messageFrom(state: unknown): string {
  return typeof state === 'object' &&
    state !== null &&
    'message' in state &&
    typeof state.message === 'string'
    ? state.message
    : ''
}

type SortOrder = 'asc' | 'desc'
type PageSize = PartyPageSize

/** Consulta de "Seus jogos" como vive na URL (REQ-283). */
interface SavesView {
  q: string
  character: string
  status: PartyStatus | ''
  /** Dias `AAAA-MM-DD`; vazio = sem limite. */
  from: string
  to: string
  sort: PartySort
  order: SortOrder
  page: number
  pageSize: PageSize
}

const defaultView: SavesView = {
  q: '',
  character: '',
  status: '',
  from: '',
  to: '',
  sort: 'savedAt',
  order: 'desc',
  page: 1,
  pageSize: 10,
}

const noFilters = {
  q: '',
  character: '',
  status: '',
  from: '',
  to: '',
} satisfies Partial<SavesView>

const statusOptions: { value: SavesView['status']; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: 'inSession', label: 'Em sessão' },
  { value: 'idle', label: 'Pausado' },
  { value: 'frozen', label: 'Congelado' },
]

/** `AAAA-MM-DD` de um dia que existe → meia-noite local; senão null. */
function localDay(day: string, offset = 0): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) return null
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(y, m - 1, d)
  if (date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return new Date(y, m - 1, d + offset)
}

const pageSizes: readonly PageSize[] = [10, 25, 50]

/** Colunas ordenáveis e o sentido da primeira ordenação (REQ-281). */
const sortColumns: { sort: PartySort; label: string; first: SortOrder }[] = [
  { sort: 'name', label: 'Grupo', first: 'asc' },
  { sort: 'status', label: 'Situação', first: 'asc' },
  { sort: 'savedAt', label: 'Salvo em', first: 'desc' },
  { sort: 'createdAt', label: 'Criado em', first: 'desc' },
]

/** Sentido que o backend usa quando o pedido não traz `order` (CONTRATO). */
function backendOrder(sort: PartySort): SortOrder {
  return sort === 'savedAt' || sort === 'createdAt' ? 'desc' : 'asc'
}

/** URL → vista; valor inválido vale o padrão daquele parâmetro (REQ-283). */
function readView(params: URLSearchParams, campaign: boolean): SavesView {
  const sort = (campaign ? campaignColumns : sortColumns).find(
    (c) => c.sort === params.get('sort'),
  )?.sort
  const order = params.get('order')
  const page = params.get('page') ?? ''
  const pageSize = pageSizes.find(
    (size) => String(size) === params.get('pageSize'),
  )
  const status = statusOptions.find(
    (o) => o.value !== '' && o.value === params.get('status'),
  )?.value
  const day = (name: string) => {
    const value = params.get(name) ?? ''
    return localDay(value) ? value : ''
  }
  return {
    q: (params.get('q') ?? '').trim(),
    character: (params.get('character') ?? '').trim(),
    status: status ?? '',
    from: day('from'),
    to: day('to'),
    sort: sort ?? defaultView.sort,
    order: order === 'asc' || order === 'desc' ? order : defaultView.order,
    page: /^[1-9]\d*$/.test(page) ? Number(page) : defaultView.page,
    pageSize: pageSize ?? defaultView.pageSize,
  }
}

/** Vista → URL, sem os valores padrão (REQ-283). */
function writeView(view: SavesView): URLSearchParams {
  const params = new URLSearchParams()
  if (view.q) params.set('q', view.q)
  if (view.character) params.set('character', view.character)
  if (view.status) params.set('status', view.status)
  if (view.from) params.set('from', view.from)
  if (view.to) params.set('to', view.to)
  if (view.sort !== defaultView.sort) params.set('sort', view.sort)
  if (view.order !== defaultView.order) params.set('order', view.order)
  if (view.page !== defaultView.page) params.set('page', String(view.page))
  if (
    pageSizes.includes(view.pageSize) &&
    view.pageSize !== defaultView.pageSize
  )
    params.set('pageSize', String(view.pageSize))
  return params
}

/** Vista → consulta do cliente; o que o backend já assume por padrão não vai. */
function toQuery(view: SavesView): PartyQuery {
  const query: PartyQuery = {}
  if (view.q) query.q = view.q
  if (view.character) query.character = view.character
  if (view.status) query.status = view.status
  // Só conversão de data (REQ-282): `savedTo` é exclusivo, vai o dia seguinte.
  const from = localDay(view.from)
  const to = localDay(view.to, 1)
  if (from) query.savedFrom = from.toISOString()
  if (to) query.savedTo = to.toISOString()
  if (view.sort !== 'savedAt') query.sort = view.sort
  if (view.order !== backendOrder(view.sort)) query.order = view.order
  if (view.page !== 1) query.page = view.page
  if (view.pageSize !== 10) query.pageSize = view.pageSize
  return query
}

interface AbandonDialogProps {
  party: PartySummary
  onCancel: () => void
  onConfirm: () => void
}

/** Confirmação do abandono (REQ-17): modal, foco inicial em "Cancelar". */
function AbandonDialog({ party, onCancel, onConfirm }: AbandonDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => cancelRef.current?.focus(), [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="abandon-title"
      aria-describedby="abandon-text"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <h3 id="abandon-title">Abandonar “{party.name}”?</h3>
      <p id="abandon-text">
        O save será apagado para sempre. Não dá para desfazer.
      </p>
      <button type="button" onClick={onConfirm}>
        Abandonar
      </button>
      <button type="button" ref={cancelRef} onClick={onCancel}>
        Cancelar
      </button>
    </div>
  )
}

/** Célula sem valor: o save não tem dimensão em andamento (REQ-317). */
function NoDimension() {
  return (
    <span role="img" aria-label="Sem dimensão em andamento">
      —
    </span>
  )
}

/** Colunas próprias da tela da campanha, entre "Grupo" e "Situação". */
function CampaignCells({ party }: { party: PartySummary }) {
  const current = party.currentDimension
  return (
    <>
      <td>
        {current ? (
          <>
            <div>{current.collectionName}</div>
            <div>{current.name}</div>
          </>
        ) : (
          <NoDimension />
        )}
      </td>
      <td>{party.characterNames.join(', ')}</td>
      <td>{current ? current.round : <NoDimension />}</td>
      <td>
        {current ? formatPlayTime(current.playTimeSeconds) : <NoDimension />}
      </td>
      <td>{party.completedDimensionCount}</td>
    </>
  )
}

interface SaveRowProps {
  campaign: boolean
  party: PartySummary
  onContinue: () => void
  onAbandon: () => void
  abandonRef: (el: HTMLButtonElement | null) => void
}

/** Linha da tabela (REQ-281 e REQ-317); entra com um fade, sem esperar (REQ-227). */
function SaveRow({
  campaign,
  party,
  onContinue,
  onAbandon,
  abandonRef,
}: SaveRowProps) {
  const reduced = useReducedMotion()
  const style = useSpring({
    from: { opacity: 0 },
    to: { opacity: 1 },
    immediate: reduced === true,
  })
  return (
    <animated.tr style={style}>
      <th scope="row">{party.name}</th>
      {campaign ? (
        <CampaignCells party={party} />
      ) : (
        <td>{party.characterNames.join(', ')}</td>
      )}
      <td>{statusLabel[party.status]}</td>
      <td>{formatSavedAt(party.savedAt)}</td>
      <td>{formatSavedAt(party.createdAt)}</td>
      <td>
        <div className="campaign-controls">
          {party.status !== 'frozen' && (
            <button
              className="campaign-primary"
              type="button"
              onClick={onContinue}
            >
              Continuar
            </button>
          )}
          <button type="button" ref={abandonRef} onClick={onAbandon}>
            Abandonar
          </button>
        </div>
      </td>
    </animated.tr>
  )
}

type Column = { label: string; sort?: PartySort; first: SortOrder }

/** As colunas sem `sort` não ordenam. */
function columns(...labels: string[]): Column[] {
  return labels.map((label) => ({ label, first: 'asc' }))
}

function tableColumns(own: Column[]): Column[] {
  return [
    ...sortColumns.slice(0, 1),
    ...own,
    ...sortColumns.slice(1),
    ...columns('Ações'),
  ]
}

const homeColumns = tableColumns(columns('Personagens'))
const campaignColumns = tableColumns([
  { sort: 'dimension', label: 'Coleção e dimensão', first: 'asc' },
  { sort: 'members', label: 'Membros', first: 'asc' },
  { sort: 'round', label: 'Rodada', first: 'asc' },
  { sort: 'playTimeSeconds', label: 'Tempo na dimensão', first: 'asc' },
  {
    sort: 'completedDimensionCount',
    label: 'Dimensões concluídas',
    first: 'asc',
  },
])

// Reserva espaço para cabeçalho, filtros e navegação. Reduz a página
// se a quebra de texto nas linhas reais exigir mais espaço.
function campaignCapacity(): PageSize {
  const sizes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const
  return sizes[
    Math.max(0, Math.min(9, Math.floor((window.innerHeight - 500) / 88) - 1))
  ]!
}

interface SavesFooterProps {
  page: { page: number; pageSize: number; total: number; items: unknown[] }
  pageSize: PageSize
  campaign: boolean
  onPage: (page: number) => void
  onPageSize: (size: PageSize) => void
}

/** Rodapé: faixa mostrada, página anterior e próxima, "Por página" (REQ-281). */
function SavesFooter({
  campaign,
  page,
  pageSize,
  onPage,
  onPageSize,
}: SavesFooterProps) {
  const first = (page.page - 1) * page.pageSize + 1
  const last = first + page.items.length - 1
  return (
    <div className="campaign-controls">
      <span>{`${first}–${last} de ${page.total}`}</span>
      <button
        type="button"
        disabled={page.page <= 1}
        onClick={() => onPage(page.page - 1)}
      >
        Anterior
      </button>
      <button
        type="button"
        disabled={last >= page.total}
        onClick={() => onPage(page.page + 1)}
      >
        Próxima
      </button>
      {!campaign && (
        <label>
          Por página
          <select
            value={String(pageSize)}
            onChange={(event) => {
              const size = pageSizes.find(
                (s) => String(s) === event.target.value,
              )
              if (size) onPageSize(size)
            }}
          >
            {pageSizes.map((size) => (
              <option key={size} value={String(size)}>
                {size}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

interface TextFilterProps {
  label: string
  value: string
  onApply: (value: string) => void
}

/** Busca aplicada 300 ms depois da última tecla, sem os espaços das pontas. */
function TextFilter({ label, value, onApply }: TextFilterProps) {
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)
  // A URL mudou por fora (Voltar, "Limpar filtros"): o campo acompanha.
  if (value !== synced) {
    setSynced(value)
    if (draft.trim() !== value) setDraft(value)
  }
  useEffect(() => {
    if (draft.trim() === value) return
    const timer = window.setTimeout(() => onApply(draft.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [draft, value, onApply])
  return (
    <label>
      {label}
      <input
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
    </label>
  )
}

/**
 * Tabela dos saves: "Seus jogos" do menu inicial (REQ-14, REQ-17, REQ-281 a
 * REQ-283) e "Continuar um jogo" da campanha, com outras colunas (REQ-317).
 */
export function SavedGames({ campaign = false }: { campaign?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const view = readView(searchParams, campaign)
  const [capacity, setCapacity] = useState(campaignCapacity)
  const panel = useRef<HTMLElement>(null)
  if (campaign) view.pageSize = capacity
  useEffect(() => {
    if (!campaign) return
    const resize = () => setCapacity(campaignCapacity())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [campaign])
  const parties = useParties(toQuery(view))
  const abandon = useAbandonParty()
  const navigate = useNavigate()
  const location = useLocation()
  const [confirming, setConfirming] = useState<PartySummary | null>(null)
  const [message, setMessage] = useState(() => messageFrom(location.state))
  const abandonButtons = useRef(new Map<string, HTMLButtonElement>())

  /** Mudança aplicada = nova entrada no histórico (REQ-283). */
  function changeView(change: Partial<SavesView>, replace = false): void {
    setSearchParams(writeView({ ...view, ...change }), { replace })
  }

  function sortBy(sort: PartySort, first: SortOrder): void {
    const order =
      view.sort === sort ? (view.order === 'asc' ? 'desc' : 'asc') : first
    changeView({ sort, order, page: 1 })
  }

  function filterBy(change: Partial<SavesView>): void {
    changeView({ ...change, page: 1 })
  }

  const hasFilter = Object.entries(noFilters).some(
    ([key, empty]) => view[key as keyof typeof noFilters] !== empty,
  )

  const page = parties.data
  const isCurrent = parties.isSuccess && !parties.isPlaceholderData
  useEffect(() => {
    if (
      !campaign ||
      !isCurrent ||
      !panel.current ||
      capacity === 1 ||
      typeof ResizeObserver === 'undefined'
    )
      return
    const observer = new ResizeObserver(() => {
      if (
        (panel.current?.closest('main')?.getBoundingClientRect().height ?? 0) >
        window.innerHeight + 1
      )
        // Uma medição da página anterior pode chegar após o resize.
        setCapacity((current) =>
          current === capacity ? ((capacity - 1) as PageSize) : current,
        )
    })
    observer.observe(panel.current)
    return () => observer.disconnect()
  }, [campaign, isCurrent, capacity, page])
  // Página pedida além do fim: pede a última com itens (REQ-281).
  useEffect(() => {
    if (!isCurrent || !page || page.items.length > 0 || page.total === 0) return
    const last = Math.ceil(page.total / page.pageSize)
    setSearchParams(writeView({ ...view, page: last }), { replace: true })
  }, [isCurrent, page, view, setSearchParams])

  function closeDialog(): void {
    const id = confirming?.id
    setConfirming(null)
    if (id) abandonButtons.current.get(id)?.focus()
  }

  function confirmAbandon(): void {
    if (!confirming) return
    const id = confirming.id
    setConfirming(null)
    abandon.mutate(id, {
      onSuccess: () => setMessage('Grupo abandonado.'),
      onError: (error) => setMessage(errorText(error)),
    })
  }

  let status = message
  if (!status) {
    if (parties.isPending || parties.isPlaceholderData)
      status = 'Carregando jogos…'
    else if (parties.isError) status = errorText(parties.error)
  }

  return (
    <section
      ref={panel}
      className="campaign-panel"
      aria-labelledby="saved-games-title"
    >
      <h2 id="saved-games-title">
        {campaign ? 'Continuar um jogo' : 'Seus jogos'}
      </h2>
      <fieldset className="campaign-controls">
        <legend>Filtros de jogos</legend>
        <TextFilter
          label="Grupo"
          value={view.q}
          onApply={(q) => filterBy({ q })}
        />
        <TextFilter
          label="Personagem"
          value={view.character}
          onApply={(character) => filterBy({ character })}
        />
        <label>
          Situação
          <select
            value={view.status}
            onChange={(event) =>
              filterBy({
                status:
                  statusOptions.find((o) => o.value === event.target.value)
                    ?.value ?? '',
              })
            }
          >
            {statusOptions.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Salvo de
          <input
            type="date"
            value={view.from}
            onChange={(event) => filterBy({ from: event.target.value })}
          />
        </label>
        <label>
          Salvo até
          <input
            type="date"
            value={view.to}
            onChange={(event) => filterBy({ to: event.target.value })}
          />
        </label>
        <button type="button" onClick={() => filterBy(noFilters)}>
          Limpar filtros
        </button>
      </fieldset>
      <p role="status">{status}</p>
      {parties.isSuccess &&
        (parties.data.total === 0 ? (
          <p>{hasFilter ? 'Nenhum jogo encontrado.' : 'Nenhum jogo salvo.'}</p>
        ) : (
          <>
            <table
              className="campaign-saves"
              aria-labelledby="saved-games-title"
            >
              <thead>
                <tr>
                  {(campaign ? campaignColumns : homeColumns).map(
                    ({ label, sort, first }) =>
                      sort ? (
                        <th
                          key={label}
                          scope="col"
                          aria-sort={
                            view.sort === sort
                              ? view.order === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            onClick={() => sortBy(sort, first)}
                          >
                            {label}
                          </button>
                        </th>
                      ) : (
                        <th key={label} scope="col">
                          {label}
                        </th>
                      ),
                  )}
                </tr>
              </thead>
              <tbody>
                {parties.data.items.map((party) => (
                  <SaveRow
                    key={party.id}
                    campaign={campaign}
                    party={party}
                    onContinue={() =>
                      navigate(`/grupo/${encodeURIComponent(party.id)}`, {
                        state: homeReturnState(
                          location.search,
                          location.pathname,
                        ),
                      })
                    }
                    onAbandon={() => {
                      setMessage('')
                      setConfirming(party)
                    }}
                    abandonRef={(el) => {
                      if (el) abandonButtons.current.set(party.id, el)
                      else abandonButtons.current.delete(party.id)
                    }}
                  />
                ))}
              </tbody>
            </table>
            <SavesFooter
              campaign={campaign}
              page={parties.data}
              pageSize={view.pageSize}
              onPage={(next) => changeView({ page: next })}
              onPageSize={(size) => changeView({ pageSize: size, page: 1 })}
            />
          </>
        ))}
      {confirming && (
        <AbandonDialog
          party={confirming}
          onCancel={closeDialog}
          onConfirm={confirmAbandon}
        />
      )}
    </section>
  )
}
