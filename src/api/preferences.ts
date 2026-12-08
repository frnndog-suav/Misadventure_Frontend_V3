import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'
import { getJson, postForm, requestJson } from './http'

/** Fundo do mapa escolhível (FEAT-39): capa de coleção ou imagem enviada. */
export const mapBackgroundSchema = z.object({
  id: z.string(),
  origin: z.enum(['collectionCover', 'uploaded']),
  /** pt-BR, pronto: nome da coleção ou "Imagem enviada". */
  name: z.string(),
  imageUrl: z.string(),
  /** Reservado para a FEAT-25. */
  ownerId: z.string().nullable().default(null),
})
export type MapBackground = z.infer<typeof mapBackgroundSchema>

/** Preferências do jogador (FEAT-39); a URL do fundo já vem resolvida. */
export const playerPreferencesSchema = z.object({
  /** `null` = padrão. */
  mapBackgroundId: z.string().nullable(),
  /** `null`: o frontend usa o fundo próprio (D-89). */
  mapBackgroundUrl: z.string().nullable(),
})
export type PlayerPreferences = z.infer<typeof playerPreferencesSchema>

const preferencesKey = ['player', 'preferences'] as const
const backgroundsKey = ['player', 'map-backgrounds'] as const

/** GET /player/preferences (REQ-209). */
export function usePlayerPreferences(): UseQueryResult<
  PlayerPreferences,
  Error
> {
  return useQuery({
    queryKey: preferencesKey,
    queryFn: async () =>
      playerPreferencesSchema.parse(await getJson('/player/preferences')),
    retry: false,
  })
}

/** GET /player/map-backgrounds: capas primeiro, depois as enviadas. */
export function useMapBackgrounds(): UseQueryResult<MapBackground[], Error> {
  return useQuery({
    queryKey: backgroundsKey,
    queryFn: async () =>
      z
        .array(mapBackgroundSchema)
        .parse(await getJson('/player/map-backgrounds')),
    retry: false,
  })
}

/** PUT /player/preferences: `null` volta ao padrão. A resposta vira o cache. */
export function useSetMapBackground(): UseMutationResult<
  PlayerPreferences,
  Error,
  string | null
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (mapBackgroundId: string | null) =>
      playerPreferencesSchema.parse(
        await requestJson('PUT', '/player/preferences', { mapBackgroundId }),
      ),
    retry: false,
    onSuccess: (preferences) =>
      queryClient.setQueryData(preferencesKey, preferences),
  })
}

/**
 * POST /player/map-backgrounds (`multipart/form-data`, campo `file`). A
 * imagem recebida entra no fim da lista em cache, como no GET do backend.
 */
export function useUploadMapBackground(): UseMutationResult<
  MapBackground,
  Error,
  File
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return mapBackgroundSchema.parse(
        await postForm('/player/map-backgrounds', form),
      )
    },
    retry: false,
    onSuccess: (background) =>
      queryClient.setQueryData<MapBackground[]>(backgroundsKey, (current) =>
        current === undefined || current.some(({ id }) => id === background.id)
          ? current
          : [...current, background],
      ),
  })
}
