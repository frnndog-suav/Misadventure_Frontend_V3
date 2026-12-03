import type { Ref } from 'react'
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
}) {
  const navigate = useNavigate()

  let statusText = notice
  if (cards.isPending) statusText = 'Carregando cartas…'
  else if (cards.isError) statusText = errorText(cards.error)

  return (
    <section aria-label="Cartas">
      <p role="status">{statusText}</p>
      {cards.isSuccess &&
        (cards.data.length === 0 ? (
          <p>Nenhuma carta neste filtro.</p>
        ) : (
          <CardTable
            ref={tableRef}
            collectionId={collectionId}
            cards={cards.data}
            filters={filters}
            complete={Object.values(filters).every((v) => v === undefined)}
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
