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
): { top: number; left: number; maxHeight?: number } {
  const below = anchor.bottom + gap
  const spaceBelow = view.height - below - gap
  const spaceAbove = anchor.top - 2 * gap
  const left = Math.min(
    Math.max(gap, anchor.left),
    Math.max(gap, view.width - size.width - gap),
  )
  if (size.height <= spaceBelow) return { top: below, left }
  if (size.height <= spaceAbove)
    return { top: anchor.top - gap - size.height, left }
  return spaceBelow >= spaceAbove
    ? { top: below, left, maxHeight: Math.max(0, spaceBelow) }
    : { top: gap, left, maxHeight: Math.max(0, spaceAbove) }
}
