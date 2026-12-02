import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CardType } from '../../api/catalog'
import {
  useEditorCards,
  type ContentStatus,
  type EditorCardFilters,
} from '../../api/editor'
import { cardTypeLabels } from '../../ui/labels'
import { editorPaths, errorText } from './editorPaths'

/** Espera da busca depois da última tecla (D-42). */
const searchDelayMs = 300

const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>

const cardTypes = Object.keys(cardTypeLabels) as CardType[]
const statuses = Object.keys(statusLabels) as ContentStatus[]

/**
 * Seção "Cartas" da coleção escolhida (REQ-20); o backend filtra (D-39).
 * Cada carta abre a página de edição (REQ-164); "Nova carta" fica na barra
 * (REQ-165).
 */
export function CardsSection({
  collectionId,
  notice,
}: {
  collectionId: string
  /** "Carta excluída." trazido da página da carta (REQ-23). */
  notice: string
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
          <ul aria-label="Cartas">
            {cards.data.map(({ card, status: cardStatus }) => (
              <li key={card.id}>
                <button
                  type="button"
                  onClick={() =>
                    navigate(editorPaths.card(collectionId, card.id))
                  }
                >
                  {`${'name' in card ? card.name : card.title} · ${cardTypeLabels[card.type]} · ${statusLabels[cardStatus]}`}
                </button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  )
}
