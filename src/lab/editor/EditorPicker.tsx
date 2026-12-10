import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'

const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function EditorPicker({
  label,
  listLabel,
  options,
  selectedId,
  onChoose,
  emptyMessage,
  describedBy,
}: {
  label: string
  listLabel: string
  options: readonly {
    id: string
    label: ReactNode
    value: string
    keywords: readonly string[]
  }[]
  selectedId: string | null
  onChoose: (id: string) => void
  emptyMessage: string
  describedBy?: string
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  /** Texto digitado; `null` mostra o nome da opção escolhida. */
  const [text, setText] = useState<string | null>(null)
  const [active, setActive] = useState(-1)

  const selectedName =
    options.find(({ id }) => id === selectedId)?.value ?? selectedId ?? ''
  const needle = normalize(text?.trim() ?? '')
  const matches = options.filter(({ keywords }) =>
    keywords.some((word) => normalize(word).includes(needle)),
  )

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
        setActive(matches.length > 0 ? 0 : -1)
        return
      }
      if (matches.length === 0) return
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + delta + matches.length) % matches.length)
    } else if (event.key === 'Enter') {
      const option = open ? matches[active] : undefined
      if (option) {
        event.preventDefault()
        choose(option.id)
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      close()
    }
  }

  const activeOption = open ? matches[active] : undefined

  return (
    <div className="editor-picker">
      <label htmlFor={`${listId}-input`}>{label}</label>
      <input
        id={`${listId}-input`}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-describedby={describedBy}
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
      <ul id={listId} role="listbox" aria-label={listLabel} hidden={!open}>
        {open && matches.length === 0 && (
          <li role="presentation">{emptyMessage}</li>
        )}
        {open &&
          matches.map((c, index) => (
            <li
              key={c.id}
              id={`${listId}-${c.id}`}
              role="option"
              aria-selected={index === active}
              // Sem isto o campo perde o foco e fecha a lista antes do clique.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(c.id)}
            >
              {c.label}
            </li>
          ))}
      </ul>
    </div>
  )
}
