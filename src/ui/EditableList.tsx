import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { animated, useReducedMotion, useTransition } from '@react-spring/web'
import { useState, type ReactNode } from 'react'
import { HelpBadge } from './HelpBadge'
import { moveItem } from './moveItem'
import './kit.css'

type Editing = { key: string } | 'new' | null

/**
 * Lista editável com ajuda "?", "+" para adicionar, editar e apagar por item
 * e reordenação por arrasto ou teclado (REQ-199, REQ-200, D-86, D-87). O
 * conteúdo do item (`renderItem`) e o editor (`renderEditor`, que valida) são
 * de quem usa; a lista guarda só a ordem. Entradas e saídas são animadas
 * (D-85) e ficam imediatas com movimento reduzido.
 */
export function EditableList<T>({
  title,
  help,
  noun,
  items,
  getKey,
  getName,
  renderItem,
  onChange,
  renderEditor,
}: {
  title: string
  help: ReactNode
  /** Substantivo singular em minúsculas: "etiqueta" → "Adicionar etiqueta". */
  noun: string
  items: readonly T[]
  getKey: (item: T) => string
  /** Nome do item nos rótulos: "Editar etiqueta {nome}". */
  getName: (item: T) => string
  renderItem: (item: T) => ReactNode
  onChange: (items: T[]) => void
  renderEditor: (editor: {
    item: T | null
    onSubmit: (item: T) => void
    onCancel: () => void
  }) => ReactNode
}) {
  const [editing, setEditing] = useState<Editing>(null)
  const reduced = useReducedMotion()
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const transitions = useTransition(items, {
    keys: getKey,
    from: { opacity: 0 },
    enter: { opacity: 1 },
    leave: { opacity: 0 },
    immediate: reduced === true,
  })

  const keys = items.map(getKey)
  const nameOf = (id: string | number) => {
    const item = items.find((candidate) => getKey(candidate) === String(id))
    return item === undefined ? String(id) : getName(item)
  }

  const submit = (item: T) => {
    if (editing === 'new') onChange([...items, item])
    else if (editing !== null)
      onChange(items.map((old) => (getKey(old) === editing.key ? item : old)))
    setEditing(null)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over === null) return
    const from = keys.indexOf(String(active.id))
    const to = keys.indexOf(String(over.id))
    if (from !== to) onChange(moveItem(items, from, to))
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Pegou ${noun} ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over === null
        ? undefined
        : `${noun} ${nameOf(active.id)} na posição ${keys.indexOf(String(over.id)) + 1}.`,
    onDragEnd: ({ active, over }) =>
      over === null
        ? `${noun} ${nameOf(active.id)} solta no lugar de origem.`
        : `${noun} ${nameOf(active.id)} solta na posição ${keys.indexOf(String(over.id)) + 1}.`,
    onDragCancel: ({ active }) =>
      `Reordenação cancelada: ${noun} ${nameOf(active.id)} no lugar de origem.`,
  }

  return (
    <section className="editable-list" aria-label={title}>
      <div className="editable-list__header">
        <h3>{title}</h3>
        <HelpBadge label={title}>{help}</HelpBadge>
        <button
          type="button"
          className="editable-list__add"
          aria-label={`Adicionar ${noun}`}
          onClick={() => setEditing('new')}
        >
          +
        </button>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          // Fora do formulário, para o aviso do leitor de tela não ser lido
          // como o status do formulário.
          container: document.body,
          announcements,
          screenReaderInstructions: {
            draggable:
              'Para reordenar, pressione Espaço, mova com as setas e pressione Espaço de novo para soltar. Esc cancela.',
          },
        }}
      >
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          <ul className="editable-list__items">
            {transitions((style, item, _transition, index) => {
              const key = getKey(item)
              const isEditing =
                editing !== null && editing !== 'new' && editing.key === key
              return (
                <animated.li style={style} key={key}>
                  {isEditing ? (
                    renderEditor({
                      item,
                      onSubmit: submit,
                      onCancel: () => setEditing(null),
                    })
                  ) : (
                    <SortableRow
                      id={key}
                      index={index}
                      noun={noun}
                      name={getName(item)}
                      onEdit={() => setEditing({ key })}
                      onDelete={() =>
                        onChange(items.filter((other) => getKey(other) !== key))
                      }
                    >
                      {renderItem(item)}
                    </SortableRow>
                  )}
                </animated.li>
              )
            })}
          </ul>
        </SortableContext>
      </DndContext>
      {editing === 'new' &&
        renderEditor({
          item: null,
          onSubmit: submit,
          onCancel: () => setEditing(null),
        })}
    </section>
  )
}

function SortableRow({
  id,
  index,
  noun,
  name,
  onEdit,
  onDelete,
  children,
}: {
  id: string
  index: number
  noun: string
  name: string
  onEdit: () => void
  onDelete: () => void
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      className="editable-list__row"
      data-row-index={index}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        className="editable-list__handle"
        aria-label={`Reordenar ${noun} ${name}`}
        {...attributes}
        {...listeners}
      >
        ✥
      </button>
      <div className="editable-list__content">{children}</div>
      <div className="editable-list__actions">
        <button
          type="button"
          aria-label={`Editar ${noun} ${name}`}
          onClick={onEdit}
        >
          Editar
        </button>
        <button
          type="button"
          aria-label={`Apagar ${noun} ${name}`}
          onClick={onDelete}
        >
          Apagar
        </button>
      </div>
    </div>
  )
}
