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
/** Situação da carta no editor (REQ-166, REQ-167). */
export const statusLabels = {
  draft: 'Rascunho',
  published: 'Publicada',
} satisfies Record<ContentStatus, string>
