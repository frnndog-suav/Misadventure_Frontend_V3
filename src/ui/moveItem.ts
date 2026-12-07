import { arrayMove } from '@dnd-kit/sortable'

/** Move o item de `from` para `to`; índices fora da lista não mudam nada. */
export function moveItem<T>(
  items: readonly T[],
  from: number,
  to: number,
): T[] {
  const inside = (index: number) => index >= 0 && index < items.length
  if (from === to || !inside(from) || !inside(to)) return [...items]
  return arrayMove([...items], from, to)
}
