// Posição das camadas ancoradas (REQ-137).

const gap = 8

/**
 * Posição do popover (REQ-137): abaixo da âncora; sem espaço, acima; nunca
 * por cima dela e sempre dentro da janela. Se não couber em nenhum dos lados,
 * fica no lado com mais espaço e `maxHeight` limita a altura (o conteúdo rola).
 */
export function placeBelowOrAbove(
  anchor: DOMRect,
  size: { width: number; height: number },
  view: { width: number; height: number },
  preferSide = false,
): { top: number; left: number; maxHeight?: number } {
  const below = anchor.bottom + gap
  const spaceBelow = view.height - below - gap
  const spaceAbove = anchor.top - 2 * gap
  const left = Math.min(
    Math.max(gap, anchor.left),
    Math.max(gap, view.width - size.width - gap),
  )
  if (preferSide) {
    const spaceLeft = anchor.left - 2 * gap
    const spaceRight = view.width - anchor.right - 2 * gap
    const maxHeight = view.height - 2 * gap
    if (size.width <= Math.max(spaceLeft, spaceRight)) {
      return {
        left:
          spaceRight >= spaceLeft
            ? anchor.right + gap
            : anchor.left - gap - size.width,
        top: Math.max(
          gap,
          Math.min(
            anchor.top,
            view.height - gap - Math.min(size.height, maxHeight),
          ),
        ),
        maxHeight,
      }
    }
    const readableHeight = Math.min(size.height, 160, maxHeight)
    if (Math.max(spaceAbove, spaceBelow) < readableHeight) {
      return {
        top: Math.max(gap, (view.height - size.height) / 2),
        left: Math.max(gap, (view.width - size.width) / 2),
        maxHeight,
      }
    }
    if (spaceAbove > spaceBelow && size.height <= spaceAbove)
      return { top: anchor.top - gap - size.height, left }
  }
  if (size.height <= spaceBelow) return { top: below, left }
  if (size.height <= spaceAbove)
    return { top: anchor.top - gap - size.height, left }
  return spaceBelow >= spaceAbove
    ? { top: below, left, maxHeight: Math.max(0, spaceBelow) }
    : { top: gap, left, maxHeight: Math.max(0, spaceAbove) }
}

/**
 * Posição junto do ponteiro (REQ-358): abaixo e à direita dele, sem cobri-lo;
 * perto de uma borda da janela, passa para o outro lado. Se ali cobrir algo de
 * `avoid`, usa outro canto livre em volta do ponteiro, quando houver.
 */
export function placeNearPoint(
  { x, y }: { x: number; y: number },
  size: { width: number; height: number },
  view: { width: number; height: number },
  avoid: readonly DOMRect[] = [],
): { top: number; left: number } {
  const distance = 18
  const sides = (at: number, length: number, limit: number) => {
    const after = at + distance
    const before = Math.max(gap, at - distance - length)
    return after + length + gap <= limit ? [after, before] : [before]
  }
  const tops = sides(y, size.height, view.height)
  const corners = sides(x, size.width, view.width).flatMap((left) =>
    tops.map((top) => ({ top, left })),
  )
  return (
    corners.find(({ top, left }) =>
      avoid.every(
        (rect) =>
          left >= rect.right ||
          left + size.width <= rect.left ||
          top >= rect.bottom ||
          top + size.height <= rect.top,
      ),
    ) ?? corners[0]
  )
}

/**
 * Posição do popover da zona (REQ-351): no lado da âncora mais perto do centro
 * da janela, sem cobri-la. Sem espaço em nenhum lado, encosta no lado do centro
 * e fica inteiro na janela.
 */
export function placeTowardCenter(
  anchor: DOMRect,
  size: { width: number; height: number },
  view: { width: number; height: number },
): { top: number; left: number; maxHeight?: number } {
  const maxHeight = view.height - 2 * gap
  const height = Math.min(size.height, maxHeight)
  const inside = (at: number, length: number, limit: number) =>
    Math.max(gap, Math.min(at, limit - gap - length))
  const x = anchor.left + anchor.width / 2
  const y = anchor.top + anchor.height / 2
  const top = inside(y - height / 2, height, view.height)
  const left = inside(x - size.width / 2, size.width, view.width)
  const right = { left: anchor.right + gap, top }
  const leftSide = { left: anchor.left - gap - size.width, top }
  const below = { left, top: anchor.bottom + gap }
  const above = { left, top: anchor.top - gap - height }
  const sides = x <= view.width / 2 ? [right, leftSide] : [leftSide, right]
  const ends = y <= view.height / 2 ? [below, above] : [above, below]
  // O eixo em que a zona está mais longe do centro vem primeiro.
  const horizontal =
    Math.abs(x - view.width / 2) / view.width >=
    Math.abs(y - view.height / 2) / view.height
  const order = horizontal ? [...sides, ...ends] : [...ends, ...sides]
  const fits = order.find(
    (p) =>
      p.left >= gap &&
      p.top >= gap &&
      p.left + size.width <= view.width - gap &&
      p.top + height <= view.height - gap,
  )
  return {
    ...(fits ?? {
      left: inside(sides[0].left, size.width, view.width),
      top,
    }),
    maxHeight,
  }
}
