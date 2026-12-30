import { libraryAbilitySchema } from './catalog'
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { z } from 'zod'
import {
  avatarOptionSchema,
  cardSchema,
  classDefinitionSchema,
  playerClassSchema,
  type AvatarOption,
  type CardType,
  type PlayerClass,
  type Rarity,
} from './catalog'
import { ApiError, postForm, requestJson } from './http'
import type {
  EnemyCategory,
  EnemyType,
  EquipmentSlot,
  ItemCategory,
  ZoneType,
} from './vocabulary'

/**
 * Editor de conteúdo (CONTRATO §3 FEAT-31, só dev). O backend grava, valida e
 * decide tudo; aqui só se envia o que o autor digitou e se valida o formato da
 * resposta. Os textos dos erros por campo vêm prontos (D-38). Sem retry (D-16).
 */

export const contentStatusSchema = z.enum(['draft', 'published'])
export type ContentStatus = z.infer<typeof contentStatusSchema>

export interface CollectionInput {
  id: string
  name: string
  description: string
  /** FEAT-39: ausente = sem capa. */
  coverAssetId?: string | null
}

export interface CollectionPatch {
  name?: string
  description?: string
  coverAssetId?: string | null
}

const count = z.number().int().min(0)

export const editorCollectionSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  /** FEAT-39: conteúdo antigo chega sem capa. */
  coverAssetId: z.string().nullable().default(null),
  coverImageUrl: z.string().nullable().default(null),
  publishedCount: count,
  draftCount: count,
})
export type EditorCollectionSummary = z.infer<
  typeof editorCollectionSummarySchema
>

export const editorCollectionSchema = editorCollectionSummarySchema.extend({
  cardCounts: z.object({
    zone: count,
    attribute: count,
    equipment: count,
    item: count,
    randomEvent: count,
    combatEvent: count,
    zoneQuest: count.default(0),
    dimension: count,
    mount: count.default(0),
  }) satisfies z.ZodType<Record<CardType, number>>,
  rarityCounts: z.object({
    common: count,
    uncommon: count,
    rare: count,
    epic: count,
    legendary: count,
  }) satisfies z.ZodType<Record<Rarity, number>>,
  tags: z.array(z.string()),
})
export type EditorCollection = z.infer<typeof editorCollectionSchema>

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

/**
 * O `Card` sem `id`, `collectionId` e `imageUrl` (o backend monta), mais o
 * `slug`; `artAssetId` ausente = sem arte (FEAT-35).
 */
export type CardInput = DistributiveOmit<
  z.input<typeof cardSchema>,
  'id' | 'collectionId' | 'artAssetId' | 'imageUrl'
> & {
  slug: string
  artAssetId?: string | null
}

export const editorCardSchema = z.object({
  status: contentStatusSchema,
  card: cardSchema,
})
export type EditorCard = z.infer<typeof editorCardSchema>

export const dimensionValidationSchema = z.object({
  valid: z.boolean(),
  problems: z.array(z.string()),
})
export type DimensionValidation = z.infer<typeof dimensionValidationSchema>

/** Classe no editor (CONTRATO §3 FEAT-06). */
export type ClassInput = Omit<
  z.input<typeof classDefinitionSchema>,
  'collectionId' | 'techniques' | 'lockMinimums'
>

export const editorClassSchema = z.object({
  status: contentStatusSchema,
  classDefinition: classDefinitionSchema,
})
export type EditorClass = z.infer<typeof editorClassSchema>

export const editorClassSummarySchema = z.object({
  playerClass: playerClassSchema,
  name: z.string(),
  status: contentStatusSchema,
})
export type EditorClassSummary = z.infer<typeof editorClassSummarySchema>

const imageContentTypeSchema = z.enum(['image/png', 'image/jpeg', 'image/webp'])

/** FEAT-35: uma imagem guardada pelo backend (`url` pronta, D-79). */
export const assetSchema = z.object({
  id: z.string(),
  url: z.string(),
  contentType: imageContentTypeSchema,
  bytes: count,
  width: count,
  height: count,
  nickname: z.string().nullable().default(null),
  originAlias: z.string().nullable().default(null),
  originId: z.string().nullable().default(null),
})
export type Asset = z.infer<typeof assetSchema>

const linkedAssetSchema = assetSchema.extend({
  linkedCards: z.array(z.object({ cardId: z.string(), name: z.string() })),
})

