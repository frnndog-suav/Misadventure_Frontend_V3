import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import {
  libraryAbilitySchema,
  type LibraryAbility,
  type PlayerClass,
  type Rarity,
  type EquipmentSlot,
  type Element,
} from './catalog'
import {
  contentRequest,
  contentStatusSchema,
  editorKey,
  useInvalidateEditor,
} from './editor'

export { libraryAbilitySchema, type LibraryAbility } from './catalog'
const holder = libraryAbilitySchema.shape.holder
export const editorAbilitySchema = z.object({
  ability: libraryAbilitySchema,
  status: contentStatusSchema,
  updatedAt: z.string(),
  usedBy: z.array(
    z.object({
      kind: z.enum(['card', 'blacksmithEnchantment']),
      collectionId: z.string(),
      cardId: z.string(),
      name: z.string(),
      enchantmentId: z.string().optional(),
    }),
  ),
})
export type EditorAbility = z.infer<typeof editorAbilitySchema>
const { id, name, form, element, timing } = libraryAbilitySchema.shape
export const abilityPageSchema = z.object({
  items: z.array(
    z.object({
      id,
      name,
      form,
      element,
      timing,
      holder,
      status: contentStatusSchema,
      usedByCount: z.int().nonnegative(),
    }),
  ),
  total: z.int().nonnegative(),
  page: z.int().positive(),
  pageSize: z.literal([25, 50, 100]),
})
export type AbilityPage = z.infer<typeof abilityPageSchema>
export interface AbilityQuery {
  q?: string
  status?: EditorAbility['status']
  form?: LibraryAbility['form']
  element?: Element | 'none'
  timing?: LibraryAbility['timing']
  holder?: LibraryAbility['holder']
  classId?: PlayerClass
  specialization?: string
  slot?: EquipmentSlot
  tag?: string
  rarity?: Rarity
  inUse?: boolean
  page?: number
  pageSize?: AbilityPage['pageSize']
  fitHolder?: 'player' | 'enemy'
  fitSlot?: EquipmentSlot
  fitTag?: string[]
  fitRarity?: Rarity
  fitClass?: PlayerClass[]
  fitSpecialization?: string[]
}
const base = '/lab/content/abilities'
export function abilityPath(query: AbilityQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined)
      for (const item of Array.isArray(value) ? value : [value])
        params.append(key, String(item))
  }
  return params.size ? base + '?' + params : base
}
const detail = (id: string) => base + '/' + encodeURIComponent(id)
/**
 * `keepPrevious`: a página anterior fica visível enquanto a nova chega (T-425).
 * Só para tabelas: numa busca de escolha, deixaria clicar num resultado antigo.
 */
export function useAbilities(query: AbilityQuery = {}, keepPrevious = false) {
  return useQuery({
    queryKey: [...editorKey, 'abilities', query],
    queryFn: () => contentRequest(abilityPageSchema, 'GET', abilityPath(query)),
    placeholderData: keepPrevious ? keepPreviousData : undefined,
  })
}
export function abilityOptions(id: string) {
  return {
    queryKey: [...editorKey, 'ability', id],
    enabled: !!id,
    queryFn: () => contentRequest(editorAbilitySchema, 'GET', detail(id)),
  }
}
export function useAbility(id: string) {
  return useQuery(abilityOptions(id))
}
type AbilityMutation =
  | { action: 'create'; ability: LibraryAbility }
  | { action: 'update'; id: string; ability: LibraryAbility }
  | { action: 'duplicate' | 'publish' | 'delete'; id: string }
export function mutateAbility(input: AbilityMutation) {
  switch (input.action) {
    case 'create':
      return contentRequest(editorAbilitySchema, 'POST', base, input.ability)
    case 'update':
      return contentRequest(
        editorAbilitySchema,
        'PUT',
        detail(input.id),
        input.ability,
      )
    case 'delete':
      return contentRequest(z.undefined(), 'DELETE', detail(input.id))
    default:
      return contentRequest(
        editorAbilitySchema,
        'POST',
        detail(input.id) + '/' + input.action,
      )
  }
}
export function useAbilityMutation() {
  return useMutation<EditorAbility | undefined, Error, AbilityMutation>({
    mutationFn: mutateAbility,
    onSuccess: useInvalidateEditor(),
  })
}
