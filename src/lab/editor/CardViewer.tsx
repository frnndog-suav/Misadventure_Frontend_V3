import { Link } from 'react-router-dom'
import type { CardType, Rarity } from '../../api/catalog'
import type { EditorCard, EditorCollection } from '../../api/editor'
import { FullCard } from '../../ui/cards/FullCard'
import { cardTypeLabels, rarityLabels } from '../../ui/labels'
import { editorPaths, statusLabels } from './editorPaths'

/**
 * Visualizador (REQ-167): a carta sob o ponteiro ou fixada, ou a coleção.
 * Só mostra dados recebidos (D-39).
 */
export function CardViewer({
  collection,
  card,
  onEnlarge,
}: {
  collection: EditorCollection | null
  card: EditorCard | null
  onEnlarge?: (card: EditorCard['card'], from: HTMLElement) => void
}) {
  if (collection === null) return <p>Escolha uma coleção.</p>
  if (card !== null)
    return (
      <div className="lab-panel card-viewer">
        <div
          role="group"
          tabIndex={0}
          aria-label={`${'name' in card.card ? card.card.name : card.card.title}, ampliar com o botão direito`}
          onContextMenu={(event) => {
            event.preventDefault()
            onEnlarge?.(card.card, event.currentTarget)
          }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return
            if (
              event.key !== 'ContextMenu' &&
              !(event.key === 'F10' && event.shiftKey)
            )
              return
            event.preventDefault()
            onEnlarge?.(card.card, event.currentTarget)
          }}
        >
          <FullCard card={card.card} />
        </div>
        <p>{statusLabels[card.status]}</p>
        <p>
          <code>{card.card.id}</code>
        </p>
        <div className="lab-actions">
          <Link to={editorPaths.card(collection.id, card.card.id)}>
            Editar carta
          </Link>
        </div>
      </div>
    )
  return (
    <div className="lab-panel">
      <h3>{collection.name}</h3>
      <p>
        <code>{collection.id}</code>
      </p>
      {collection.description && <p>{collection.description}</p>}
      <p>{`${collection.publishedCount} publicadas · ${collection.draftCount} rascunhos`}</p>
      <ul className="lab-summary" aria-label="Por tipo">
        {(Object.keys(cardTypeLabels) as CardType[]).map((type) => (
          <li key={type}>
            {cardTypeLabels[type]}: {collection.cardCounts[type]}
          </li>
        ))}
      </ul>
      <ul className="lab-summary" aria-label="Por raridade">
        {(Object.keys(rarityLabels) as Rarity[]).map((rarity) => (
          <li key={rarity}>
            {rarityLabels[rarity]}: {collection.rarityCounts[rarity]}
          </li>
        ))}
      </ul>
      <div className="lab-actions">
        <Link to={editorPaths.collection(collection.id)}>Editar coleção</Link>
      </div>
    </div>
  )
}