/** FEAT-35: imagem dentro do arquivo de exportação (conteúdo em base64). */
export const assetFileSchema = z.object({
  id: z.string(),
  contentType: imageContentTypeSchema,
  base64: z.string(),
})
export type AssetFile = z.infer<typeof assetFileSchema>

/** FEAT-35: corpo de POST e PUT /lab/content/avatars. */
export interface AvatarInput {
  id: string
  name: string
  assetId: string
}

export const collectionExportSchema = z.object({
  formatVersion: z.union([z.literal(1), z.literal(2)]),
  collection: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
  }),
  cards: z.array(editorCardSchema),
  abilities: z.array(libraryAbilitySchema).optional(),
  /** Um arquivo sem `classes` é lido como `[]` (D-40). */
  classes: z.array(editorClassSchema).default([]),
  /** Versão 2 (FEAT-35); ausente na versão 1, e vai como veio (D-40). */
  assets: z.array(assetFileSchema).optional(),
})
export type CollectionExport = z.infer<typeof collectionExportSchema>

export const importResultSchema = z.object({
  collectionId: z.string(),
  cardCount: count,
  /** FEAT-06; o export de antes dela não traz (D-40). */
  classCount: count.default(0),
})
export type ImportResult = z.infer<typeof importResultSchema>

export const contentInvalidDetailsSchema = z.object({
  fields: z.array(z.object({ path: z.string(), message: z.string() })),
})
export type ContentInvalidDetails = z.infer<typeof contentInvalidDetailsSchema>

const batchItemSchema = z.object({ index: count, id: z.string().nullable() })
const rejectedBatchItemSchema = batchItemSchema.extend({
  status: z.literal('rejected'),
  error: contentInvalidDetailsSchema.extend({
    code: z.enum([
      'CONTENT_INVALID',
      'CONTENT_ID_TAKEN',
      'CONTENT_WRITE_FAILED',
    ]),
    message: z.string(),
  }),
})

function batchResultSchema<T extends 'accepted' | 'imported'>(status: T) {
  return z.object({
    items: z.array(
      z.union([
        batchItemSchema.extend({ status: z.literal(status) }),
        rejectedBatchItemSchema,
      ]),
    ),
  })
}

const batchPath = '/lab/content/import/batch'
const batchPreviewSchema = batchResultSchema('accepted')
const batchImportSchema = batchResultSchema('imported')
export type BatchPreview = z.infer<typeof batchPreviewSchema>
export type BatchImport = z.infer<typeof batchImportSchema>

/** `CONTENT_INVALID` (400) ou `CONTENT_ID_TAKEN` (409) com `details` validado. */
export class ContentInvalidError extends ApiError {
  readonly fields: ContentInvalidDetails['fields']

  constructor(
    code: 'CONTENT_INVALID' | 'CONTENT_ID_TAKEN',
    message: string,
    details: ContentInvalidDetails,
    receivedDetails: unknown = details,
  ) {
    super(code, message, receivedDetails)
    this.name = 'ContentInvalidError'
    this.fields = details.fields
  }
}

/** Filtros da lista de cartas; o backend filtra (D-39, FEAT-36). */
export interface EditorCardFilters {
  type?: CardType
  status?: ContentStatus
  q?: string
  rarity?: Rarity
  hasArt?: boolean
  zoneType?: ZoneType
  slot?: EquipmentSlot
  itemCategory?: ItemCategory
  enemyType?: EnemyType
  enemyCategory?: EnemyCategory
  classRestriction?: PlayerClass
}

/** Ordem da query (CONTRATO FEAT-36), a mesma de `details.fields`. */
const filterOrder = [
  'type',
  'status',
  'q',
  'rarity',
  'hasArt',
  'zoneType',
  'slot',
  'itemCategory',
  'enemyType',
  'enemyCategory',
  'classRestriction',
] as const satisfies readonly (keyof EditorCardFilters)[]

/** Todas as consultas do editor ficam sob esta chave (mutações invalidam). */
export const editorKey = ['editor'] as const

/** Pedido do editor: erros de campo viram `ContentInvalidError`. */
export function contentRequest<T>(
  schema: z.ZodType<T>,
  method: Parameters<typeof requestJson>[0],
  path: string,
  body?: unknown,
): Promise<T> {
  return readContent(schema, () => requestJson(method, path, body))
}

