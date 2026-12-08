import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'
import { avatarOptionSchema, type AvatarOption } from './catalog'
import { postForm, requestJson } from './http'
import { attributeSchema, type PlayerClass } from './vocabulary'

/** Uma linha da build do Novo jogo (FEAT-39): carta e cópias. */
export interface BuildEntry {
  cardId: string
  copies: number
}

/**
 * POST /catalog/classes/:playerClass/build-check (FEAT-39): resposta pronta,
 * o frontend não confere trava nem mínimo (D-90).
 */
export const buildCheckSchema = z.object({
  buildSize: z.number().int(),
  minDeckSize: z.number().int(),
  deckLockMet: z.boolean(),
  lockMinimums: z.partialRecord(attributeSchema, z.number().int()),
  issues: z.array(
    z.object({
      reason: z.enum([
        'deckTooSmall',
        'deckLockNotMet',
        'notStandardBasic',
        'unknownCard',
      ]),
      message: z.string(),
      cardId: z.string().optional(),
    }),
  ),
  standardBasics: z.partialRecord(attributeSchema, z.string()),
})
export type BuildCheck = z.infer<typeof buildCheckSchema>

/** Entradas com 0 cópias saem do pedido (o backend as ignora). */
function sent(build: readonly BuildEntry[]): BuildEntry[] {
  return build.filter((entry) => entry.copies > 0)
}

/**
 * Conferência da build da classe; `null`: consulta parada. Mantém a resposta
 * anterior enquanto a nova chega, para a tela não piscar a cada clique.
 */
export function useBuildCheck(
  playerClass: PlayerClass | null,
  build: readonly BuildEntry[],
): UseQueryResult<BuildCheck, Error> {
  const body = sent(build)
  return useQuery({
    queryKey: ['catalog', 'build-check', playerClass, body],
    queryFn: async () =>
      buildCheckSchema.parse(
        await requestJson(
          'POST',
          `/catalog/classes/${encodeURIComponent(playerClass ?? '')}/build-check`,
          { build: body },
        ),
      ),
    enabled: playerClass !== null,
    placeholderData: keepPreviousData,
    retry: false,
  })
}

/**
 * POST /player/avatars (`multipart/form-data`, campo `file`). O avatar
 * recebido entra no fim da galeria em cache, como no GET do backend.
 */
export function useUploadAvatar(): UseMutationResult<
  AvatarOption,
  Error,
  File
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return avatarOptionSchema.parse(await postForm('/player/avatars', form))
    },
    retry: false,
    onSuccess: (avatar) =>
      queryClient.setQueryData<AvatarOption[]>(
        ['catalog', 'avatars'],
        (current) =>
          current === undefined || current.some(({ id }) => id === avatar.id)
            ? current
            : [...current, avatar],
      ),
  })
}
