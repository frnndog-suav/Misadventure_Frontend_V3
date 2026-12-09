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
import { animated, useReducedMotion, useSpring } from '@react-spring/web'
import { useRef, useState, type ReactNode } from 'react'
import { moveItem } from './moveItem'
import { Popover } from './overlays/Popover'
import './kit.css'

export type ListTableColumn<T> = {
  id: string
  header: string
  cell: (item: T, index: number) => ReactNode
}

/**
 * Tabela de uma lista do formulário (REQ-225, D-114): uma coluna por informação
 * principal e a coluna "Ações" ("Ver", "Editar", "Remover"), com rolagem nos
 * dois eixos. A linha se reordena pela alça, com o mouse ou o teclado (D-86); a
 * ordem salva é a da lista. "Remover" pede confirmação num popover. Quem usa
 * decide o que "Ver" e "Editar" abrem; a tabela só guarda a ordem.
 */
export function ListTable<T>({
  label,
  noun,
  columns,
  items,
  getName,
  onChange,
  onView,
  onEdit,
  editDisabled = false,
  rowDescribedBy,
  rowNote,
}: {
  label: string
  /** Substantivo singular em minúsculas: "habilidade" → "Reordenar habilidade X". */
  noun: string
  columns: readonly ListTableColumn<T>[]
  items: readonly T[]
  /** Nome do item nos rótulos das ações. */
  getName: (item: T) => string
  onChange: (items: T[]) => void
  onView: (index: number) => void
  onEdit: (index: number) => void
  editDisabled?: boolean
  rowDescribedBy?: (index: number) => string | undefined
  /** Texto extra na primeira célula da linha (ex.: o erro do servidor). */
  rowNote?: (index: number) => ReactNode
}) {
  const [removing, setRemoving] = useState<number | null>(null)
  const anchor = useRef<HTMLElement | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const ids = items.map((_, index) => String(index))
  const nameOf = (id: string | number) => {
    const item = items[Number(id)]
    return item === undefined ? String(id) : getName(item)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over === null) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from !== to) onChange(moveItem(items, from, to))
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Pegou ${noun} ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over === null
        ? undefined
        : `${noun} ${nameOf(active.id)} na posição ${ids.indexOf(String(over.id)) + 1}.`,
    onDragEnd: ({ active, over }) =>
      over === null
        ? `${noun} ${nameOf(active.id)} solta no lugar de origem.`
        : `${noun} ${nameOf(active.id)} solta na posição ${ids.indexOf(String(over.id)) + 1}.`,
    onDragCancel: ({ active }) =>
      `Reordenação cancelada: ${noun} ${nameOf(active.id)} no lugar de origem.`,
  }

  return (
    <div className="list-table" role="region" aria-label={label} tabIndex={0}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          container: document.body,
          announcements,
          screenReaderInstructions: {
            draggable:
              'Para reordenar, pressione Espaço, mova com as setas e pressione Espaço de novo para soltar. Esc cancela.',
          },
        }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <table aria-label={label}>
            <thead>
              <tr>
                <th scope="col" className="list-table__handle-column">
                  <span className="list-table__visually-hidden">Ordem</span>
                </th>
                {columns.map((column) => (
                  <th key={column.id} scope="col">
                    {column.header}
                  </th>
                ))}
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <SortableRow
                  key={index}
                  id={String(index)}
                  index={index}
                  noun={noun}
                  name={getName(item)}
                  describedBy={rowDescribedBy?.(index)}
                  editDisabled={editDisabled}
                  onView={() => onView(index)}
                  onEdit={() => onEdit(index)}
                  onRemove={(button) => {
                    anchor.current = button
                    setRemoving(index)
                  }}
                >
                  {columns.map((column, position) => (
                    <td key={column.id}>
                      {column.cell(item, index)}
                      {position === 0 && rowNote?.(index)}
                    </td>
                  ))}
                </SortableRow>
              ))}
            </tbody>
          </table>
        </SortableContext>
      </DndContext>
      <Popover
        open={removing !== null}
        anchor={anchor}
        title={`Remover ${noun}?`}
        onClose={() => setRemoving(null)}
      >
        <p>Esta ação não pode ser desfeita.</p>
        <div className="list-table__confirm">
          <button
            type="button"
            onClick={() => {
              if (removing !== null)
                onChange(items.filter((_, index) => index !== removing))
              setRemoving(null)
            }}
          >
            Confirmar remoção
          </button>
          <button type="button" onClick={() => setRemoving(null)}>
            Cancelar
          </button>
        </div>
      </Popover>
    </div>
  )
}

function SortableRow({
  id,
  index,
  noun,
  name,
  describedBy,
  editDisabled,
  onView,
  onEdit,
  onRemove,
  children,
}: {
  id: string
  index: number
  noun: string
  name: string
  describedBy: string | undefined
  editDisabled: boolean
  onView: () => void
  onEdit: () => void
  onRemove: (button: HTMLElement) => void
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id })
  const reduced = useReducedMotion()
  // Entrada da linha (REQ-227): só a opacidade, sem bloquear a entrada.
  const enter = useSpring({
    from: { opacity: 0 },
    to: { opacity: 1 },
    immediate: reduced === true,
  })
  return (
    <animated.tr
      ref={setNodeRef}
      className="list-table__row"
      data-row-index={index}
      aria-describedby={describedBy}
      style={{
        opacity: enter.opacity,
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <td className="list-table__handle-column">
        <button
          type="button"
          className="list-table__handle"
          aria-label={`Reordenar ${noun} ${name}`}
          {...attributes}
          {...listeners}
        >
          ✥
        </button>
      </td>
      {children}
      <td>
        {/* Aparecem com cursor ou foco na linha; seguem no DOM. */}
        <div className="list-table__actions">
          <button type="button" onClick={onView}>
            Ver
          </button>
          <button type="button" disabled={editDisabled} onClick={onEdit}>
            Editar
          </button>
          <button
            type="button"
            onClick={(event) => onRemove(event.currentTarget)}
          >
            Remover
          </button>
        </div>
      </td>
    </animated.tr>
  )
}
