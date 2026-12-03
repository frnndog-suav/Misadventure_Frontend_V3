import { cardTypeLabels, rarityLabels } from '../../ui/labels'

/** Arranjo da mesa de cartas, por coleção, neste navegador (REQ-166, D-81). */

export type Point = { x: number; y: number }

export type TableState = {
  /** Posição de cada carta, por id, em px do mundo (zoom 100%). */
  positions: Record<string, Point>
  pan: Point
  /** Zoom em %. */
  zoom: number
}

/** Tamanho reduzido fixo da carta na mesa (zoom 100%) e espaço da grade. */
export const cardSize = { width: 176, height: 264, gap: 16, scale: 0.5 }

export const zoomLimits = { min: 25, max: 200, step: 10 }

export const defaultTableState: TableState = {
  positions: {},
  pan: { x: 0, y: 0 },
  zoom: 100,
}

export type TableOrganization = 'grid' | 'type' | 'rarity'
export type StackLabel = { text: string; x: number }

type LayoutCard = {
  id: string
  type: keyof typeof cardTypeLabels
  rarity?: keyof typeof rarityLabels | null
}

const stackLabelHeight = 24
const stackOffset = { x: 16, y: 32 }
const stackGap = 48

function fitZoom(fits: (scale: number) => boolean): number {
  for (let zoom = 100; zoom > zoomLimits.min; zoom -= zoomLimits.step)
    if (fits(zoom / 100)) return zoom
  return zoomLimits.min
}

/** Organiza as cartas visíveis e mede o arranjo no espaço da mesa (REQ-172). */
export function organizeTable(
  cards: readonly LayoutCard[],
  mode: TableOrganization,
  area: Point,
): { state: TableState; labels: StackLabel[] } {
  const { width, height, gap } = cardSize
  const pan = defaultTableState.pan
  if (mode === 'grid') {
    const columnsAt = (scale: number) =>
      Math.floor((area.x / scale + gap) / (width + gap))
    const zoom = fitZoom((scale) => {
      const columns = columnsAt(scale)
      const rows = Math.ceil(cards.length / columns)
      return columns > 0 && (rows * (height + gap) - gap) * scale <= area.y
    })
    const positions = placeCards(
      cards.map(({ id }) => id),
      {},
      columnsAt(zoom / 100),
    )
    return { state: { positions, zoom, pan }, labels: [] }
  }

  const groups = new Map<string, string[]>()
  for (const card of cards) {
    const key = card[mode] ?? ''
    const ids = groups.get(key) ?? []
    ids.push(card.id)
    groups.set(key, ids)
  }

  const names =
    mode === 'type' ? cardTypeLabels : { ...rarityLabels, '': 'Sem raridade' }
  const labels: StackLabel[] = []
  const positions: Record<string, Point> = {}
  let x = 0
  let totalHeight = 0
  for (const [key, name] of Object.entries(names)) {
    const ids = groups.get(key)
    if (ids === undefined) continue
    labels.push({ text: `${name} (${ids.length})`, x })
    ids.forEach((id, index) => {
      positions[id] = {
        x: x + index * stackOffset.x,
        y: stackLabelHeight + index * stackOffset.y,
      }
    })
    const offsets = ids.length - 1
    x += width + offsets * stackOffset.x + stackGap
    totalHeight = Math.max(
      totalHeight,
      stackLabelHeight + offsets * stackOffset.y + height,
    )
  }
  const totalWidth = Math.max(0, x - stackGap)
  const zoom = fitZoom(
    (scale) => totalWidth * scale <= area.x && totalHeight * scale <= area.y,
  )
  return { state: { positions, zoom, pan }, labels }
}

export function tableStorageKey(collectionId: string): string {
  return `misadventures.editor.table.${collectionId}`
}

function clampZoom(zoom: number): number {
  return Math.min(zoomLimits.max, Math.max(zoomLimits.min, Math.round(zoom)))
}

/** Próximo passo de 10% (para cima ou para baixo), dentro dos limites. */
export function zoomStep(zoom: number, direction: 1 | -1): number {
  const { step } = zoomLimits
  const next =
    direction === 1
      ? Math.floor(zoom / step) * step + step
      : Math.ceil(zoom / step) * step - step
  return clampZoom(next)
}

/** Deslocamento que mantém fixo o ponto da tela `at` ao trocar o zoom. */
export function zoomAround(
  pan: Point,
  from: number,
  to: number,
  at: Point,
): Point {
  const ratio = to / from
  return { x: at.x - (at.x - pan.x) * ratio, y: at.y - (at.y - pan.y) * ratio }
}

/**
 * Cartas sem posição entram na primeira vaga livre da grade, da esquerda
 * para a direita e de cima para baixo, na ordem recebida.
 */
export function placeCards(
  ids: readonly string[],
  stored: Readonly<Record<string, Point>>,
  columns: number,
): Record<string, Point> {
  const cellX = cardSize.width + cardSize.gap
  const cellY = cardSize.height + cardSize.gap
  const cols = Math.max(1, Math.floor(columns))
  const placed: Record<string, Point> = {}
  const taken = new Set<string>()
  for (const id of ids) {
    const point = stored[id]
    if (point === undefined) continue
    placed[id] = point
    taken.add(`${point.x},${point.y}`)
  }
  let slot = 0
  for (const id of ids) {
    if (placed[id] !== undefined) continue
    let point: Point
    do {
      point = { x: (slot % cols) * cellX, y: Math.floor(slot / cols) * cellY }
      slot += 1
    } while (taken.has(`${point.x},${point.y}`))
    taken.add(`${point.x},${point.y}`)
    placed[id] = point
  }
  return placed
}

function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) return false
  const { x, y } = value as { x?: unknown; y?: unknown }
  return (
    typeof x === 'number' &&
    Number.isFinite(x) &&
    typeof y === 'number' &&
    Number.isFinite(y)
  )
}

/** Lê o arranjo guardado; valor ausente ou inválido = padrão (D-81). */
export function readTableState(collectionId: string): TableState {
  let stored: unknown
  try {
    const raw = localStorage.getItem(tableStorageKey(collectionId))
    stored = raw === null ? null : JSON.parse(raw)
  } catch {
    return defaultTableState
  }
  if (typeof stored !== 'object' || stored === null) return defaultTableState
  const { positions, pan, zoom } = stored as {
    positions?: unknown
    pan?: unknown
    zoom?: unknown
  }
  const valid: Record<string, Point> = {}
  if (typeof positions === 'object' && positions !== null)
    for (const [id, point] of Object.entries(positions))
      if (isPoint(point)) valid[id] = { x: point.x, y: point.y }
  return {
    positions: valid,
    pan: isPoint(pan) ? { x: pan.x, y: pan.y } : defaultTableState.pan,
    zoom:
      typeof zoom === 'number' && Number.isFinite(zoom)
        ? clampZoom(zoom)
        : defaultTableState.zoom,
  }
}

export function saveTableState(collectionId: string, state: TableState): void {
  try {
    localStorage.setItem(tableStorageKey(collectionId), JSON.stringify(state))
  } catch {
    // Sem armazenamento, o arranjo vale só nesta visita.
  }
}
