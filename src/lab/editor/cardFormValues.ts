import { z } from 'zod'
import {
  effectSchema,
  zoneEffectSchema,
  type Effect,
  type ZoneEffect,
} from '../../api/effects'
import {
  abilitySchema,
  type executableAbilitySchema,
  attributeArtOf,
  attributeSchema,
  cardSchema,
  enemyBehaviorSchema,
  enemyCategorySchema,
  equipmentSlotSchema,
  itemCategorySchema,
  modifierSchema,
  raritySchema,
  zoneTypeSchema,
  zoneQuestCardSchema,
  type Ability,
  type CombatEventCard,
  type DimensionCompletion,
  type Attribute,
  type AttributeCard,
  type Card,
  type Element,
  type Enemy,
  type EnemyBehavior,
  type EnemyCategory,
  type EnemyType,
  type EquipmentSlot,
  type ItemCategory,
  type Modifier,
  type PlayerClass,
  type SpecializationRef,
  type Rarity,
  type ZoneAction,
  type BlacksmithEnchantment,
  type MaterialRequirement,
  type Direction,
  type ZoneCard,
  type ZoneType,
} from '../../api/catalog'

/** Ordem fixa dos lados no contrato (CONTRATO, aditivo T-228). */
export const allDirections: readonly Direction[] = [
  'north',
  'east',
  'south',
  'west',
]

import type { CardInput } from '../../api/editor'
import {
  eventOutcomeSchema,
  randomEventRulesSchema,
} from '../../api/randomEvents'
import {
  enemyTypeLabels,
  playerClassLabels,
  zoneActionLabels,
} from '../../ui/labels'

/**
 * Valores do formulário de carta (REQ-21, D-43). Números ficam como texto e
 * seleções podem estar vazias (`''`) até o autor escolher; `toInput` só
 * confere formato (número, texto obrigatório, seleção feita), nunca regra.
 */

export const effectPartLabels = {
  trigger: 'Gatilho',
  cost: 'Custo',
  activation: 'Ativação',
  duration: 'Duração',
} as const

export const effectParts = Object.keys(
  effectPartLabels,
) as (keyof typeof effectPartLabels)[]

export type EffectForm = Record<keyof typeof effectPartLabels, string> & {
  text: string
  mark: Effect['mark']
  polarity: ZoneEffect['polarity']
  /** FEAT-60: preservado; só muda pelo JSON (D-210). */
  limit?: Effect['limit']
}

export function effectToForm(effect: Effect | ZoneEffect): EffectForm {
  return {
    text: effect.text,
    trigger: JSON.stringify(effect.trigger),
    cost: JSON.stringify(effect.cost),
    activation: JSON.stringify(effect.activation),
    duration: JSON.stringify(effect.duration),
    mark: 'mark' in effect ? effect.mark : null,
    polarity: 'polarity' in effect ? effect.polarity : 'positive',
    ...(effect.limit && { limit: effect.limit }),
  }
}

export function emptyEffect(): EffectForm {
  return effectToForm({
    text: '',
    trigger: null,
    cost: [],
    activation: [],
    duration: { kind: 'immediate' },
    mark: null,
  })
}

