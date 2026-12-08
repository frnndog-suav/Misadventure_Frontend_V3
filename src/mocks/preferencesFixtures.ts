import type { ErrorEnvelope } from '../api/http'
import type { MapBackground, PlayerPreferences } from '../api/preferences'

/**
 * Fixtures da FEAT-39 (CONTRATO v1.77 §3): fundos do mapa e preferências do
 * jogador. Nenhuma regra (Princípio 3).
 */

/** Capa da coleção mais recente: o padrão do mapa. */
export const coverBackgroundFixture: MapBackground = {
  id: 'cover-costa-velha',
  origin: 'collectionCover',
  name: 'Costa Velha',
  imageUrl: '/test-assets/cover-costa-velha.webp',
  ownerId: null,
}

/** GET /player/map-backgrounds sem imagens enviadas: só as capas. */
export const mapBackgroundsFixture: MapBackground[] = [coverBackgroundFixture]

/** POST /player/map-backgrounds (201). */
export const uploadedMapBackgroundFixture: MapBackground = {
  id: 'uploaded-map-1',
  origin: 'uploaded',
  name: 'Imagem enviada',
  imageUrl: '/test-assets/uploaded-map-1.webp',
  ownerId: null,
}

/** GET /player/preferences sem escolha: a capa mais recente, pronta. */
export const preferencesDefaultFixture: PlayerPreferences = {
  mapBackgroundId: null,
  mapBackgroundUrl: coverBackgroundFixture.imageUrl,
}

/** PUT /player/preferences com a imagem enviada. */
export const preferencesUploadedFixture: PlayerPreferences = {
  mapBackgroundId: uploadedMapBackgroundFixture.id,
  mapBackgroundUrl: uploadedMapBackgroundFixture.imageUrl,
}

/** 400 de PUT /player/preferences com id desconhecido. */
export const preferencesInvalidFixture: ErrorEnvelope = {
  error: {
    code: 'PREFERENCES_INVALID',
    message: 'Preferências inválidas.',
    details: {
      fields: [{ field: 'mapBackgroundId', reason: 'unknownMapBackground' }],
    },
  },
}
