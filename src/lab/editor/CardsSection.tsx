import { useNavigate } from 'react-router-dom'
import {
  useEditorCards,
  type EditorCard,
  type EditorCardFilters,
} from '../../api/editor'
import { CardTable } from './CardTable'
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
  notice,
  pinnedId,
  onPin,
  onPreview,
}: {
  collectionId: string
  /** Filtros do painel da barra (REQ-169). */
  filters: EditorCardFilters
  /** "Carta excluída." trazido da página da carta (REQ-23). */
  notice: string
  /** Carta fixada no visualizador (REQ-167). */
  pinnedId: string | null
  onPin: (card: EditorCard | null) => void
  onPreview: (card: EditorCard | null) => void
}) {
  const navigate = useNavigate()
  const cards = useEditorCards(collectionId, filters)

  let statusText = notice
  if (cards.isPending) statusText = 'Carregando cartas…'
  else if (cards.isError) statusText = errorText(cards.error)

  return (
    <section aria-labelledby="editor-cards-title">
      <h2 id="editor-cards-title">Cartas</h2>
      <p role="status">{statusText}</p>
      {cards.isSuccess &&
        (cards.data.length === 0 ? (
          <p>Nenhuma carta neste filtro.</p>
        ) : (
          <CardTable
            collectionId={collectionId}
            cards={cards.data}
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
