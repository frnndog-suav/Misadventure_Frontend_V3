/** Largura do visualizador na tela de coleções (REQ-165, D-81). */
export const viewerWidth = { min: 280, max: 560, initial: 360, step: 16 }

export const layoutStorageKey = 'misadventures.editor.layout'

export function clampViewerWidth(width: number): number {
  return Math.min(viewerWidth.max, Math.max(viewerWidth.min, Math.round(width)))
}

/** Lê a largura guardada; valor ausente ou inválido = padrão (D-81). */
export function readViewerWidth(): number {
  let stored: unknown
  try {
    const raw = localStorage.getItem(layoutStorageKey)
    stored = raw === null ? null : JSON.parse(raw)
  } catch {
    return viewerWidth.initial
  }
  if (typeof stored !== 'object' || stored === null) return viewerWidth.initial
  const width: unknown = (stored as { viewerWidth?: unknown }).viewerWidth
  return typeof width === 'number' && Number.isFinite(width)
    ? clampViewerWidth(width)
    : viewerWidth.initial
}

export function saveViewerWidth(width: number): void {
  try {
    localStorage.setItem(
      layoutStorageKey,
      JSON.stringify({ viewerWidth: clampViewerWidth(width) }),
    )
  } catch {
    // Sem armazenamento, a largura vale só nesta visita.
  }
}
