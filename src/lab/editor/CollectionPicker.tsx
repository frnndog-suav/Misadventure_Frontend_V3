import { useId, useState, type KeyboardEvent } from 'react'
import type { EditorCollectionSummary } from '../../api/editor'

/** Sem acento nem maiúsculas, para a busca (REQ-165). */
const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const optionText = (c: EditorCollectionSummary) =>
  `${c.name} · ${c.publishedCount} publicadas · ${c.draftCount} rascunhos`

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
  const listId = useId()
  const [open, setOpen] = useState(false)
  /** Texto digitado; `null` mostra o nome da coleção escolhida. */
  const [text, setText] = useState<string | null>(null)
  const [active, setActive] = useState(-1)

  const selectedName = collections.find((c) => c.id === selectedId)?.name ?? ''
  const needle = normalize(text ?? '')
  const options = collections.filter((c) => normalize(c.name).includes(needle))

  function close(): void {
    setOpen(false)
    setText(null)
    setActive(-1)
  }

  function choose(id: string): void {
    close()
    onChoose(id)
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setActive(options.length > 0 ? 0 : -1)
        return
      }
      if (options.length === 0) return
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + delta + options.length) % options.length)
    } else if (event.key === 'Enter') {
      const option = open ? options[active] : undefined
      if (option) {
        event.preventDefault()
        choose(option.id)
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      close()
    }
  }

  const activeOption = open ? options[active] : undefined

  return (
    <div className="editor-picker">
      <label htmlFor={`${listId}-input`}>Coleção</label>
      <input
        id={`${listId}-input`}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          activeOption ? `${listId}-${activeOption.id}` : undefined
        }
        value={text ?? selectedName}
        onChange={(event) => {
          setText(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        onBlur={close}
      />
      <ul id={listId} role="listbox" aria-label="Coleções" hidden={!open}>
        {open && options.length === 0 && (
          <li role="presentation">
            {collections.length === 0
              ? 'Nenhuma coleção ainda.'
              : 'Nenhuma coleção encontrada.'}
          </li>
        )}
        {open &&
          options.map((c, index) => (
            <li
              key={c.id}
              id={`${listId}-${c.id}`}
              role="option"
              aria-selected={index === active}
              // Sem isto o campo perde o foco e fecha a lista antes do clique.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(c.id)}
            >
              {optionText(c)}
            </li>
          ))}
      </ul>
    </div>
  )
}
