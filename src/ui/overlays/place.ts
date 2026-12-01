// Posição das camadas ancoradas (REQ-137).

const gap = 8

/**
 * Posição do popover (REQ-137): abaixo da âncora; sem espaço, acima; nunca
 * por cima dela e sempre dentro da janela.
 */
export function placeBelowOrAbove(
  anchor: DOMRect,
  size: { width: number; height: number },
  view: { width: number; height: number },
): { top: number; left: number } {
  const below = anchor.bottom + gap
  const above = anchor.top - gap - size.height
  const top = below + size.height <= view.height || above < 0 ? below : above
  const left = Math.min(
    Math.max(gap, anchor.left),
    Math.max(gap, view.width - size.width - gap),
  )
  return { top, left }
}