async function readContent<T>(
  schema: z.ZodType<T>,
  call: () => Promise<unknown>,
): Promise<T> {
  try {
    return schema.parse(await call())
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === 'CONTENT_INVALID' || error.code === 'CONTENT_ID_TAKEN')
    ) {
      const details = contentInvalidDetailsSchema.safeParse(error.details)
      if (!details.success) {
        throw new Error(`${error.code} com details fora do contrato`, {
          cause: error,
        })
      }
      throw new ContentInvalidError(
        error.code,
        error.message,
        details.data,
        error.details,
      )
    }
    throw error
  }
}

const noContent = z.undefined()

function collectionPath(collectionId: string): string {
  return `/lab/content/collections/${encodeURIComponent(collectionId)}`
}

function cardPath(cardId: string): string {
  return `/lab/content/cards/${encodeURIComponent(cardId)}`
}

function classPath(playerClass: PlayerClass): string {
  return `/lab/content/classes/${encodeURIComponent(playerClass)}`
}

export function useInvalidateEditor(): () => Promise<void> {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: editorKey }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
    ]).then(() => undefined)
}

// Coleções

export function useEditorCollections(
  enabled = true,
): UseQueryResult<EditorCollectionSummary[], Error> {
  return useQuery({
    queryKey: [...editorKey, 'collections'],
    enabled,
    queryFn: () =>
      contentRequest(
        z.array(editorCollectionSummarySchema),
        'GET',
        '/lab/content/collections',
      ),
    retry: false,
  })
}

/** `null`: nenhuma coleção escolhida, a consulta fica parada. */
export function useEditorCollection(
  collectionId: string | null,
): UseQueryResult<EditorCollection, Error> {
  return useQuery({
    queryKey: [...editorKey, 'collection', collectionId],
    queryFn: () =>
      contentRequest(
        editorCollectionSchema,
        'GET',
        collectionPath(collectionId ?? ''),
      ),
    enabled: collectionId !== null,
    retry: false,
  })
}

export function useCreateCollection(): UseMutationResult<
  EditorCollection,
  Error,
  CollectionInput
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Coleção criada.' } },
    mutationFn: (input: CollectionInput) =>
      contentRequest(
        editorCollectionSchema,
        'POST',
        '/lab/content/collections',
        input,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useUpdateCollection(): UseMutationResult<
  EditorCollection,
  Error,
  { collectionId: string; patch: CollectionPatch }
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Coleção salva.' } },
    mutationFn: ({ collectionId, patch }) =>
      contentRequest(
        editorCollectionSchema,
        'PATCH',
        collectionPath(collectionId),
        patch,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useDeleteCollection(): UseMutationResult<void, Error, string> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Coleção excluída.' } },
    mutationFn: (collectionId: string) =>
      contentRequest(noContent, 'DELETE', collectionPath(collectionId)),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useValidateDimension(): UseMutationResult<
  DimensionValidation,
  Error,
  string
> {
  return useMutation({
    meta: {
      labToast: {
        success: 'A coleção forma uma dimensão válida.',
        warningDetail: (data) =>
          dimensionValidationSchema.safeParse(data).data?.problems.join(' '),
        warning: (data) =>
          typeof data === 'object' &&
          data !== null &&
          'valid' in data &&
          data.valid === false
            ? 'A coleção não forma uma dimensão válida.'
            : undefined,
      },
    },
    mutationFn: (collectionId: string) =>
      contentRequest(
        dimensionValidationSchema,
        'POST',
        `${collectionPath(collectionId)}/validate-dimension`,
      ),
    retry: false,
  })
}

/** Exportar é disparado por clique, por isso é mutação (sem cache). */
export function useExportCollection(): UseMutationResult<
  CollectionExport,
  Error,
  string
> {
  return useMutation({
    meta: { labToast: { success: 'Coleção exportada.' } },
    mutationFn: (collectionId: string) =>
      contentRequest(
        collectionExportSchema,
        'GET',
        `${collectionPath(collectionId)}/export`,
      ),
    retry: false,
  })
}

/** O conteúdo do arquivo vai como está; o backend valida (REQ-26). */
export function useImportCollection(): UseMutationResult<
  ImportResult,
  Error,
  { content: unknown; replace: boolean }
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Coleção importada.' } },
    mutationFn: ({ content, replace }) =>
      contentRequest(
        importResultSchema,
        'POST',
        replace ? '/lab/content/import?replace=true' : '/lab/content/import',
        content,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

// Importação em lote (FEAT-37)

export function useValidateImportBatch() {
  return useMutation({
    meta: { labToast: {} },
    mutationFn: (content: unknown) =>
      contentRequest(
        batchPreviewSchema,
        'POST',
        `${batchPath}/validate`,
        content,
      ),
    retry: false,
  })
}

export function useImportBatch() {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: {} },
    mutationFn: (content: unknown) =>
      contentRequest(batchImportSchema, 'POST', batchPath, content),
    retry: false,
    onSuccess: invalidate,
  })
}