export function parseEffectPart(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function toEffects<T>(
  forms: EffectForm[],
  schema: z.ZodType<T>,
): T[] | undefined {
  if (!forms.every((effect) => filled(effect.text))) return undefined
  return z.array(schema).safeParse(
    forms.map((effect) => ({
      ...effect,
      trigger: parseEffectPart(effect.trigger),
      cost: parseEffectPart(effect.cost),
      activation: parseEffectPart(effect.activation),
      duration: parseEffectPart(effect.duration),
    })),
  ).data
}
type AttributeKind = AttributeCard['attributeKind']

export interface ZoneForm {
  type: 'zone'
  slug: string
  title: string
  zoneType: ZoneType | ''
  location: string
  connectionArrows: string
  /** `''` = "Não se aplica" (`null`, REQ-31). */
  arrowLayout: NonNullable<ZoneCard['arrowLayout']> | ''
  /** Lados marcados, na ordem norte, leste, sul, oeste (T-228). */
  arrowSides: Direction[]
  questDeck?: string[]
  zoneActions: ZoneAction[]
  effects: EffectForm[]
  /** Configuração de Mercado enquanto visitMarket está ativa (REQ-193). */
  marketStock: string[]
  marketSingles: boolean
  /** FEAT-18 (REQ-83): Estábulo, ids das montarias na ordem da lista. */
  marketMounts: string[]
  /** Configuração de Ferreiro enquanto visitBlacksmith está ativa (REQ-193). */
  blacksmithEnchantments: EnchantmentForm[]
}

/** FEAT-17 (REQ-78): material (id em texto, quantidade em texto até conferir o formato). */
export interface MaterialForm {
  cardId: string
  quantity: string
}

function materialToForm({
  cardId,
  quantity,
}: MaterialRequirement): MaterialForm {
  return { cardId, quantity: String(quantity) }
}

/** Materiais no formato do contrato, ou `null` se falta id ou a quantidade não é número. */
function toMaterials(forms: MaterialForm[]): MaterialRequirement[] | null {
  const materials: MaterialRequirement[] = []
  for (const { cardId, quantity } of forms) {
    const amount = parseNumber(quantity)
    if (!filled(cardId) || amount === null) return null
    materials.push({ cardId, quantity: amount })
  }
  return materials
}

/** FEAT-17 (REQ-78): slot de encantamento; `''` = tipo ainda não escolhido. */
export interface SlotForm {
  kind: BlacksmithEnchantment['kind'] | ''
  minRefinement: string
}

/** FEAT-17 (REQ-78): encantamento do ferreiro; o que não é do `kind` atual fica guardado. */
export interface EnchantmentForm {
  id: string
  name: string
  kind: BlacksmithEnchantment['kind']
  abilityId?: string
  element: Element | ''
  bonusPercent: string
  effects: EffectForm[]
  materials: MaterialForm[]
}

export function emptyEnchantment(): EnchantmentForm {
  return {
    id: '',
    name: '',
    kind: 'element',
    element: '',
    bonusPercent: '',
    effects: [],
    materials: [],
  }
}

function enchantmentToForm(e: BlacksmithEnchantment): EnchantmentForm {
  const base = {
    ...emptyEnchantment(),
    id: e.id,
    name: e.name,
    materials: e.materials.map(materialToForm),
  }
  if (e.kind === 'ability')
    return { ...base, kind: e.kind, abilityId: e.abilityId }
  return e.kind === 'element'
    ? {
        ...base,
        element: e.element,
        bonusPercent: String(e.bonusPercent),
      }
    : {
        ...base,
        kind: 'effect',
        effects: e.effects.map(effectToForm),
      }
}

function toEnchantments(
  forms: EnchantmentForm[],
): BlacksmithEnchantment[] | null {
  const enchantments: BlacksmithEnchantment[] = []
  for (const form of forms) {
    const materials = toMaterials(form.materials)
    if (!filled(form.id) || !filled(form.name) || materials === null)
      return null
    const base = { id: form.id, name: form.name, materials }
    if (form.kind === 'ability') {
      if (!form.abilityId) return null
      enchantments.push({ ...base, kind: 'ability', abilityId: form.abilityId })
    } else if (form.kind === 'element') {
      const bonusPercent = parseNumber(form.bonusPercent)
      if (form.element === '' || bonusPercent === null) return null
      enchantments.push({
        ...base,
        kind: 'element',
        element: form.element,
        bonusPercent,
      })
    } else {
      const effects = toEffects(form.effects, effectSchema)
      if (effects === undefined) return null
      enchantments.push({ ...base, kind: 'effect', effects, abilities: [] })
    }
  }
  return enchantments
}

export interface AttributeForm {
  type: 'attribute'
  slug: string
  name: string
  flavorText: string
  rarity: Rarity | ''
  attributeKind: AttributeKind | ''
  attributeArt: 'standard' | 'exclusive'
  attributes: (Attribute | '')[]
  effects: EffectForm[]
  /** FEAT-16 (REQ-72). */
  priceMultiplier: string
}

export interface EquipmentForm {
  type: 'equipment'
  slug: string
  name: string
  flavorText: string
  rarity: Rarity | ''
  slot: EquipmentSlot | ''
  tags: string[]
  modifiers: { modifier: Modifier | ''; value: string }[]
  peakRequirement: string
  classRestriction: PlayerClass[]
  specializationRestriction: SpecializationRef[]
  blocksShield: boolean
  abilityIds: string[]
  abilities: AbilityForm[]
  effects: EffectForm[]
  /** Desligado = não refinável; o que foi digitado fica guardado. */
  refinement: {
    enabled: boolean
    maxLevel: string
    /** FEAT-17 (REQ-78): materiais de cada tentativa. */
    materials: MaterialForm[]
  }
  /** Desligado = não encantável. FEAT-17 (REQ-78): ligado, a lista de slots. */
  enchantment: { enabled: boolean; slots: SlotForm[] }
  priceMultiplier: string
  /** FEAT-32: vazio = `null`. */
  scavengeTool: string
}

export interface ItemForm {
  type: 'item'
  slug: string
  name: string
  flavorText: string
  rarity: Rarity | ''
  completionItem: boolean
  itemCategory: ItemCategory | ''
  tags: string[]
  effects: EffectForm[]
  /** FEAT-32: vazio = `null`. */
  toolKind: string
  /** FEAT-60 (REQ-372). */
  breakOnScavenge: boolean
  scavengeZoneTypes: ZoneType[]
  /** FEAT-32: vazio = `null`. */
  scavengeTool: string
  /** FEAT-16 (REQ-72). */
  priceMultiplier: string
  /** Vazio = `null`. */
  stockPrice: string
  stockQuantity: string
  /** Vazio = `null` ("Nenhuma"). */
  boosterCollectionId: string
  /** FEAT-17 (REQ-78): desligada = `recipe: null`; o que foi digitado fica guardado. */
  recipeEnabled: boolean
  recipeEquipmentId: string
  recipeMaterials: MaterialForm[]
  recipeGold: string
  recipeConsumed: boolean
}

export interface RandomEventForm {
  type: 'randomEvent'
  slug: string
  title: string
  flavorText: string
  requirements: string[]
  rules?: {
    requirements: unknown[]
    goodSteps: unknown[]
    badSteps: unknown[]
    threshold: string
  }
  goodOutcome: string
  badOutcome: string
  noEscape: boolean
}

export interface EnemyForm {
  abilityIds?: string[]
  name: string
  flavorText: string
  enemyTypes: EnemyType[]
  creature: string
  enemyCategory: EnemyCategory | ''
  /** `''` = sem elemento (`null`). */
  element: Element | ''
  health: string
  modifiers: Record<Modifier, string>
  /** Vazio = sem Vigor (`null`). */
  vigor: string
  abilities: AbilityForm[]
  combatRules?: string
  phases?: string
  behavior: EnemyBehavior | ''
}

export interface AbilityForm {
  name: string
  text: string
  executable?: string
}

type AbilityConfig = Omit<
  z.infer<typeof executableAbilitySchema>,
  'name' | 'text'
>

export const defaultAbilityConfig: AbilityConfig = {
  amplify: null,
  id: '',
  form: 'targeted',
  element: null,
  cost: [],
  power: null,
  effects: [],
  cooldown: 0,
  timing: 'combat',
  classRestriction: [],
  usesPerTurn: 1,
  target: 'opponent',
  duration: null,
  channel: null,
}

export function abilityFromCard({
  name,
  text,
  ...fields
}: Ability): AbilityForm {
  return 'id' in fields
    ? { name, text, executable: JSON.stringify(fields, null, 2) }
    : { name, text }
}

const jsonObject = z.record(z.string(), z.unknown())

function parseOptionalJson<T>(value: string | undefined, schema: z.ZodType<T>) {
  if (!value?.trim()) return undefined
  try {
    const result = schema.safeParse(JSON.parse(value))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

export function toAbilities(forms: AbilityForm[]): Ability[] | null {
  const abilities: Ability[] = []
  for (const { name, text, executable } of forms) {
    const fields = parseOptionalJson(executable, jsonObject)
    if (!filled(name) || !filled(text) || fields === null) return null
    abilities.push({ ...fields, name, text } as Ability)
  }
  return abilities
}

export interface CombatEventForm {
  type: 'combatEvent'
  slug: string
  title: string
  flavorText: string
  enemies: EnemyForm[]
  goodOutcome: string
  badOutcome: string
  noEscape: boolean
  escapeThreshold?: string
  goodSteps?: unknown[]
  badSteps?: unknown[]
}

export interface DimensionForm {
  type: 'dimension'
  slug: string
  name: string
  flavorText: string
  completion: CompletionForm | null
  releaseOrder: string
  extendedCollectionIds: string[]
  reprintCollectionIds: string[]
  /** Vazio = `null` (sorteada pelo backend, REQ-31). */
  arrivalZoneTitle: string
  effects: EffectForm[]
  /** FEAT-32 (README 3.4). */
  rewardDecks: {
    zoneType: ZoneType | ''
    cards: { cardId: string; copies: string }[]
  }[]
  eventDecks?: DimensionForm['rewardDecks']
}

function deckForm(
  decks: { zoneType: ZoneType; cards: { cardId: string; copies: number }[] }[],
): DimensionForm['rewardDecks'] {
  return decks.map(({ zoneType, cards }) => ({
    zoneType,
    cards: cards.map(({ cardId, copies }) => ({
      cardId,
      copies: String(copies),
    })),
  }))
}

interface CompletionForm {
  zoneTitle: string
  requirement: { cardId: string; count: string; hint: string }[]
  grandPrize: { cards: { cardId: string; copies: string }[]; gold: string }
  finalBoss: {
    title: string
    flavorText: string
    enemies: EnemyForm[]
    noEscape: boolean
    escapeThreshold?: string
  } | null
}

function completionFromCard(completion: DimensionCompletion): CompletionForm {
  const { zoneTitle, requirement, grandPrize, finalBoss } = completion
  return {
    zoneTitle,
    requirement: requirement.map(({ cardId, count, hint }) => ({
      cardId,
      count: String(count),
      hint: hint ?? '',
    })),
    grandPrize: {
      cards: grandPrize.cards.map(({ cardId, copies }) => ({
        cardId,
        copies: String(copies),
      })),
      gold: String(grandPrize.gold),
    },
    finalBoss: finalBoss && {
      title: finalBoss.title,
      flavorText: finalBoss.flavorText ?? '',
      enemies: finalBoss.enemies.map(enemyFromCard),
      noEscape: finalBoss.noEscape,
      escapeThreshold:
        finalBoss.escapeThreshold === undefined
          ? undefined
          : numberText(finalBoss.escapeThreshold),
    },
  }
}

function completionInput(
  form: CompletionForm,
): DimensionCompletion | undefined {
  const { zoneTitle, grandPrize, finalBoss } = form
  const gold = parseNumber(grandPrize.gold)
  if (gold === null) return undefined
  const requirement = []
  for (const row of form.requirement) {
    const count = parseNumber(row.count)
    if (count === null) return undefined
    requirement.push({
      cardId: row.cardId,
      count,
      hint: row.hint.trim() ? row.hint : null,
    })
  }
  const cards = []
  for (const row of grandPrize.cards) {
    const copies = parseNumber(row.copies)
    if (copies === null) return undefined
    cards.push({ cardId: row.cardId, copies })
  }

  let boss: DimensionCompletion['finalBoss'] = null
  if (finalBoss) {
    const enemies = finalBoss.enemies.map(toEnemy)
    if (enemies.some((enemy) => enemy === null)) return undefined
    const escapeThreshold = parseNumber(finalBoss.escapeThreshold ?? '')
    if (finalBoss.escapeThreshold?.trim() && escapeThreshold === null)
      return undefined
    boss = {
      title: finalBoss.title,
      flavorText: finalBoss.flavorText.trim() ? finalBoss.flavorText : null,
      enemies: enemies.filter((enemy) => enemy !== null),
      noEscape: finalBoss.noEscape,
      ...(finalBoss.escapeThreshold === undefined ? {} : { escapeThreshold }),
    }
  }
  return {
    zoneTitle,
    requirement,
    grandPrize: { cards, gold },
    finalBoss: boss,
  }
}

function deckInput(decks: DimensionForm['rewardDecks']) {
  const result: {
    zoneType: ZoneType
    cards: { cardId: string; copies: number }[]
  }[] = []
  for (const deck of decks) {
    if (deck.zoneType === '') return null
    const cards: { cardId: string; copies: number }[] = []
    for (const entry of deck.cards) {
      const copies = parseNumber(entry.copies)
      if (!filled(entry.cardId) || copies === null) return null
      cards.push({ cardId: entry.cardId, copies })
    }
    result.push({ zoneType: deck.zoneType, cards })
  }
  return result
}

const embeddedCombat = z.looseObject({
  enemies: z.array(
    z.looseObject({
      abilityIds: z.array(z.string()).optional(),
      abilities: z.array(abilitySchema).default([]),
    }),
  ),
})
export function questCombat(text: string) {
  const parsed = embeddedCombat.safeParse(parseEffectPart(text))
  if (!parsed.success) return null
  return {
    ...parsed.data,
    enemies: parsed.data.enemies.map((enemy) => ({
      ...enemy,
      abilityIds: referenceIds(enemy),
    })),
  }
}

export type QuestStageForm = {
  type: 'interaction' | 'objectives' | 'randomEvent' | 'combatEvent'
  text: string
  locationType: 'zoneType' | 'zoneTitle'
  zoneType: ZoneType | ''
  title: string
  randomEventSuccesses: string
  combatVictories: string
  eventCardId: string
  combat: string
}

export function emptyQuestStage(): QuestStageForm {
  return {
    type: 'interaction',
    text: '',
    locationType: 'zoneType',
    zoneType: '',
    title: '',
    randomEventSuccesses: '0',
    combatVictories: '0',
    eventCardId: '',
    combat: '',
  }
}

export type QuestForm = {
  type: 'zoneQuest'
  slug: string
  title: string
  summary: string
  stages: QuestStageForm[]
  rewards: unknown[]
}

/** FEAT-18 (REQ-83, README 26): montaria, sem categoria. */
export interface MountForm {
  type: 'mount'
  slug: string
  name: string
  flavorText: string
  rarity: Rarity | ''
  mountTypes: EnemyType[]
  creature: string
  abilityIds: string[]
  effects: EffectForm[]
  abilities: AbilityForm[]
}

export type TypeForm =
  | QuestForm
  | ZoneForm
  | AttributeForm
  | EquipmentForm
  | ItemForm
  | RandomEventForm
  | CombatEventForm
  | DimensionForm
  | MountForm

/** Campos de cada tipo mais a "Arte" (REQ-157): `''` = "Sem arte". */
export type CardForm = TypeForm & { artAssetId: string }

export type FormCardType = TypeForm['type']

/** Modificadores na ordem do glossário (CONTRATO §2.3). */
export const modifierOrder = modifierSchema.options

/** Tipos de inimigo na ordem do glossário. */
export const enemyTypeOrder = Object.keys(enemyTypeLabels) as EnemyType[]

/** Inimigo novo: modificadores 0; o resto vazio (D-45). */
export function emptyEnemy(): EnemyForm {
  return {
    name: '',
    flavorText: '',
    enemyTypes: [],
    creature: '',
    enemyCategory: '',
    element: '',
    health: '',
    modifiers: Object.fromEntries(modifierOrder.map((m) => [m, '0'])) as Record<
      Modifier,
      string
    >,
    vigor: '',
    abilities: [],
    behavior: '',
  }
}

export function emptyForm(type: FormCardType): CardForm {
  return { ...emptyTypeForm(type), artAssetId: '' }
}

function emptyTypeForm(type: FormCardType): TypeForm {
  switch (type) {
    case 'zoneQuest':
      return {
        type,
        slug: '',
        title: '',
        summary: '',
        stages: [],
        rewards: [],
      }
    case 'zone':
      return {
        type,
        slug: '',
        title: '',
        zoneType: '',
        location: '',
        connectionArrows: '1',
        arrowLayout: '',
        arrowSides: ['north'],
        zoneActions: [],
        effects: [],
        blacksmithEnchantments: [],
        marketStock: [],
        marketSingles: false,
        marketMounts: [],
      }
    case 'mount':
      return {
        type,
        slug: '',
        name: '',
        flavorText: '',
        rarity: '',
        mountTypes: [],
        abilityIds: [],
        creature: '',
        effects: [],
        abilities: [],
      }
    case 'attribute':
      return {
        type,
        slug: '',
        name: '',
        flavorText: '',
        rarity: '',
        attributeKind: '',
        attributeArt: 'standard',
        attributes: [],
        effects: [],
        priceMultiplier: '1',
      }
    case 'equipment':
      return {
        type,
        slug: '',
        name: '',
        flavorText: '',
        rarity: '',
        slot: '',
        tags: [],
        modifiers: [],
        peakRequirement: '',
        classRestriction: [],
        specializationRestriction: [],
        blocksShield: false,
        abilityIds: [],
        abilities: [],
        effects: [],
        refinement: { enabled: false, maxLevel: '', materials: [] },
        enchantment: { enabled: false, slots: [] },
        priceMultiplier: '1',
        scavengeTool: '',
      }
    case 'item':
      return {
        type,
        slug: '',
        name: '',
        flavorText: '',
        rarity: '',
        completionItem: false,
        itemCategory: '',
        tags: [],
        effects: [],
        toolKind: '',
        breakOnScavenge: false,
        scavengeZoneTypes: [],
        scavengeTool: '',
        priceMultiplier: '1',
        stockPrice: '',
        stockQuantity: '1',
        boosterCollectionId: '',
        recipeEnabled: false,
        recipeEquipmentId: '',
        recipeMaterials: [],
        recipeGold: '',
        recipeConsumed: false,
      }
    case 'randomEvent':
      return {
        type,
        slug: '',
        title: '',
        flavorText: '',
        requirements: [],
        goodOutcome: '',
        badOutcome: '',
        noEscape: false,
      }
    case 'combatEvent':
      return {
        type,
        slug: '',
        title: '',
        flavorText: '',
        enemies: [],
        goodOutcome: '',
        badOutcome: '',
        noEscape: false,
      }
    case 'dimension':
      return {
        type,
        slug: '',
        name: '',
        flavorText: '',
        completion: null,
        releaseOrder: '',
        extendedCollectionIds: [],
        reprintCollectionIds: [],
        arrivalZoneTitle: '',
        effects: [],
        rewardDecks: [],
      }
    default: {
      const _exhaustive: never = type
      return _exhaustive
    }
  }
}

/** Ações na ordem do glossário (CONTRATO §2.5). */
export const zoneActionOrder = Object.keys(zoneActionLabels) as ZoneAction[]

export function requiredZoneActions(
  zoneType: ZoneForm['zoneType'],
): ZoneAction[] {
  const actions: ZoneAction[] = ['startEvent']
  if (zoneType === 'urban') actions.push('useVault', 'saveRespawnPoint')
  if (zoneType === 'urban' || zoneType === 'inhabited')
    actions.push('trainWithMentor')
  return actions
}

/** Classes na ordem do glossário (CONTRATO §2.4). */
export const classOrder = Object.keys(playerClassLabels) as PlayerClass[]

/** `id` = `<collectionId>.<slug>` (CONTRATO §3 FEAT-31). */
function slugOf(card: Card): string {
  const prefix = `${card.collectionId}.`
  return card.id.startsWith(prefix) ? card.id.slice(prefix.length) : card.id
}

const numberText = (value: number | null): string =>
  value === null ? '' : String(value)

/** Valores de uma carta recebida. */
export function formFromCard(card: Card): CardForm {
  const standard =
    card.type === 'attribute' && attributeArtOf(card) === 'standard'
  return {
    ...typeFormFromCard(card),
    artAssetId: standard ? '' : (card.artAssetId ?? ''),
  }
}

function typeFormFromCard(card: Card): TypeForm {
  switch (card.type) {
    case 'zoneQuest':
      return {
        type: card.type,
        slug: slugOf(card),
        title: card.title,
        summary: card.summary,
        stages: card.stages.map((stage) => ({
          ...emptyQuestStage(),
          type: stage.type,
          text: stage.text,
          locationType: stage.location.type,
          ...(stage.location.type === 'zoneTitle'
            ? { title: stage.location.title }
            : { zoneType: stage.location.zoneType }),
          ...(stage.type === 'objectives'
            ? {
                randomEventSuccesses: String(stage.randomEventSuccesses),
                combatVictories: String(stage.combatVictories),
              }
            : {}),
          ...(stage.type === 'randomEvent'
            ? { eventCardId: stage.eventCardId }
            : {}),
          ...(stage.type === 'combatEvent'
            ? { combat: JSON.stringify(stage.combat, null, 2) }
            : {}),
        })),
        rewards: card.rewards,
      }
    case 'zone':
      return {
        type: 'zone',
        slug: slugOf(card),
        title: card.title,
        zoneType: card.zoneType,
        location: card.location,
        connectionArrows:
          card.zoneType === 'urban' ? '4' : String(card.connectionArrows),
        arrowLayout:
          card.zoneType !== 'urban' && card.connectionArrows === 2
            ? (card.arrowLayout ?? 'straight')
            : '',
        arrowSides:
          card.zoneType === 'urban' ? [...allDirections] : card.arrowSides,
        questDeck: card.questDeck.length ? card.questDeck : undefined,
        zoneActions: zoneActionOrder.filter((a) =>
          card.zoneActions.includes(a),
        ),
        effects: card.effects.map(effectToForm),
        marketStock: card.market?.stock ?? [],
        marketSingles: card.market?.singles ?? false,
        marketMounts: card.market?.mounts ?? [],
        blacksmithEnchantments:
          card.blacksmith?.enchantments.map(enchantmentToForm) ?? [],
      }
    case 'attribute':
      return {
        type: 'attribute',
        slug: slugOf(card),
        name: card.name,
        flavorText: card.flavorText ?? '',
        rarity: card.rarity,
        attributeKind: card.attributeKind,
        attributeArt: attributeArtOf(card),
        attributes: [...card.attributes],
        effects: card.effects.map(effectToForm),
        priceMultiplier: String(card.priceMultiplier),
      }
    case 'equipment':
      return {
        type: 'equipment',
        slug: slugOf(card),
        name: card.name,
        flavorText: card.flavorText ?? '',
        rarity: card.rarity,
        slot: card.slot,
        tags: [...card.tags],
        modifiers: card.modifiers.map(({ modifier, value }) => ({
          modifier,
          value: String(value),
        })),
        peakRequirement:
          card.peakRequirement === null ? '' : String(card.peakRequirement),
        classRestriction: classOrder.filter((c) =>
          card.classRestriction.includes(c),
        ),
        specializationRestriction: card.specializationRestriction ?? [],
        blocksShield: card.blocksShield,
        abilityIds: referenceIds(card),
        abilities: card.abilities.map(abilityFromCard),
        effects: card.effects.map(effectToForm),
        refinement:
          card.refinement === null
            ? { enabled: false, maxLevel: '', materials: [] }
            : {
                enabled: true,
                maxLevel: String(card.refinement.maxLevel),
                materials: card.refinement.materials.map(materialToForm),
              },
        enchantment:
          card.enchantment === null
            ? { enabled: false, slots: [] }
            : {
                enabled: true,
                slots: card.enchantment.slots.map(
                  ({ kind, minRefinement }) => ({
                    kind,
                    minRefinement: String(minRefinement),
                  }),
                ),
              },
        priceMultiplier: String(card.priceMultiplier),
        scavengeTool: card.scavengeTool ?? '',
      }
    case 'item':
      return {
        type: 'item',
        slug: slugOf(card),
        name: card.name,
        flavorText: card.flavorText ?? '',
        rarity: card.rarity,
        completionItem: card.completionItem,
        itemCategory: card.itemCategory,
        tags: [...card.tags],
        effects: card.effects.map(effectToForm),
        toolKind: card.toolKind ?? '',
        breakOnScavenge: card.breakOnScavenge ?? false,
        scavengeZoneTypes: [...card.scavengeZoneTypes],
        scavengeTool: card.scavengeTool ?? '',
        priceMultiplier: String(card.priceMultiplier),
        stockPrice: card.stockPrice === null ? '' : String(card.stockPrice),
        stockQuantity: String(card.stockQuantity),
        boosterCollectionId: card.boosterCollectionId ?? '',
        recipeEnabled: card.recipe !== null,
        recipeEquipmentId: card.recipe?.equipmentId ?? '',
        recipeMaterials: card.recipe?.materials.map(materialToForm) ?? [],
        recipeGold: card.recipe === null ? '' : String(card.recipe.gold),
        recipeConsumed: card.recipe?.consumed ?? false,
      }
    case 'randomEvent':
      return {
        type: 'randomEvent',
        slug: slugOf(card),
        title: card.title,
        flavorText: card.flavorText ?? '',
        requirements: card.requirements.map((r) => r.text),
        rules:
          card.escapeThreshold === undefined
            ? undefined
            : {
                requirements: card.requirements,
                goodSteps: card.goodOutcome.steps,
                badSteps: card.badOutcome.steps,
                threshold:
                  card.escapeThreshold === null
                    ? ''
                    : String(card.escapeThreshold),
              },
        goodOutcome: card.goodOutcome.text,
        badOutcome: card.badOutcome.text,
        noEscape: card.noEscape,
      }
    case 'combatEvent':
      return {
        type: 'combatEvent',
        slug: slugOf(card),
        title: card.title,
        flavorText: card.flavorText ?? '',
        enemies: card.enemies.map(enemyFromCard),
        goodOutcome: card.goodOutcome.text,
        badOutcome: card.badOutcome.text,
        noEscape: card.noEscape,
        escapeThreshold:
          card.escapeThreshold === undefined
            ? undefined
            : numberText(card.escapeThreshold),
        goodSteps:
          'steps' in card.goodOutcome ? card.goodOutcome.steps : undefined,
        badSteps:
          'steps' in card.badOutcome ? card.badOutcome.steps : undefined,
      }
    case 'dimension':
      return {
        type: 'dimension',
        slug: slugOf(card),
        name: card.name,
        flavorText: card.flavorText ?? '',
        completion: card.completion && completionFromCard(card.completion),
        releaseOrder: String(card.releaseOrder),
        extendedCollectionIds: card.extendedCollectionIds,
        reprintCollectionIds: card.reprintCollectionIds,
        arrivalZoneTitle: card.arrivalZoneTitle ?? '',
        effects: card.effects.map(effectToForm),
        eventDecks: card.eventDecks && deckForm(card.eventDecks),
        rewardDecks: card.rewardDecks.map(({ zoneType, cards }) => ({
          zoneType,
          cards: cards.map(({ cardId, copies }) => ({
            cardId,
            copies: String(copies),
          })),
        })),
      }
    case 'mount':
      return {
        type: 'mount',
        slug: slugOf(card),
        name: card.name,
        flavorText: card.flavorText ?? '',
        rarity: card.rarity,
        mountTypes: [...card.mountTypes],
        abilityIds: referenceIds(card),
        creature: card.creature,
        effects: card.effects.map(effectToForm),
        abilities: card.abilities.map(abilityFromCard),
      }
    default: {
      const _exhaustive: never = card
      return _exhaustive
    }
  }
}

export const filled = (text: string): boolean => text.trim() !== ''

/**
 * Desfecho do combate (REQ-255): em branco e sem passos vira
 * `{ text: "", steps: [] }`; texto preenchido sem passos definidos segue só
 * com o texto; texto em branco com passos o backend recusa no campo.
 */
function combatOutcome(
  text: string,
  steps: unknown[] | undefined,
): CombatEventCard['goodOutcome'] {
  const kept = filled(text) ? text : ''
  const outcome =
    steps !== undefined && steps.length > 0
      ? { text: kept, steps }
      : kept === ''
        ? { text: '', steps: [] }
        : steps === undefined
          ? { text: kept }
          : { text: kept, steps }
  // Os passos já passaram por `eventOutcomeSchema` em `toInput`.
  return outcome as CombatEventCard['goodOutcome']
}

export function parseNumber(text: string): number | null {
  if (!filled(text)) return null
  const value = Number(text.trim())
  return Number.isFinite(value) ? value : null
}

function chosen<T extends string>(values: readonly (T | '')[]): T[] | null {
  const result: T[] = []
  for (const value of values) {
    if (value === '') return null
    result.push(value)
  }
  return result
}

function referenceIds(source: { abilityIds?: string[]; abilities: Ability[] }) {
  return (
    source.abilityIds ??
    source.abilities.flatMap((a) => ('id' in a ? [a.id] : []))
  )
}
function enemyFromCard(enemy: Enemy): EnemyForm {
  return {
    name: enemy.name,
    flavorText: enemy.flavorText ?? '',
    enemyTypes: enemyTypeOrder.filter((t) => enemy.enemyTypes.includes(t)),
    creature: enemy.creature,
    enemyCategory: enemy.enemyCategory,
    element: enemy.element ?? '',
    health: String(enemy.health),
    modifiers: Object.fromEntries(
      modifierOrder.map((m) => [m, String(enemy.modifiers[m])]),
    ) as Record<Modifier, string>,
    vigor: numberText(enemy.vigor),
    abilityIds: referenceIds(enemy),
    abilities: enemy.abilities.map(abilityFromCard),
    behavior: enemy.behavior,
    combatRules: JSON.stringify(enemy.combatRules, null, 2),
    phases: JSON.stringify(enemy.phases, null, 2),
  }
}

function toEnemy(form: EnemyForm): Enemy | null {
  const abilities = toAbilities(form.abilities)
  const combatRules = parseOptionalJson(form.combatRules, jsonObject)
  const phases = parseOptionalJson(form.phases, z.array(z.unknown()))
  const health = parseNumber(form.health)
  const vigor = parseNumber(form.vigor)
  const modifiers: Partial<Record<Modifier, number>> = {}
  for (const m of modifierOrder) {
    const value = parseNumber(form.modifiers[m])
    if (value === null) return null
    modifiers[m] = value
  }
  if (
    !filled(form.name) ||
    !filled(form.creature) ||
    form.enemyCategory === '' ||
    health === null ||
    (filled(form.vigor) && vigor === null) ||
    abilities === null ||
    combatRules === null ||
    phases === null ||
    form.behavior === ''
  )
    return null
  return {
    name: form.name,
    flavorText: filled(form.flavorText) ? form.flavorText : null,
    enemyTypes: form.enemyTypes,
    creature: form.creature,
    enemyCategory: form.enemyCategory,
    element: form.element === '' ? null : form.element,
    health,
    modifiers: modifiers as Record<Modifier, number>,
    vigor,
    abilityIds: form.abilityIds ?? [],
    abilities,
    ...(combatRules && { combatRules: combatRules as Enemy['combatRules'] }),
    ...(phases && { phases: phases as Enemy['phases'] }),
    behavior: form.behavior,
  }
}

/**
 * O corpo do envio, ou `null` se falta formato (Salvar desabilitado): os
 * campos do tipo mais `artAssetId` (o escolhido ou `null`), nunca
 * `imageUrl` (REQ-157).
 */
export function toInput(form: CardForm): CardInput | null {
  const input = typeInput(form)
  if (input === null) return null
  return {
    ...input,
    artAssetId:
      form.artAssetId === '' ||
      (input.type === 'attribute' && input.attributeArt === 'standard')
        ? null
        : form.artAssetId,
  }
}

function typeInput(form: CardForm): CardInput | null {
  switch (form.type) {
    case 'zoneQuest': {
      if (!filled(form.slug) || !filled(form.title)) return null
      const stages = form.stages.map((stage) => {
        const location =
          stage.locationType === 'zoneType'
            ? { type: stage.locationType, zoneType: stage.zoneType }
            : { type: stage.locationType, title: stage.title }
        const base = { type: stage.type, text: stage.text, location }
        switch (stage.type) {
          case 'interaction':
            return base
          case 'objectives':
            return {
              ...base,
              randomEventSuccesses: parseNumber(stage.randomEventSuccesses),
              combatVictories: parseNumber(stage.combatVictories),
            }
          case 'randomEvent':
            return { ...base, eventCardId: stage.eventCardId }
          case 'combatEvent':
            return { ...base, combat: questCombat(stage.combat) }
        }
      })
      const result = zoneQuestCardSchema
        .omit({ id: true, collectionId: true, imageUrl: true })
        .safeParse({
          type: form.type,
          title: form.title,
          summary: form.summary,
          stages,
          rewards: form.rewards,
        })
      return result.success ? { ...result.data, slug: form.slug } : null
    }
    case 'zone': {
      const effects = toEffects(form.effects, zoneEffectSchema)
      if (effects === undefined) return null
      const arrows = parseNumber(form.connectionArrows)
      const marketEnabled = form.zoneActions.includes('visitMarket')
      const blacksmithEnabled = form.zoneActions.includes('visitBlacksmith')
      const enchantments = blacksmithEnabled
        ? toEnchantments(form.blacksmithEnchantments)
        : null
      if (
        !filled(form.slug) ||
        !filled(form.title) ||
        !filled(form.location) ||
        form.zoneType === '' ||
        arrows === null ||
        (blacksmithEnabled && enchantments === null)
      )
        return null
      return {
        slug: form.slug,
        type: 'zone',
        title: form.title,
        zoneType: form.zoneType,
        location: form.location,
        connectionArrows: arrows,
        arrowLayout:
          arrows === 2 && form.arrowLayout !== '' ? form.arrowLayout : null,
        arrowSides:
          form.zoneType === 'urban' ? [...allDirections] : form.arrowSides,
        ...(form.questDeck !== undefined ? { questDeck: form.questDeck } : {}),
        zoneActions: zoneActionOrder.filter(
          (action) =>
            requiredZoneActions(form.zoneType).includes(action) ||
            (action !== 'saveRespawnPoint' &&
              form.zoneActions.includes(action)),
        ),
        effects,
        market: marketEnabled
          ? {
              stock: form.marketStock,
              singles: form.marketSingles,
              mounts:
                form.zoneType === 'rural' || form.zoneType === 'inhabited'
                  ? form.marketMounts
                  : [],
            }
          : null,
        blacksmith:
          blacksmithEnabled && enchantments !== null ? { enchantments } : null,
      }
    }
    case 'mount': {
      const effects = toEffects(form.effects, effectSchema)
      const abilities = toAbilities(form.abilities)
      if (
        effects === undefined ||
        abilities === null ||
        !filled(form.slug) ||
        !filled(form.name) ||
        form.rarity === ''
      )
        return null
      return {
        slug: form.slug,
        type: 'mount',
        name: form.name,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        rarity: form.rarity,
        mountTypes: form.mountTypes,
        abilityIds: form.abilityIds,
        creature: form.creature,
        effects,
        abilities,
      }
    }
    case 'attribute': {
      const effects =
        form.attributeKind === 'enhanced'
          ? toEffects(form.effects, effectSchema)
          : []
      if (effects === undefined) return null
      const attributes = chosen(form.attributes)
      const price = parseNumber(form.priceMultiplier)
      if (
        price === null ||
        !filled(form.slug) ||
        !filled(form.name) ||
        form.rarity === '' ||
        form.attributeKind === '' ||
        attributes === null ||
        (form.attributeKind === 'basic' && attributes.length !== 1)
      )
        return null
      return {
        slug: form.slug,
        type: 'attribute',
        name: form.name,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        rarity: form.rarity,
        attributeKind: form.attributeKind,
        attributeArt:
          form.attributeKind === 'basic' ? form.attributeArt : 'exclusive',
        attributes,
        effects,
        priceMultiplier: price,
      }
    }
    case 'equipment': {
      const abilities = toAbilities(form.abilities)
      const effects = toEffects(form.effects, effectSchema)
      if (effects === undefined) return null
      const modifiers: { modifier: Modifier; value: number }[] = []
      for (const entry of form.modifiers) {
        const value = parseNumber(entry.value)
        if (entry.modifier === '' || value === null) return null
        modifiers.push({ modifier: entry.modifier, value })
      }
      const peak = parseNumber(form.peakRequirement)
      const price = parseNumber(form.priceMultiplier)
      const maxLevel = parseNumber(form.refinement.maxLevel)
      const refineMaterials = toMaterials(form.refinement.materials)
      const slots: {
        kind: BlacksmithEnchantment['kind']
        minRefinement: number
      }[] = []
      for (const { kind, minRefinement } of form.enchantment.slots) {
        const min = parseNumber(minRefinement)
        if (kind !== '' && min !== null)
          slots.push({ kind, minRefinement: min })
      }
      if (
        !filled(form.slug) ||
        !filled(form.name) ||
        form.rarity === '' ||
        form.slot === '' ||
        !form.tags.every(filled) ||
        (filled(form.peakRequirement) && peak === null) ||
        price === null ||
        abilities === null ||
        (form.refinement.enabled &&
          (maxLevel === null || refineMaterials === null)) ||
        (form.enchantment.enabled &&
          slots.length !== form.enchantment.slots.length)
      )
        return null
      return {
        slug: form.slug,
        type: 'equipment',
        name: form.name,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        rarity: form.rarity,
        slot: form.slot,
        tags: form.tags,
        modifiers,
        peakRequirement: peak,
        classRestriction: form.classRestriction,
        specializationRestriction: form.specializationRestriction,
        blocksShield: form.blocksShield,
        abilityIds: form.abilityIds,
        abilities,
        effects,
        refinement:
          form.refinement.enabled &&
          maxLevel !== null &&
          refineMaterials !== null
            ? { maxLevel, materials: refineMaterials }
            : null,
        enchantment: form.enchantment.enabled ? { slots } : null,
        priceMultiplier: price,
        scavengeTool: filled(form.scavengeTool) ? form.scavengeTool : null,
      }
    }
    case 'item': {
      const effects = toEffects(form.effects, effectSchema)
      if (effects === undefined) return null
      const price = parseNumber(form.priceMultiplier)
      const stockPrice = parseNumber(form.stockPrice)
      const stockQuantity = parseNumber(form.stockQuantity)
      const recipeMaterials = toMaterials(form.recipeMaterials)
      const recipeGold = parseNumber(form.recipeGold)
      if (
        (form.recipeEnabled &&
          (!filled(form.recipeEquipmentId) ||
            recipeMaterials === null ||
            recipeGold === null)) ||
        price === null ||
        (filled(form.stockPrice) && stockPrice === null) ||
        stockQuantity === null ||
        !filled(form.slug) ||
        !filled(form.name) ||
        form.rarity === '' ||
        form.itemCategory === '' ||
        !form.tags.every(filled)
      )
        return null
      return {
        slug: form.slug,
        type: 'item',
        name: form.name,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        rarity: form.rarity,
        completionItem: form.completionItem,
        itemCategory: form.itemCategory,
        tags: form.tags,
        effects,
        toolKind: filled(form.toolKind) ? form.toolKind : null,
        ...(form.breakOnScavenge && { breakOnScavenge: true }),
        scavengeZoneTypes: form.scavengeZoneTypes,
        scavengeTool: filled(form.scavengeTool) ? form.scavengeTool : null,
        priceMultiplier: price,
        stockPrice,
        stockQuantity,
        boosterCollectionId: filled(form.boosterCollectionId)
          ? form.boosterCollectionId
          : null,
        recipe:
          form.recipeEnabled && recipeMaterials !== null && recipeGold !== null
            ? {
                equipmentId: form.recipeEquipmentId,
                materials: recipeMaterials,
                gold: recipeGold,
                consumed: form.recipeConsumed,
              }
            : null,
      }
    }
    case 'randomEvent': {
      if (
        !filled(form.slug) ||
        !filled(form.title) ||
        (!form.rules && !form.requirements.every(filled)) ||
        !filled(form.goodOutcome) ||
        !filled(form.badOutcome)
      )
        return null
      const base = {
        slug: form.slug,
        type: 'randomEvent' as const,
        title: form.title,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        noEscape: form.noEscape,
      }
      if (!form.rules)
        return {
          ...base,
          requirements: form.requirements.map((text) => ({ text })),
          goodOutcome: { text: form.goodOutcome },
          badOutcome: { text: form.badOutcome },
        }
      const { requirements, goodSteps, badSteps, threshold } = form.rules
      const escapeThreshold = parseNumber(threshold)
      if (filled(threshold) && escapeThreshold === null) return null
      const rules = randomEventRulesSchema.safeParse({
        requirements,
        goodOutcome: { text: form.goodOutcome, steps: goodSteps },
        badOutcome: { text: form.badOutcome, steps: badSteps },
        escapeThreshold,
      })
      if (!rules.success) return null
      const ids = new Set<string>()
      for (const requirement of rules.data.requirements) {
        if (
          !filled(requirement.id) ||
          !filled(requirement.text) ||
          ids.has(requirement.id)
        )
          return null
        if (
          requirement.kind === 'attributes' &&
          requirement.any === 0 &&
          Object.keys(requirement.specific).length === 0
        )
          return null
        ids.add(requirement.id)
      }
      return { ...base, ...rules.data }
    }
    case 'combatEvent': {
      const goodSteps = form.goodSteps
      const badSteps = form.badSteps
      const threshold = parseNumber(form.escapeThreshold ?? '')
      if (
        (goodSteps !== undefined &&
          !eventOutcomeSchema.shape.steps.safeParse(goodSteps).success) ||
        (badSteps !== undefined &&
          !eventOutcomeSchema.shape.steps.safeParse(badSteps).success) ||
        (form.escapeThreshold?.trim() && threshold === null)
      )
        return null
      const enemies: Enemy[] = []
      for (const enemy of form.enemies) {
        const parsed = toEnemy(enemy)
        if (parsed === null) return null
        enemies.push(parsed)
      }
      if (!filled(form.slug) || !filled(form.title)) return null
      return {
        slug: form.slug,
        type: 'combatEvent',
        title: form.title,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        enemies,
        goodOutcome: combatOutcome(form.goodOutcome, goodSteps),
        badOutcome: combatOutcome(form.badOutcome, badSteps),
        ...(form.escapeThreshold !== undefined && {
          escapeThreshold: threshold,
        }),
        noEscape: form.noEscape,
      }
    }
    case 'dimension': {
      const effects = toEffects(form.effects, zoneEffectSchema)
      if (effects === undefined) return null
      const releaseOrder = parseNumber(form.releaseOrder)
      const completion = form.completion && completionInput(form.completion)
      if (completion === undefined) return null
      const rewardDecks = deckInput(form.rewardDecks)
      const eventDecks = form.eventDecks && deckInput(form.eventDecks)
      if (rewardDecks === null || eventDecks === null) return null
      if (!filled(form.slug) || !filled(form.name) || releaseOrder === null)
        return null
      return {
        slug: form.slug,
        type: 'dimension',
        name: form.name,
        flavorText: filled(form.flavorText) ? form.flavorText : null,
        completion,
        releaseOrder,
        extendedCollectionIds: form.extendedCollectionIds,
        reprintCollectionIds: form.reprintCollectionIds,
        arrivalZoneTitle: filled(form.arrivalZoneTitle)
          ? form.arrivalZoneTitle
          : null,
        effects,
        rewardDecks,
        ...(eventDecks === undefined ? {} : { eventDecks }),
      }
    }
    default: {
      const _exhaustive: never = form
      return _exhaustive
    }
  }
}

const PLACEHOLDER_TITLE = 'Sem título'

/** Texto digitado, ou o provisório quando está vazio. */
const orPlaceholder = (text: string, placeholder: string): string =>
  filled(text) ? text : placeholder

function placeholderEnemy(enemy: EnemyForm): EnemyForm {
  return {
    ...enemy,
    name: orPlaceholder(enemy.name, PLACEHOLDER_TITLE),
    enemyTypes:
      enemy.enemyTypes.length > 0 ? enemy.enemyTypes : [enemyTypeOrder[0]],
    creature: orPlaceholder(enemy.creature, '…'),
    enemyCategory:
      enemy.enemyCategory === ''
        ? enemyCategorySchema.options[0]
        : enemy.enemyCategory,
    health: filled(enemy.health) ? enemy.health : '1',
    behavior:
      enemy.behavior === '' ? enemyBehaviorSchema.options[0] : enemy.behavior,
  }
}

/**
 * Corpo para a prévia (REQ-230): o que foi digitado, com textos e escolhas
 * provisórios no que falta. Só apresentação: nunca é enviado ao backend.
 */
function placeholderForm(form: CardForm): CardForm {
  const common = { slug: orPlaceholder(form.slug, 'sem-id') }
  const rarity = (value: Rarity | ''): Rarity =>
    value === '' ? raritySchema.options[0] : value
  switch (form.type) {
    case 'zoneQuest':
      return {
        ...form,
        ...common,
        title: orPlaceholder(form.title, PLACEHOLDER_TITLE),
      }
    case 'zone':
      return {
        ...form,
        ...common,
        title: orPlaceholder(form.title, PLACEHOLDER_TITLE),
        location: orPlaceholder(form.location, PLACEHOLDER_TITLE),
        zoneType:
          form.zoneType === '' ? zoneTypeSchema.options[0] : form.zoneType,
        connectionArrows: filled(form.connectionArrows)
          ? form.connectionArrows
          : '1',
      }
    case 'mount':
      return {
        ...form,
        ...common,
        name: orPlaceholder(form.name, PLACEHOLDER_TITLE),
        rarity: rarity(form.rarity),
        mountTypes:
          form.mountTypes.length > 0 ? form.mountTypes : [enemyTypeOrder[0]],
      }
    case 'attribute':
      return {
        ...form,
        ...common,
        name: orPlaceholder(form.name, PLACEHOLDER_TITLE),
        rarity: rarity(form.rarity),
        attributeKind: form.attributeKind === '' ? 'basic' : form.attributeKind,
        attributes: (form.attributes.length === 0 &&
        form.attributeKind !== 'enhanced'
          ? ([''] as const)
          : form.attributes
        ).map((value) => (value === '' ? attributeSchema.options[0] : value)),
        priceMultiplier: filled(form.priceMultiplier)
          ? form.priceMultiplier
          : '1',
      }
    case 'equipment':
      return {
        ...form,
        ...common,
        name: orPlaceholder(form.name, PLACEHOLDER_TITLE),
        rarity: rarity(form.rarity),
        slot: form.slot === '' ? equipmentSlotSchema.options[0] : form.slot,
        priceMultiplier: filled(form.priceMultiplier)
          ? form.priceMultiplier
          : '1',
      }
    case 'item':
      return {
        ...form,
        ...common,
        name: orPlaceholder(form.name, PLACEHOLDER_TITLE),
        rarity: rarity(form.rarity),
        itemCategory:
          form.itemCategory === ''
            ? itemCategorySchema.options[0]
            : form.itemCategory,
        priceMultiplier: filled(form.priceMultiplier)
          ? form.priceMultiplier
          : '1',
        stockQuantity: filled(form.stockQuantity) ? form.stockQuantity : '0',
      }
    case 'randomEvent':
      return {
        ...form,
        ...common,
        title: orPlaceholder(form.title, PLACEHOLDER_TITLE),
        requirements: (form.requirements.length > 0
          ? form.requirements
          : ['']
        ).map((text) => orPlaceholder(text, '…')),
        goodOutcome: orPlaceholder(form.goodOutcome, '…'),
        badOutcome: orPlaceholder(form.badOutcome, '…'),
      }
    case 'combatEvent':
      return {
        ...form,
        ...common,
        title: orPlaceholder(form.title, PLACEHOLDER_TITLE),
        enemies: (form.enemies.length > 0 ? form.enemies : [emptyEnemy()]).map(
          placeholderEnemy,
        ),
      }
    case 'dimension':
      return {
        ...form,
        ...common,
        name: orPlaceholder(form.name, PLACEHOLDER_TITLE),
        releaseOrder: filled(form.releaseOrder) ? form.releaseOrder : '0',
      }
    default: {
      const _exhaustive: never = form
      return _exhaustive
    }
  }
}

/** Listas ainda incompletas saem da prévia, para o resto da carta aparecer. */
function withoutIncompleteLists(form: CardForm): CardForm {
  switch (form.type) {
    case 'mount':
      return { ...form, effects: [], abilities: [] }
    case 'attribute':
      return { ...form, effects: [] }
    case 'equipment':
      return {
        ...form,
        abilities: [],
        effects: [],
        modifiers: [],
        refinement: { ...form.refinement, enabled: false },
        enchantment: { ...form.enchantment, enabled: false },
      }
    case 'item':
      return { ...form, effects: [], recipeEnabled: false }
    case 'combatEvent':
      return { ...form, enemies: [emptyEnemy()].map(placeholderEnemy) }
    case 'zone':
    case 'dimension':
      return { ...form, effects: [] }
    case 'randomEvent':
      return { ...form, rules: undefined }
    case 'zoneQuest':
      return form
    default: {
      const _exhaustive: never = form
      return _exhaustive
    }
  }
}

/**
 * O `CardInput` que a prévia mostra (REQ-230): o corpo do formulário quando
 * está completo; senão o digitado com provisórios, e por último sem as listas
 * incompletas. `null` só quando nem assim há uma carta.
 */
export function previewInput(form: CardForm): CardInput | null {
  const filledForm = placeholderForm(form)
  const shown = (candidate: CardForm): CardInput | null => {
    const input = toInput(candidate)
    return input !== null &&
      cardSchema.safeParse({ ...inputToCard(input, 'preview'), imageUrl: null })
        .success
      ? input
      : null
  }
  return (
    shown(form) ??
    shown(filledForm) ??
    shown(withoutIncompleteLists(filledForm))
  )
}

/** A carta que o `CardInput` formaria na coleção (para a pré-visualização). */
export function inputToCard(
  input: CardInput,
  collectionId: string,
): Record<string, unknown> {
  const { slug, ...rest } = input
  return { ...rest, id: `${collectionId}.${slug}`, collectionId }
}

export function sameForm(a: CardForm, b: CardForm): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
