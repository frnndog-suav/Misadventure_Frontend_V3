import type { EditorCollectionSummary } from '../../api/editor'
import { EditorPicker } from './EditorPicker'

const optionText = (c: EditorCollectionSummary) => (
  <>
    {`${c.name} · ${c.publishedCount} publicadas · ${c.draftCount} rascunhos `}
    <code className="editor-id">{c.id}</code>
  </>
)

/**
 * Campo "Coleção" (REQ-165): combobox com busca pelo nome; setas, Enter
 * escolhe e Esc fecha.
 */
export function CollectionPicker({
  collections,
  selectedId,
  onChoose,
}: {
  collections: readonly EditorCollectionSummary[]
  selectedId: string | null
  onChoose: (id: string) => void
}) {
  return (
    <EditorPicker
      label="Coleção"
      listLabel="Coleções"
      options={collections.map((collection) => ({
        id: collection.id,
        label: optionText(collection),
        value: collection.name,
        keywords: [collection.name],
      }))}
      selectedId={
        collections.some(({ id }) => id === selectedId) ? selectedId : null
      }
      onChoose={onChoose}
      emptyMessage={
        collections.length === 0
          ? 'Nenhuma coleção ainda.'
          : 'Nenhuma coleção encontrada.'
      }
    />
  )
}
