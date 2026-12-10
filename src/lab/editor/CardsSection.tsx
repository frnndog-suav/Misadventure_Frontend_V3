import type { ReactNode, Ref } from 'react'
import { useNavigate } from 'react-router-dom'
import type {
  useEditorCards,
  EditorCard,
  EditorCardFilters,
} from '../../api/editor'
import { CardTable, type CardTableHandle } from './CardTable'
import { editorPaths, errorText } from './editorPaths'

function find(
  cards: readonly EditorCard[],
  id: string | null,
): EditorCard | null {
  return cards.find(({ card }) => card.id === id) ?? null
}

/**
 * Seção "Cartas" da coleção escolhida (REQ-20); o backend filtra (D-39).
 * As cartas ficam na mesa (REQ-166) e abrem a página de edição (REQ-164);
 * "Nova carta" e "Filtros" ficam na barra (REQ-165, REQ-169).
 */
export function CardsSection({
  collectionId,
  filters,
  cards,
  tableRef,
  notice,
  pinnedId,
  onPin,
  onPreview,
  onViewerWheel,
  onViewArt,
  onEnlarge,
  overlay,
}: {
  collectionId: string
  /** Filtros do painel da barra (REQ-169). */
  filters: EditorCardFilters
  cards: ReturnType<typeof useEditorCards>
  tableRef: Ref<CardTableHandle>
  /** "Carta excluída." trazido da página da carta (REQ-23). */
  notice: string
  /** Carta fixada no visualizador (REQ-167). */
  pinnedId: string | null
  onPin: (card: EditorCard | null) => void
  onPreview: (card: EditorCard | null) => void
  onViewerWheel: (card: EditorCard, delta: number, mode: number) => void
  /** "Visualizar arte" do menu da mesa (REQ-197). */
  onViewArt: (card: EditorCard['card'], from: HTMLElement) => void
  onEnlarge: (card: EditorCard['card'], from: HTMLElement) => void
  overlay: ReactNode
}) {
  const navigate = useNavigate()
  const availableCards = cards.data ?? []

  let statusText = notice
  if (cards.isPending) statusText = 'Carregando cartas…'
  else if (cards.isError) statusText = errorText(cards.error)

  return (
    <section aria-label="Cartas">
      <div>
        <p role="status">{statusText}</p>
        {cards.isError && (
          <button
            type="button"
            disabled={cards.isFetching}
            onClick={() => void cards.refetch()}
          >
            Tentar novamente
          </button>
        )}
      </div>
      {availableCards.length > 0 ? (
        <CardTable
          ref={tableRef}
          collectionId={collectionId}
          cards={availableCards}
          filters={filters}
          complete={Object.values(filters).every((v) => v === undefined)}
          onOpen={(cardId) => navigate(editorPaths.card(collectionId, cardId))}
          onViewArt={onViewArt}
          onEnlarge={onEnlarge}
          pinnedId={pinnedId}
          onPin={(id) => onPin(find(availableCards, id))}
          overlay={overlay}
          onViewerWheel={(id, delta, mode) => {
            const card = find(availableCards, id)
            if (card !== null) onViewerWheel(card, delta, mode)
          }}
          onPreview={(id) => onPreview(find(availableCards, id))}
        />
      ) : (
        <div className="card-table">
          {!cards.isPending && (
            <p className="card-table__empty">Nenhuma carta disponível</p>
          )}
          {overlay}
        </div>
      )}
    </section>
  )
}
