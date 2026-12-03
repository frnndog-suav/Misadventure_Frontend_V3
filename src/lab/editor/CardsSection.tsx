import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CardType } from '../../api/catalog'
import {
  useEditorCards,
  type ContentStatus,
  type EditorCard,
  type EditorCardFilters,
} from '../../api/editor'
import { cardTypeLabels } from '../../ui/labels'
import { CardTable } from './CardTable'
import { editorPaths, errorText } from './editorPaths'

/** Espera da busca depois da última tecla (D-42). */
const searchDelayMs = 300

const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>

const cardTypes = Object.keys(cardTypeLabels) as CardType[]
const statuses = Object.keys(statusLabels) as ContentStatus[]

function find(
  cards: readonly EditorCard[],
  id: string | null,
): EditorCard | null {
  return cards.find(({ card }) => card.id === id) ?? null
}

/**
 * Seção "Cartas" da coleção escolhida (REQ-20); o backend filtra (D-39).
 * As cartas ficam na mesa (REQ-166) e abrem a página de edição (REQ-164);
 * "Nova carta" fica na barra
 * (REQ-165).
 */
export function CardsSection({
  collectionId,
  notice,
  pinnedId,
  onPin,
  onPreview,
}: {
  collectionId: string
  /** "Carta excluída." trazido da página da carta (REQ-23). */
  notice: string
  /** Carta fixada no visualizador (REQ-167). */
  pinnedId: string | null
  onPin: (card: EditorCard | null) => void
  onPreview: (card: EditorCard | null) => void
}) {
  const navigate = useNavigate()
  const [type, setType] = useState<CardType | undefined>(undefined)
  const [status, setStatus] = useState<ContentStatus | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setQ(search), searchDelayMs)
    return () => clearTimeout(timer)
  }, [search])

  const filters: EditorCardFilters = { type, status, q }
  const cards = useEditorCards(collectionId, filters)

  function onSearch(event: FormEvent): void {
    event.preventDefault()
    setQ(search)
  }

  let statusText = notice
  if (cards.isPending) statusText = 'Carregando cartas…'
  else if (cards.isError) statusText = errorText(cards.error)

  return (
    <section aria-labelledby="editor-cards-title">
      <h2 id="editor-cards-title">Cartas</h2>
      <p role="status">{statusText}</p>
      <div className="lab-filters">
        <fieldset role="radiogroup" aria-label="Tipo de carta">
          <legend>Tipo de carta</legend>
          <label>
            <input
              type="radio"
              name="editor-card-type"
              checked={type === undefined}
              onChange={() => setType(undefined)}
            />
            Todos
          </label>
          {cardTypes.map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="editor-card-type"
                checked={type === value}
                onChange={() => setType(value)}
              />
              {cardTypeLabels[value]}
            </label>
          ))}
        </fieldset>
        <fieldset role="radiogroup" aria-label="Situação">
          <legend>Situação</legend>
          <label>
            <input
              type="radio"
              name="editor-card-status"
              checked={status === undefined}
              onChange={() => setStatus(undefined)}
            />
            Todas
          </label>
          {statuses.map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="editor-card-status"
                checked={status === value}
                onChange={() => setStatus(value)}
              />
              {statusLabels[value]}
            </label>
          ))}
        </fieldset>
        <form role="search" onSubmit={onSearch}>
          <label htmlFor="editor-card-search">Buscar por nome</label>
          <input
            id="editor-card-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </form>
      </div>
      {cards.isSuccess &&
        (cards.data.length === 0 ? (
          <p>Nenhuma carta neste filtro.</p>
        ) : (
          <CardTable
            collectionId={collectionId}
            cards={cards.data}
            complete={type === undefined && status === undefined && q === ''}
            onOpen={(cardId) =>
              navigate(editorPaths.card(collectionId, cardId))
            }
            pinnedId={pinnedId}
            onPin={(id) => onPin(find(cards.data, id))}
            onPreview={(id) => onPreview(find(cards.data, id))}
          />
        ))}
    </section>
  )
}