// Cartas

export function useEditorCards(
  collectionId: string,
  filters: EditorCardFilters,
  enabled = true,
): UseQueryResult<EditorCard[], Error> {
  return useQuery({ ...editorCardsQuery(collectionId, filters), enabled })
}

export function useEditorCardsByCollection(
  requests: { collectionId: string; type: CardType }[],
) {
  return useQueries({
    queries: requests.map(({ collectionId, type }) => ({
      ...editorCardsQuery(collectionId, { type }),
      select: (cards: EditorCard[]) =>
        cards.filter(({ card }) => card.type === type),
    })),
  })
}

function editorCardsQuery(collectionId: string, filters: EditorCardFilters) {
  const params = new URLSearchParams()
  for (const key of filterOrder) {
    const value = filters[key]
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  const query = params.size === 0 ? '' : `?${params.toString()}`
  return {
    queryKey: [...editorKey, 'cards', collectionId, query],
    queryFn: () =>
      contentRequest(
        z.array(editorCardSchema),
        'GET',
        `${collectionPath(collectionId)}/cards${query}`,
      ),
    retry: false as const,
  }
}

export function useEditorCard(
  cardId: string,
): UseQueryResult<EditorCard, Error> {
  return useQuery({
    queryKey: [...editorKey, 'card', cardId],
    queryFn: () => contentRequest(editorCardSchema, 'GET', cardPath(cardId)),
    retry: false,
  })
}

export function useCreateCard(): UseMutationResult<
  EditorCard,
  Error,
  { collectionId: string; input: CardInput }
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Rascunho salvo.' } },
    mutationFn: ({ collectionId, input }) => createCard(collectionId, input),
    retry: false,
    onSuccess: invalidate,
  })
}

/** Substitui a carta inteira; outro `slug` num rascunho a renomeia. */
export function useSaveCard(
  newDraft = false,
): UseMutationResult<EditorCard, Error, { cardId: string; input: CardInput }> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: {
      labToast: { success: newDraft ? 'Rascunho salvo.' : 'Carta salva.' },
    },
    mutationFn: ({ cardId, input }) => saveCard(cardId, input),
    retry: false,
    onSuccess: invalidate,
  })
}

export function usePublishCard(): UseMutationResult<EditorCard, Error, string> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Carta publicada.' } },
    mutationFn: publishCard,
    retry: false,
    onSuccess: invalidate,
  })
}

function references<T extends { abilityIds?: string[] }>(source: T) {
  return {
    ...source,
    abilities: undefined,
    abilityIds: source.abilityIds ?? [],
  }
}
function cardPayload(input: CardInput) {
  if (input.type === 'dimension' && input.completion?.finalBoss) {
    const boss = input.completion.finalBoss
    return {
      ...input,
      completion: {
        ...input.completion,
        finalBoss: { ...boss, enemies: boss.enemies.map(references) },
      },
    }
  }
  if (input.type === 'zoneQuest')
    return {
      ...input,
      stages: input.stages.map((stage) =>
        stage.type === 'combatEvent'
          ? {
              ...stage,
              combat: {
                ...stage.combat,
                enemies: stage.combat.enemies.map(references),
              },
            }
          : stage,
      ),
    }
  if (input.type === 'equipment' || input.type === 'mount')
    return references(input)
  if (input.type === 'combatEvent')
    return {
      ...input,
      enemies: input.enemies.map(references),
    }
  if (input.type === 'zone' && input.blacksmith)
    return {
      ...input,
      blacksmith: {
        enchantments: input.blacksmith.enchantments.map((e) =>
          e.kind === 'effect' ? { ...e, abilities: undefined } : e,
        ),
      },
    }
  return input
}
function createCard(
  collectionId: string,
  input: CardInput,
): Promise<EditorCard> {
  return contentRequest(
    editorCardSchema,
    'POST',
    `${collectionPath(collectionId)}/cards`,
    cardPayload(input),
  )
}

