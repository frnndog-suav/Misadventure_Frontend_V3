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
