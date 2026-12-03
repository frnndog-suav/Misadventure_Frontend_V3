import type { ContentStatus } from '../../api/editor'
import { ApiError } from '../../api/http'

const unavailable = 'Servidor indisponível. Tente novamente.'

/** Erro → texto da área de status (D-01): `message` do §1.4 ou genérico. */
export function errorText(error: Error): string {
  return error instanceof ApiError ? error.message : unavailable
}

/** Endereços do editor (REQ-164). */
export const editorPaths = {
  home: (collectionId?: string | null): string =>
    collectionId
      ? `/lab/editor?colecao=${encodeURIComponent(collectionId)}`
      : '/lab/editor',
  newCollection: '/lab/editor/colecoes/nova',
  collection: (collectionId: string): string =>
    `/lab/editor/colecoes/${encodeURIComponent(collectionId)}`,
  card: (collectionId: string, cardId: string): string =>
    `/lab/editor/colecoes/${encodeURIComponent(collectionId)}/cartas/${encodeURIComponent(cardId)}`,
}

/** Id de rota da carta nova: os ids de carta são `{coleção}.{slug}` e nunca colidem. */
export const newCardId = 'nova'

/** Aviso levado na navegação até a tela de coleções. */
export interface EditorNotice {
  /** Área de status onde ele aparece. */
  area: 'collections' | 'cards'
  text: string
}

/** Lê o aviso do `location.state`, que chega como `unknown`. */
export function noticeFrom(state: unknown): EditorNotice | null {
  if (typeof state !== 'object' || state === null) return null
  const notice: unknown = (state as { notice?: unknown }).notice
  if (typeof notice !== 'object' || notice === null) return null
  const { area, text } = notice as { area?: unknown; text?: unknown }
  if ((area === 'collections' || area === 'cards') && typeof text === 'string')
    return { area, text }
  return null
}

/** Situação da carta no editor (REQ-166, REQ-167). */
export const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>