function saveCard(cardId: string, input: CardInput): Promise<EditorCard> {
  return contentRequest(
    editorCardSchema,
    'PUT',
    cardPath(cardId),
    cardPayload(input),
  )
}

function publishCard(cardId: string): Promise<EditorCard> {
  return contentRequest(editorCardSchema, 'POST', `${cardPath(cardId)}/publish`)
}

export function usePublishNewCard() {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Carta publicada.' } },
    mutationFn: async ({
      collectionId,
      cardId,
      input,
      onDraft,
    }: {
      collectionId: string
      cardId: string | null
      input: CardInput | null
      onDraft: (draft: EditorCard) => void
    }) => {
      if (input === null && cardId !== null) return publishCard(cardId)
      if (input === null) throw new Error('Dados da nova carta ausentes.')
      const draft =
        cardId === null
          ? await createCard(collectionId, input)
          : await saveCard(cardId, input)
      onDraft(draft)
      return publishCard(draft.card.id)
    },
    retry: false,
    onSettled: invalidate,
  })
}

export function useDuplicateCard(): UseMutationResult<
  EditorCard,
  Error,
  string
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Cópia criada.' } },
    mutationFn: (cardId: string) =>
      contentRequest(editorCardSchema, 'POST', `${cardPath(cardId)}/duplicate`),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useDeleteCard(): UseMutationResult<void, Error, string> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Carta excluída.' } },
    mutationFn: (cardId: string) =>
      contentRequest(noContent, 'DELETE', cardPath(cardId)),
    retry: false,
    onSuccess: invalidate,
  })
}

// Classes (CONTRATO §3 FEAT-06). `CLASS_NOT_FOUND` e `CONTENT_REFERENCED`
// chegam como `ApiError` com a `message` pronta.

export function useEditorClasses(
  collectionId: string,
): UseQueryResult<EditorClassSummary[], Error> {
  return useQuery(editorClassesOptions(collectionId))
}
export function editorClassesOptions(collectionId: string) {
  return {
    queryKey: [...editorKey, 'classes', collectionId],
    queryFn: () =>
      contentRequest(
        z.array(editorClassSummarySchema),
        'GET',
        `${collectionPath(collectionId)}/classes`,
      ),
    retry: false,
  }
}

export function useEditorClass(
  playerClass: PlayerClass,
): UseQueryResult<EditorClass, Error> {
  return useQuery(editorClassOptions(playerClass))
}
export function editorClassOptions(playerClass: PlayerClass) {
  return {
    queryKey: [...editorKey, 'class', playerClass],
    queryFn: () =>
      contentRequest(editorClassSchema, 'GET', classPath(playerClass)),
    retry: false,
  }
}

export function useCreateClass(): UseMutationResult<
  EditorClass,
  Error,
  { collectionId: string; input: ClassInput }
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Classe salva.' } },
    mutationFn: ({ collectionId, input }) =>
      contentRequest(
        editorClassSchema,
        'POST',
        `${collectionPath(collectionId)}/classes`,
        input,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

/** Substitui a classe inteira; outro `playerClass` num rascunho a renomeia. */
export function useSaveClass(): UseMutationResult<
  EditorClass,
  Error,
  { playerClass: PlayerClass; input: ClassInput }
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Classe salva.' } },
    mutationFn: ({ playerClass, input }) =>
      contentRequest(editorClassSchema, 'PUT', classPath(playerClass), input),
    retry: false,
    onSuccess: invalidate,
  })
}

export function usePublishClass(): UseMutationResult<
  EditorClass,
  Error,
  PlayerClass
> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Classe publicada.' } },
    mutationFn: (playerClass: PlayerClass) =>
      contentRequest(
        editorClassSchema,
        'POST',
        `${classPath(playerClass)}/publish`,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useDeleteClass(): UseMutationResult<void, Error, PlayerClass> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Classe excluída.' } },
    mutationFn: (playerClass: PlayerClass) =>
      contentRequest(noContent, 'DELETE', classPath(playerClass)),
    retry: false,
    onSuccess: invalidate,
  })
}

// Imagens (CONTRATO §3 FEAT-35). `ASSET_*`, `CONTENT_REFERENCED`,
// `CONTENT_IN_USE` e `IMPORT_TOO_LARGE` chegam como `ApiError` com a
// `message` pronta.

export function useEditorAssets(
  enabled = true,
): UseQueryResult<Asset[], Error> {
  return useQuery({
    queryKey: [...editorKey, 'assets'],
    enabled,
    queryFn: () =>
      contentRequest(z.array(assetSchema), 'GET', '/lab/content/assets'),
    retry: false,
  })
}

export function useEditorLinkedAssets() {
  return useQuery({
    queryKey: [...editorKey, 'assets', 'linkedCards'],
    queryFn: () =>
      contentRequest(
        z.array(linkedAssetSchema),
        'GET',
        '/lab/content/assets?include=linkedCards',
      ),
    retry: false,
  })
}

export function useRenameAsset() {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Nome da imagem salvo.' } },
    mutationFn: ({
      assetId,
      nickname,
    }: {
      assetId: string
      nickname: string | null
    }) =>
      contentRequest(
        assetSchema,
        'PATCH',
        `/lab/content/assets/${encodeURIComponent(assetId)}`,
        { nickname },
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

type AssetUpload = File | { file: File; origin: { alias: string; id: string } }

/** Envia o arquivo e, quando completo, o par de origem (REQ-241). */
export function useUploadAsset(): UseMutationResult<Asset, Error, AssetUpload> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Imagem enviada.' } },
    mutationFn: (input: AssetUpload) => {
      const form = new FormData()
      if (input instanceof File) {
        form.append('file', input)
      } else {
        form.append('file', input.file)
        const alias = input.origin.alias.trim()
        const id = input.origin.id.trim()
        if (alias && id) {
          form.append('originAlias', alias)
          form.append('originId', id)
        }
      }
      return readContent(assetSchema, () =>
        postForm('/lab/content/assets', form),
      )
    },
    retry: false,
    onSuccess: invalidate,
  })
}

export function useDeleteAsset(): UseMutationResult<void, Error, string> {
  const invalidate = useInvalidateEditor()
  return useMutation({
    meta: { labToast: { success: 'Imagem excluída.' } },
    mutationFn: (assetId: string) =>
      contentRequest(
        noContent,
        'DELETE',
        `/lab/content/assets/${encodeURIComponent(assetId)}`,
      ),
    retry: false,
    onSuccess: invalidate,
  })
}

// Avatares (CONTRATO §3 FEAT-35): a galeria do editor é a mesma de
// `GET /catalog/avatars`, então as mutações invalidam as duas consultas.

function avatarPath(avatarId: string): string {
  return `/lab/content/avatars/${encodeURIComponent(avatarId)}`
}

function useInvalidateAvatars(): () => Promise<unknown> {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: editorKey }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
    ])
}

export function useEditorAvatars(): UseQueryResult<AvatarOption[], Error> {
  return useQuery({
    queryKey: [...editorKey, 'avatars'],
    queryFn: () =>
      contentRequest(
        z.array(avatarOptionSchema),
        'GET',
        '/lab/content/avatars',
      ),
    retry: false,
  })
}

export function useCreateAvatar(): UseMutationResult<
  AvatarOption,
  Error,
  AvatarInput
> {
  const invalidate = useInvalidateAvatars()
  return useMutation({
    meta: { labToast: { success: 'Avatar criado.' } },
    mutationFn: (input: AvatarInput) =>
      contentRequest(avatarOptionSchema, 'POST', '/lab/content/avatars', input),
    retry: false,
    onSuccess: invalidate,
  })
}

/** Um `id` diferente do da rota renomeia o avatar (o backend decide). */
export function useSaveAvatar(): UseMutationResult<
  AvatarOption,
  Error,
  { avatarId: string; input: AvatarInput }
> {
  const invalidate = useInvalidateAvatars()
  return useMutation({
    meta: { labToast: { success: 'Avatar salvo.' } },
    mutationFn: ({ avatarId, input }) =>
      contentRequest(avatarOptionSchema, 'PUT', avatarPath(avatarId), input),
    retry: false,
    onSuccess: invalidate,
  })
}

export function useDeleteAvatar(): UseMutationResult<void, Error, string> {
  const invalidate = useInvalidateAvatars()
  return useMutation({
    meta: { labToast: { success: 'Avatar excluído.' } },
    mutationFn: (avatarId: string) =>
      contentRequest(noContent, 'DELETE', avatarPath(avatarId)),
    retry: false,
    onSuccess: invalidate,
  })
}
