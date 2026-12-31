import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import {
  playerQuestFields,
  questActionSchema,
  type QuestAction,
} from './quests'
import { z } from 'zod'
import {
  pendingTradeSchema,
  tradeActionTypes,
  tradeOptionsSchema,
  tradeReferenceSchema,
  tradeResolutionSchema,
  tradeUnavailableCauseSchema,
  type TradeAction,
} from './trade'
import { playerMarketFields, type VisitMarketAction } from './market'
import {
  equipmentStateSchema,
  playerBlacksmithFields,
  type ArtificerWorkshopAction,
  type VisitBlacksmithAction,
} from './blacksmith'
import {
  executableRandomEventCardSchema,
  modifierValuesSchema,
  playerClassSchema,
} from './catalog'
import {
  attackBoostPreviewSchema,
  combatActionTypes,
  combatAbilityOptionSchema,
  combatResultSchema,
  combatStateSchema,
  pendingCombatDecisionSchema,
  combatUpdateSchema,
  effectChoiceSchema,
  triggeredEffectChoiceSchema,
  type AbilityAmplifyRequest,
  type AbilitySource,
  type AttackBoostPreview,
  type AttackBoostPreviewRequest,
  type CombatAction,
  type CombatDecisionAction,
  type ResolveEffectChoiceAction,
  type ResolveTriggeredEffectAction,
} from './combat'
import {
  directionSchema,
  type Direction,
  type EquipmentSlot,
  type Modifier,
  type PlayerClass,
} from './catalog'
import { ApiError, requestJson } from './http'
import {
  attributeSchema,
  receiveSpaceSchema,
  type Attribute,
} from './vocabulary'
import { activatableEffectSchema, playerStatusSchema } from './effects'
import {
  encounterSchema,
  eventMinimumCheckSchema,
  pendingRewardSchema,
  randomEventActionTypes,
  randomEventResultSchema,
  randomEventPlayerFields,
  type EventPayment,
  type RandomEventAction,
  type ResolveRewardAction,
} from './randomEvents'

/**
 * Campanha solo (CONTRATO §3 FEAT-05) e preparação da partida (FEAT-06):
 * grupos (saves) e sessão. O frontend só envia intenções e mostra o estado
 * devolvido, com os valores já calculados (D-32, D-48); sem retry (D-16).
 */

export const partyStatusSchema = z.enum(['idle', 'inSession', 'frozen'])
export type PartyStatus = z.infer<typeof partyStatusSchema>

/**
 * POST /parties; os textos vão como digitados (o backend apara e valida).
 * `playerClass` ausente = nenhuma classe escolhida (o backend responde
 * `required`, REQ-29).
 */
export interface CreatePartyRequest {
  name: string
  characterName: string
  playerClass?: PlayerClass
  aiHelperCount?: number
  /** FEAT-34: ausente = sem avatar (REQ-152). */
  avatarId?: string
  /** FEAT-39: ausente = `starterDeck` da classe. Só básicas padrão. */
  build?: { cardId: string; copies: number }[]
  /** FEAT-53: ausente = o primeiro atributo essencial da classe. */
  techniqueAttribute?: Attribute
}

const nonNegativeInt = z.number().int().min(0)

export { directionSchema, type Direction }

/** README 3.5: zonas viradas para cima e travessias. */
export const partyMapSchema = z.object({
  zones: z.array(
    z.object({
      zoneId: z.string(),
      x: z.number().int(),
      y: z.number().int(),
      arrows: z.array(directionSchema),
    }),
  ),
  crossings: z.array(z.object({ zoneIds: z.tuple([z.string(), z.string()]) })),
})
export type PartyMap = z.infer<typeof partyMapSchema>

export const partyDimensionSchema = z.object({
  dimensionCardId: z.string(),
  startingCityZoneId: z.string(),
  map: partyMapSchema,
})
export type PartyDimension = z.infer<typeof partyDimensionSchema>

/** Tipos de `PartyAction`, na ordem fixa do contrato (FEAT-08 a FEAT-10, FEAT-32). */
export const partyActionTypeSchema = z.enum([
  'move',
  'recover',
  'prepare',
  'adjustDeck',
  'abandonQuest',
  'artificerWorkshop',
  'scavenge',
  'useVault',
  'takeQuest',
  'continueQuest',
  'finishQuest',
  'takeTrialQuest',
  'visitBlacksmith',
  'visitMarket',
  'trainWithMentor',
  'saveRespawnPoint',
  ...randomEventActionTypes,
  ...combatActionTypes,
  ...tradeActionTypes,
  // FEAT-60
  'inspectDeck',
  'rollTwice',
  'transmute',
  'resolveEffectChoice',
  'completeDimension',
  'endTurn',
])
export type PartyActionType = z.infer<typeof partyActionTypeSchema>

/** A vez: rodada, membro da vez e pontos restantes (FEAT-08, D-56). */
export const partyTurnSchema = z.object({
  round: z.number().int().min(1),
  memberId: z.string(),
  actionPoints: nonNegativeInt,
})
export type PartyTurn = z.infer<typeof partyTurnSchema>

/** Cópias de uma carta de atributo (build ou pasta de TCG, FEAT-09). */
export const cardCopiesSchema = z.object({
  cardId: z.string(),
  copies: z.number().int().min(1),
})
export type CardCopies = z.infer<typeof cardCopiesSchema>

/** Slot do inventário; `quantity` > 1 só em carta que empilha (FEAT-10). */
export const inventorySlotSchema = z.object({
  cardId: z.string(),
  quantity: z.number().int().min(1),
  /** FEAT-17: só em equipamento (no inventário e no cofre). */
  equipmentState: equipmentStateSchema.optional(),
})
export type InventorySlot = z.infer<typeof inventorySlotSchema>

/** FEAT-18 (README 26): montaria, inventário extra e pasta extra. */
export const mountStateSchema = z.object({
  cardId: z.string(),
  inventory: z.array(inventorySlotSchema),
  inventoryCapacity: nonNegativeInt,
  tcgFolder: z.array(cardCopiesSchema),
  tcgFolderCapacity: nonNegativeInt,
})
export type MountState = z.infer<typeof mountStateSchema>

/** FEAT-18: para cada destino de `moveTargets`, travessia direta e zonas do meio. */
export const moveRouteSchema = z.object({
  zoneId: z.string(),
  direct: z.boolean(),
  via: z.array(z.string()),
})
export type MoveRoute = z.infer<typeof moveRouteSchema>

/** As 8 categorias de equipamento em uso; `null` = slot vazio (FEAT-10). */
const equipmentInUseSchema = z.object({
  head: z.string().nullable(),
  torso: z.string().nullable(),
  legs: z.string().nullable(),
  feet: z.string().nullable(),
  cape: z.string().nullable(),
  weapon: z.string().nullable(),
  shield: z.string().nullable(),
  accessory: z.string().nullable(),
}) satisfies z.ZodType<Record<EquipmentSlot, string | null>>

/** Cofre do jogador (FEAT-32, README 6.4): slots empilhados, decks guardados e ouro. */
export const vaultSchema = z.object({
  slots: z.array(inventorySlotSchema),
  decks: z.array(z.array(cardCopiesSchema)),
  gold: nonNegativeInt,
})
export type Vault = z.infer<typeof vaultSchema>

export const knockoutResultSchema = z.object({
  id: z.string(),
  combatId: z.string().nullable(),
  respawnZoneId: z.string(),
  healthRestored: nonNegativeInt,
  peakLost: nonNegativeInt,
  vigorLost: nonNegativeInt,
  purseGoldLost: nonNegativeInt,
  roundAtKnockout: nonNegativeInt,
  roundAfterRespawn: nonNegativeInt,
})
export type KnockoutResult = z.infer<typeof knockoutResultSchema>

/** FEAT-34: uma parcela da composição de um modificador, pronta do backend (REQ-151). */
export const modifierComponentSchema = z.object({
  label: z.string(),
  operation: z.enum(['add', 'multiply']),
  amount: z.number(),
})
export type ModifierComponent = z.infer<typeof modifierComponentSchema>

const modifierComponents = z.array(modifierComponentSchema).min(1)

/** Estado do jogador na partida; tudo calculado pelo backend (§1.3). */
const buildAvailabilityEntrySchema = z.object({
  cardId: z.string(),
  maxCopies: nonNegativeInt.nullable(),
})

/** FEAT-53: Técnica de classe do jogador, com custo e motivo prontos (REQ-362). */
const classTechniqueSchema = z.object({
  playerClass: playerClassSchema,
  attribute: attributeSchema,
  name: z.string(),
  text: z.string(),
  discardCount: nonNegativeInt,
  vigorCost: nonNegativeInt,
  available: z.boolean(),
  unavailableReason: z.string().nullable(),
})
export type ClassTechnique = z.infer<typeof classTechniqueSchema>

export const playerStateSchema = z.object({
  completionItems: z
    .array(z.object({ cardId: z.string(), quantity: z.number().int().min(1) }))
    .default([]),
  ...playerQuestFields,
  playerClasses: z.array(
    z.object({ playerClass: playerClassSchema, deckLockMet: z.boolean() }),
  ),
  /** Uma por classe primária, na ordem em que foram obtidas; backend anterior: `[]`. */
  classTechniques: z.array(classTechniqueSchema).default([]),
  gold: nonNegativeInt,
  baseHealth: nonNegativeInt,
  maxHealth: nonNegativeInt,
  health: nonNegativeInt,
  peak: nonNegativeInt,
  vigor: nonNegativeInt,
  modifiers: modifierValuesSchema,
  hand: z.array(z.string()),
  attributeDeckCount: nonNegativeInt,
  attributeDiscardPileCount: nonNegativeInt,
  /** FEAT-57: da mais antiga à mais recente; `null` nos ajudantes, ausente num backend anterior. */
  attributeDiscardPile: z
    .array(z.object({ copyId: z.string(), cardId: z.string() }))
    .nullable()
    .optional(),
  zoneId: z.string(),
  respawnZoneId: z.string(),
  lastKnockout: knockoutResultSchema.nullable().default(null),
  skipNextTurn: z.boolean().default(false),
  /** Destinos válidos do Movimentar, prontos do backend (FEAT-07, D-55). */
  moveTargets: z.array(z.string()),
  /** FEAT-18: rotas de cada destino (legado: `[]`). */
  moveRoutes: z.array(moveRouteSchema).default([]),
  /** FEAT-18: `null` = sem montaria (saves anteriores). */
  mount: mountStateSchema.nullable().default(null),
  /** Ações que o jogador pode mandar agora, prontas do backend (FEAT-08, D-56). */
  availableActions: z.array(partyActionTypeSchema),
  // Saves e respostas de versões anteriores do backend omitem os campos da FEAT-13.
  down: z.boolean().optional(),
  usableAbilities: z.array(combatAbilityOptionSchema).optional(),
  /** Build salva, pasta e capacidade, prontas do backend (FEAT-09, D-57). */
  build: z.array(cardCopiesSchema),
  buildAvailability: z
    .object({
      adjustDeck: z.array(buildAvailabilityEntrySchema),
      editBuild: z.array(buildAvailabilityEntrySchema),
    })
    .optional(),
  buildSize: nonNegativeInt,
  tcgFolder: z.array(cardCopiesSchema),
  tcgFolderCapacity: nonNegativeInt,
  /** Inventário, equipamentos, bolsa e modificadores efetivos, prontos (FEAT-10, D-58). */
  inventory: z.array(inventorySlotSchema),
  inventoryCapacity: nonNegativeInt,
  equipment: equipmentInUseSchema,
  purseCapacity: nonNegativeInt,
  effectiveModifiers: modifierValuesSchema,
  /** FEAT-34: parcelas de cada modificador, na ordem do backend (REQ-151). */
  modifierBreakdown: z.object({
    attack: modifierComponents,
    defense: modifierComponents,
    accuracy: modifierComponents,
    evasion: modifierComponents,
    celerity: modifierComponents,
    piercing: modifierComponents,
    reflection: modifierComponents,
  }) satisfies z.ZodType<Record<Modifier, ModifierComponent[]>>,
  statuses: z.array(playerStatusSchema),
  activatableEffects: z.array(activatableEffectSchema),
  /** Cofre, capacidades, alvos e resultado do Vasculhar, prontos (FEAT-32, D-59). */
  vault: vaultSchema,
  vaultCapacity: nonNegativeInt,
  vaultDeckSlots: nonNegativeInt,
  vaultGoldCapacity: nonNegativeInt,
  scavengeTargets: z.array(z.string()),
  lastScavenge: z
    .object({
      cardId: z.string(),
      found: z.boolean(),
      delivery: z.enum([
        'inventory',
        'mountInventory',
        'pending',
        'left',
        'none',
      ]),
      /** FEAT-60: carta a mais do Naturalista. */
      extra: z
        .object({
          cardId: z.string(),
          delivery: z.enum([
            'inventory',
            'mountInventory',
            'pending',
            'left',
            'none',
            'returned',
          ]),
        })
        .nullable()
        .optional(),
    })
    .nullable(),
  /** FEAT-60: o próximo Vasculhar da vez não gasta ponto. */
  freeScavenge: z.boolean().default(false),
  ...randomEventPlayerFields,
  /** Mercado, expansões e resultados, prontos do backend (FEAT-16, D-62). */
  ...playerMarketFields,
  /** Estado do equipamento, ferreiro e resultado, prontos do backend (FEAT-17, D-63). */
  ...playerBlacksmithFields,
})
export type PlayerState = z.infer<typeof playerStateSchema>

export const partyMemberSchema = z.object({
  id: z.string(),
  characterName: z.string(),
  kind: z.enum(['human', 'aiHelper']),
  isHost: z.boolean(),
  /** FEAT-34: `null` sem avatar (REQ-152). */
  avatarId: z.string().nullable(),
  player: playerStateSchema,
})
export type PartyMember = z.infer<typeof partyMemberSchema>

export const dimensionCompletionResultSchema = z.object({
  completedDimensionCardId: z.string(),
  completedDimensionName: z.string(),
  completedByMemberId: z.string(),
  finalBossDefeated: z.boolean(),
  members: z.array(
    z.object({
      memberId: z.string(),
      peakDelta: nonNegativeInt,
      gold: nonNegativeInt,
      cards: z.array(
        z.object({
          cardId: z.string(),
          copies: z.number().int().min(1),
          destination: receiveSpaceSchema,
        }),
      ),
    }),
  ),
  next: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('nextDimension'),
      dimensionCardId: z.string(),
      name: z.string(),
    }),
    z.object({ type: z.literal('frozen') }),
  ]),
  completedAt: z.iso.datetime(),
  /** FEAT-48: `null` = já visto e apagado, ou conclusão anterior à FEAT. */
  playTimeSeconds: nonNegativeInt.nullable(),
})
export type DimensionCompletionResult = z.infer<
  typeof dimensionCompletionResultSchema
>

/** Passos obrigatórios da dimensão atual, na ordem recebida (REQ-301). */
export const objectiveStepSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('gatherItems'),
    status: z.enum(['completed', 'current']),
    items: z.array(
      z.object({
        cardId: z.string(),
        required: z.number().int().min(1),
        /** FEAT-50: `null` = a dica genérica da tela. */
        hint: z.string().nullable().default(null),
      }),
    ),
    members: z.array(
      z.object({
        memberId: z.string(),
        items: z.array(
          z.object({
            cardId: z.string(),
            quantity: nonNegativeInt,
            missing: nonNegativeInt,
          }),
        ),
      }),
    ),
  }),
  z.object({
    type: z.literal('completeDimension'),
    status: z.literal('current'),
    zoneTitle: z.string(),
    finalBoss: z
      .object({ title: z.string(), noEscape: z.boolean() })
      .nullable(),
  }),
])
export type ObjectiveStep = z.infer<typeof objectiveStepSchema>

export const partyObjectivesSchema = z.object({
  completedDimensions: z.array(
    z.object({
      dimensionCardId: z.string(),
      name: z.string(),
      completedAt: z.iso.datetime(),
    }),
  ),
  /** `null` no save congelado; `steps` vazio = sem conclusão cadastrada. */
  current: z
    .object({
      dimensionCardId: z.string(),
      name: z.string(),
      steps: z.array(objectiveStepSchema),
    })
    .nullable(),
})
export type PartyObjectives = z.infer<typeof partyObjectivesSchema>

export const partySchema = z.object({
  availableActions: z.array(partyActionTypeSchema).optional(),
  tradeOptions: tradeOptionsSchema.nullable().optional(),
  pendingTrade: pendingTradeSchema.nullable().optional(),
  revision: z.int().positive().optional(),
  lastDimensionCompletion: dimensionCompletionResultSchema
    .nullable()
    .default(null),
  /** Ausente só em recibos históricos (REQ-301). */
  objectives: partyObjectivesSchema.optional(),
  id: z.string(),
  name: z.string(),
  status: partyStatusSchema,
  members: z.array(partyMemberSchema),
  dimension: partyDimensionSchema,
  /** Ids de membro, do 1º ao último (README 11.2). */
  turnOrder: z.array(z.string()),
  turn: partyTurnSchema,
  randomEventEncounter: encounterSchema(
    executableRandomEventCardSchema,
  ).nullable(),
  pendingRewards: z.array(pendingRewardSchema),
  combat: combatStateSchema.nullable().optional(),
  pendingCombatDecision: pendingCombatDecisionSchema.nullable().optional(),
  lastCombatResult: combatResultSchema.nullable().optional(),
  triggeredEffectChoice: triggeredEffectChoiceSchema.nullable().optional(),
  effectChoice: effectChoiceSchema.nullable().optional(),
  createdAt: z.iso.datetime(),
  savedAt: z.iso.datetime(),
})
export type Party = z.infer<typeof partySchema>

const domainEvent = z.object({
  id: z.string(),
  memberId: z.string(),
  dimensionId: z.string(),
  round: z.int().positive(),
})

const domainEventSchema = z.discriminatedUnion('type', [
  domainEvent.extend({
    type: z.literal('turnStarted'),
    payload: z.object({
      zoneId: z.string(),
      actionPoints: z.int().nonnegative(),
    }),
  }),
  domainEvent.extend({
    type: z.literal('turnEnded'),
    payload: z.object({
      reason: z.enum(['passed', 'dimensionChanged', 'frozen']),
    }),
  }),
  domainEvent.extend({
    type: z.literal('moved'),
    payload: z.object({
      fromZoneId: z.string(),
      traversedZoneIds: z.array(z.string()).min(1),
    }),
  }),
  domainEvent.extend({
    type: z.literal('randomEventStarted'),
    payload: z.object({ encounterId: z.string(), zoneId: z.string() }),
  }),
  domainEvent.extend({
    type: z.literal('randomEventRevealed'),
    payload: z.object({
      encounterId: z.string(),
      cardId: z.string(),
      cardTitle: z.string(),
    }),
  }),
  domainEvent.extend({
    type: z.literal('randomEventPhaseChanged'),
    payload: z.object({
      encounterId: z.string(),
      phase: z.enum(['success', 'setback']),
    }),
  }),
  domainEvent.extend({
    type: z.literal('randomEventEnded'),
    payload: randomEventResultSchema.pick({
      encounterId: true,
      cardId: true,
      resolution: true,
      cause: true,
    }),
  }),
  /** FEAT-58: sem compras, serviços nem preços. */
  domainEvent.extend({
    type: z.enum(['marketVisited', 'blacksmithVisited']),
    payload: z.object({ zoneId: z.string() }),
  }),
  domainEvent.extend({
    type: z.literal('recovered'),
    payload: z.object({ zoneId: z.string(), healed: z.boolean() }),
  }),
  domainEvent.extend({
    type: z.literal('tradeOpened'),
    payload: tradeReferenceSchema,
  }),
  domainEvent.extend({
    type: z.literal('tradeResolved'),
    payload: tradeResolutionSchema,
  }),
  domainEvent.extend({
    type: z.literal('combatUpdated'),
    payload: z.object({
      update: combatUpdateSchema,
      combatUpdateIndex: z.int().nonnegative(),
    }),
  }),
])

export type DomainEvent = z.infer<typeof domainEventSchema>
const domainEvents = z.array(domainEventSchema).optional()

export const partySessionResponseSchema = partySchema
  .extend({ domainEvents })
  .refine(
    ({ revision, domainEvents }) =>
      (revision === undefined) === (domainEvents === undefined),
    {
      path: ['domainEvents'],
    },
  )
export type PartySessionResponse = z.infer<typeof partySessionResponseSchema>

// Apenas o POST projeta o lote transitório. Respostas anteriores à FEAT-13 o omitem.
export const partyActionResponseSchema = partySchema
  .extend({
    revision: z.int().nonnegative().optional(),
    tradeResult: tradeResolutionSchema.optional(),
    combatUpdates: z.array(combatUpdateSchema).optional(),
    domainEvents,
  })
  .refine(
    ({ revision, domainEvents }) =>
      (revision === undefined) === (domainEvents === undefined) &&
      (revision !== 0 || domainEvents?.length === 0),
    { path: ['domainEvents'] },
  )
  .refine(
    ({ revision, members, combatUpdates }) =>
      combatUpdates !== undefined ||
      revision === 0 ||
      (revision === undefined && members.every(({ kind }) => kind === 'human')),
    {
      path: ['combatUpdates'],
      message: 'Required for parties with AI helpers',
    },
  )
  .refine(
    ({ domainEvents, combatUpdates }) =>
      domainEvents?.every(
        (event) =>
          event.type !== 'combatUpdated' ||
          JSON.stringify(event.payload.update) ===
            JSON.stringify(combatUpdates?.[event.payload.combatUpdateIndex]),
      ) ?? true,
    {
      path: ['domainEvents'],
      message: 'Combat event must match its indexed update',
    },
  )
export type PartyActionResponse = z.infer<typeof partyActionResponseSchema>

export const partySummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: partyStatusSchema,
  characterNames: z.array(z.string()),
  createdAt: z.iso.datetime(),
  savedAt: z.iso.datetime(),
  /** FEAT-48: `null` no save congelado e enquanto a sucessora não é preparada. */
  currentDimension: z
    .object({
      dimensionCardId: z.string(),
      name: z.string(),
      collectionId: z.string(),
      collectionName: z.string(),
      round: z.number().int().min(1),
      playTimeSeconds: nonNegativeInt,
    })
    .nullable(),
  completedDimensionCount: nonNegativeInt,
})
export type PartySummary = z.infer<typeof partySummarySchema>

export const partyInvalidDetailsSchema = z.object({
  fields: z.array(
    z.object({
      field: z
        .enum([
          'name',
          'characterName',
          'playerClass',
          'avatarId',
          'build',
          'members',
          'aiHelperCount',
          'techniqueAttribute',
        ])
        .nullable(),
      reason: z.enum([
        'invalidBody',
        'required',
        'notString',
        'blank',
        'tooLong',
        'unknownClass',
        'unknownAvatar',
        'belowMinPlayers',
        'aboveMaxPlayers',
        'notInteger',
        'outOfRange',
        'deckTooSmall',
        'deckLockNotMet',
        'notStandardBasic',
        'unknownCard',
        'notArray',
        'invalidItem',
        'notNonNegativeInteger',
        'duplicateCard',
        'unknownKey',
        'notEssential',
      ]),
    }),
  ),
})
export type PartyInvalidDetails = z.infer<typeof partyInvalidDetailsSchema>

/** `400 PARTY_INVALID` com `details` já validado. */
export class PartyInvalidError extends ApiError {
  readonly fields: PartyInvalidDetails['fields']

  constructor(message: string, details: PartyInvalidDetails) {
    super('PARTY_INVALID', message, details)
    this.name = 'PartyInvalidError'
    this.fields = details.fields
  }
}

export const dimensionInvalidDetailsSchema = z.object({
  /** `null` quando não há Carta de Dimensão publicada. */
  dimensionCardId: z.string().nullable(),
  /** Textos pt-BR prontos (D-38, D-48). */
  problems: z.array(z.string()),
})
export type DimensionInvalidDetails = z.infer<
  typeof dimensionInvalidDetailsSchema
>

/** `409 DIMENSION_INVALID` com `details` já validado (REQ-29). */
export class DimensionInvalidError extends ApiError {
  readonly dimensionCardId: string | null
  readonly problems: string[]

  constructor(message: string, details: DimensionInvalidDetails) {
    super('DIMENSION_INVALID', message, details)
    this.name = 'DimensionInvalidError'
    this.dimensionCardId = details.dimensionCardId
    this.problems = details.problems
  }
}

export const partiesKey = ['parties'] as const

const partyCreationOptionsSchema = z.object({
  minPlayers: z.number().int().positive(),
  maxPlayers: z.number().int().positive(),
})
export type PartyCreationOptions = z.infer<typeof partyCreationOptionsSchema>

export function usePartyCreationOptions(): UseQueryResult<
  PartyCreationOptions,
  Error
> {
  return useQuery({
    queryKey: ['partyCreationOptions'],
    staleTime: 0,
    queryFn: async () =>
      partyCreationOptionsSchema.parse(
        await requestJson('GET', '/parties/creation-options'),
      ),
    retry: false,
  })
}

/** `details` de um erro esperado validado; fora do contrato → erro genérico. */
export function parseDetails<T>(error: ApiError, schema: z.ZodType<T>): T {
  const details = schema.safeParse(error.details)
  if (!details.success) {
    throw new Error(`${error.code} com details fora do contrato`, {
      cause: error,
    })
  }
  return details.data
}

export const partyPageSizes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50] as const
export type PartyPageSize = (typeof partyPageSizes)[number]

export const partyPageSchema = z.object({
  items: z.array(partySummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.literal(partyPageSizes),
})
export type PartyPage = z.infer<typeof partyPageSchema>

export type PartySort =
  | 'dimension'
  | 'members'
  | 'round'
  | 'playTimeSeconds'
  | 'completedDimensionCount'
  | 'savedAt'
  | 'createdAt'
  | 'name'
  | 'status'

/** Consulta de `GET /parties`; campo ausente ou vazio não vai na URL. */
export interface PartyQuery {
  q?: string
  character?: string
  status?: PartyStatus
  savedFrom?: string
  savedTo?: string
  sort?: PartySort
  order?: 'asc' | 'desc'
  page?: number
  pageSize?: PartyPageSize
}

const partyQueryFields = [
  'q',
  'character',
  'status',
  'savedFrom',
  'savedTo',
  'sort',
  'order',
  'page',
  'pageSize',
] as const satisfies readonly (keyof PartyQuery)[]

function partiesPath(query: PartyQuery): string {
  const params = new URLSearchParams()
  for (const field of partyQueryFields) {
    const value = query[field]
    if (value === undefined || value === '') continue
    params.set(field, String(value))
  }
  const search = params.toString()
  return search ? `/parties?${search}` : '/parties'
}

export const partyQueryInvalidDetailsSchema = z.object({
  fields: z.array(
    z.object({
      field: z.enum([
        'status',
        'savedFrom',
        'savedTo',
        'sort',
        'order',
        'page',
        'pageSize',
      ]),
      reason: z.enum(['invalidValue', 'invalidDate', 'rangeInverted']),
    }),
  ),
})
export type PartyQueryInvalidDetails = z.infer<
  typeof partyQueryInvalidDetailsSchema
>

/** `400 PARTY_QUERY_INVALID` com `details` já validado. */
export class PartyQueryInvalidError extends ApiError {
  readonly fields: PartyQueryInvalidDetails['fields']

  constructor(message: string, details: PartyQueryInvalidDetails) {
    super('PARTY_QUERY_INVALID', message, details)
    this.name = 'PartyQueryInvalidError'
    this.fields = details.fields
  }
}

async function getParties(query: PartyQuery): Promise<PartyPage> {
  try {
    return partyPageSchema.parse(await requestJson('GET', partiesPath(query)))
  } catch (error) {
    if (error instanceof ApiError && error.code === 'PARTY_QUERY_INVALID') {
      throw new PartyQueryInvalidError(
        error.message,
        parseDetails(error, partyQueryInvalidDetailsSchema),
      )
    }
    throw error
  }
}

async function createParty(request: CreatePartyRequest): Promise<Party> {
  try {
    return partySchema.parse(await requestJson('POST', '/parties', request))
  } catch (error) {
    if (error instanceof ApiError && error.code === 'PARTY_INVALID') {
      throw new PartyInvalidError(
        error.message,
        parseDetails(error, partyInvalidDetailsSchema),
      )
    }
    if (error instanceof ApiError && error.code === 'DIMENSION_INVALID') {
      throw new DimensionInvalidError(
        error.message,
        parseDetails(error, dimensionInvalidDetailsSchema),
      )
    }
    throw error
  }
}

function partyPath(partyId: string): string {
  return `/parties/${encodeURIComponent(partyId)}`
}

/** Uma página de saves, na ordem recebida; a anterior fica visível enquanto a nova chega. */
export function useParties(
  query: PartyQuery = {},
  enabled = true,
): UseQueryResult<PartyPage, Error> {
  return useQuery({
    enabled,
    queryKey: [...partiesKey, 'list', query],
    queryFn: () => getParties(query),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
  })
}

export async function getParty(partyId: string): Promise<Party> {
  return partySchema.parse(await requestJson('GET', partyPath(partyId)))
}

/** Um grupo (`GET /parties/:partyId`); `null` deixa a consulta parada. */
export function useParty(
  partyId: string | null,
  enabled = true,
): UseQueryResult<Party, Error> {
  return useQuery({
    queryKey: [...partiesKey, partyId],
    queryFn: () => getParty(partyId ?? ''),
    enabled: partyId !== null && enabled,
    retry: false,
    staleTime: 0,
  })
}

/**
 * Cria o grupo, já preparado; erro de campo vira `PartyInvalidError` e
 * dimensão inválida vira `DimensionInvalidError`.
 */
export function useCreateParty(): UseMutationResult<
  Party,
  Error,
  CreatePartyRequest
> {
  return useMutation({ mutationFn: createParty, retry: false })
}

/** Continuar: abre (ou mantém) a sessão do grupo. */
export function useStartSession(
  partyId: string,
  reconcile?: (response: PartySessionResponse) => Promise<PartySessionResponse>,
): UseMutationResult<PartySessionResponse, Error, string | void> {
  return useMutation({
    mutationFn: async (idempotencyKey) => {
      const response = partySessionResponseSchema.parse(
        await requestJson(
          'POST',
          `${partyPath(partyId)}/session`,
          undefined,
          idempotencyKey === undefined
            ? undefined
            : { 'Idempotency-Key': idempotencyKey },
        ),
      )
      return reconcile ? reconcile(response) : response
    },
    retry: false,
  })
}

/** Intenção de jogo (CONTRATO §1.6); as FEATs seguintes acrescentam variantes. */
export type PartyAction =
  | QuestAction
  | TradeAction
  | MoveAction
  | { type: 'saveRespawnPoint' }
  | CompleteDimensionAction
  | EndTurnAction
  | RecoverAction
  | AdjustDeckAction
  | PrepareAction
  | UseVaultAction
  | ScavengeAction
  | VisitMarketAction
  | VisitBlacksmithAction
  | ArtificerWorkshopAction
  | RandomEventAction
  | ResolveRewardAction
  | CombatAction
  | CombatDecisionAction
  | ResolveTriggeredEffectAction
  | ResolveEffectChoiceAction
  | SpecializationAction

/** FEAT-60: ações que abrem a janela de escolha (REQ-372). */
export type SpecializationAction =
  | { type: 'inspectDeck' }
  | { type: 'rollTwice' }
  /** Duas unidades de material; o mesmo id pode se repetir. */
  | { type: 'transmute'; cardIds: string[] }

/** Movimentar (README 12.2); `zoneId` vem de `moveTargets`. */
export interface MoveAction {
  type: 'move'
  zoneId: string
  /** FEAT-18: zona do meio; só com montaria. */
  viaZoneId?: string
}

export interface CompleteDimensionAction {
  type: 'completeDimension'
}

/** Encerrar a vez (README 11.1); sem campos. */
export interface EndTurnAction {
  type: 'endTurn'
}

/** Recuperar (README 12.2, 12.5): opções (a), (b), (c) e sem cartas (FEAT-51). */
export interface RecoverAction {
  type: 'recover'
  option: 'drawToHand' | 'shuffleHand' | 'shuffleDiscard' | 'none'
}

/** Ajustar deck (README 4.4, 6.3): a build nova inteira. */
export interface AdjustDeckAction {
  type: 'adjustDeck'
  build: CardCopies[]
}

/** Preparar (README 12.2, parte a): equipar uma carta ou guardar um slot. */
export type PrepareAction =
  | { type: 'prepare'; operation: 'equip'; cardId: string }
  | ({
      type: 'prepare'
      operation: 'useAbility'
      abilityId: string
      payment?: EventPayment
      amplify?: AbilityAmplifyRequest
    } & AbilitySource)
  | { type: 'prepare'; operation: 'unequip'; slot: EquipmentSlot }
  | {
      type: 'prepare'
      operation: 'activate'
      cardId: string
      effectIndex: number
      payment?: { handCards: string[] }
      /** FEAT-60: um de `allyTargetIds`; ausente = quem usa. */
      targetMemberId?: string
    }
  /** FEAT-16: abre 1 booster do inventário (README 24.3). */
  | { type: 'prepare'; operation: 'openBooster'; cardId: string }
  /** FEAT-18 (Apêndice B U1): gratuita; `inventorySlotIndex` escolhe a cópia de equipamento. */
  | {
      type: 'prepare'
      operation: 'transferMount'
      direction: 'toMount' | 'fromMount'
      space: 'inventory' | 'tcgFolder'
      cardId: string
      quantity: number
      inventorySlotIndex?: number
    }
  /** FEAT-53 (README 8.9): `discardCopyIds` são cópias da mão. */
  | {
      type: 'prepare'
      operation: 'useClassTechnique'
      playerClass: PlayerClass
      discardCopyIds: string[]
    }

/** Usar cofre (README 6.4, 12.2): lote aplicado em ordem pelo backend (D-59). */
export interface UseVaultAction {
  type: 'useVault'
  operations: VaultOperation[]
}

/** Uma operação do lote do Usar cofre (CONTRATO §3 FEAT-32). */
export type VaultOperation =
  | { operation: 'store'; cardId: string; quantity: number }
  | { operation: 'take'; cardId: string; quantity: number }
  | { operation: 'storeGold'; amount: number }
  | { operation: 'takeGold'; amount: number }
  | { operation: 'discard'; cardId: string; quantity: number }
  | { operation: 'saveDeck'; cards: CardCopies[] }
  | { operation: 'unpackDeck'; deckIndex: number }
  | { operation: 'swapBuild'; deckIndex: number }
  | { operation: 'editBuild'; build: CardCopies[] }
  /** FEAT-16: abre 1 booster de `vault.slots`. */
  | { operation: 'openBooster'; cardId: string }

/** Vasculhar (README 12.6); `cardId` vem de `scavengeTargets`. */
export interface ScavengeAction {
  type: 'scavenge'
  cardId: string
}

const actionNotAllowedDetails = z.object({
  reason: z.enum([
    'notConnected',
    'noActionPoints',
    'notOwned',
    'copyLimitExceeded',
    'buildBelowMinimum',
    'tcgFolderFull',
    // FEAT-10
    'notInInventory',
    'notEquipment',
    'peakRequirementNotMet',
    'classRestricted',
    'shieldBlocked',
    'inventoryFull',
    'slotEmpty',
    // FEAT-32
    'zoneActionUnavailable',
    'notInTcgFolder',
    'notStorable',
    'notInVault',
    'vaultFull',
    'notEnoughGold',
    'vaultGoldFull',
    'notEnoughVaultGold',
    'purseFull',
    'notAttribute',
    'deckSlotsFull',
    'deckNotFound',
    'notScavengeable',
    // FEAT-11
    'equipmentNotInUse',
    'effectNotFound',
    'notActivatable',
    'notActivatableYet',
    'notEnoughVigor',
    'notEnoughLife',
    'notEnoughPeak',
    'paymentInvalid',
    'paymentRestricted', // REQ-195
    'minimumNotMet',
    'attributeNotInDiscard',
    'choicePending',
    'eventDeckEmpty',
    'staleEncounter',
    'wrongEventPhase',
    'eventPaymentStarted',
    'escapeForbidden',
    'requirementPaid',
    'requirementNotPayable',
    'requirementsNotPaid',
    'eventMinimumNotMet',
    'staleReward',
    'rewardDoesNotFit',
    'combatInProgress',
    'staleCombat',
    'staleCombatTurn',
    'wrongCombatPhase',
    'combatTargetUnavailable',
    'combatAbilityUnavailable',
    'playerDown',
    'staleTriggeredEffectChoice',
    'combatDecisionExpired',
    'combatRecruitmentClosed',
    'combatDecisionNotOwned',
    'combatCandidateIneligible',
    'combatOrderInvalid',
    'combatDecisionPending',
    'triggeredEffectUnavailable',
    'questOfferUnavailable',
    'questNotOpen',
    'questWrongStage',
    'questWrongZone',
    'questObjectivesIncomplete',
    'questLimitReached',
    'genericQuestAlreadyOpen',
    'questClassIneligible',
    'questSpecializationIneligible',
    'questPeakTooLow',
    // FEAT-16
    'notInMarketStock',
    'notMarketBooster',
    'singlesUnavailable',
    'showcaseSlotNotFound',
    'showcaseSlotEmpty',
    'notLotMultiple',
    'notBooster',
    'boosterEmpty',
    // FEAT-17
    'artificerInactive',
    'equipmentNotFound',
    'notBroken',
    'equipmentBroken',
    'notRefinable',
    'refinementMaterialsMissing',
    'refineLevelMax',
    'refineLevelTooHigh',
    'realignNotAvailable',
    'notRealignable',
    'alreadyRealigned',
    'modifierIndexInvalid',
    'enchantNotAvailable',
    'enchantmentNotOffered',
    'notEnchantable',
    'enchantSlotUnavailable',
    'replaceIndexRequired',
    'replaceIndexInvalid',
    'recipeMissing',
    'materialsMissing',
    // FEAT-18
    'noCompletion',
    'notCompletionZone',
    'completionRequirementNotMet',
    'noMount',
    'mountAlreadyOwned',
    'mountNotOffered',
    'mountNotEmpty',
    'notYourTurn',
    'staleTradeRevision',
    'tradeTargetUnavailable',
    'tradeOfferUnavailable',
    'staleTrade',
    // FEAT-42
    'notAmplifiable',
    'amplifyUnitsExceeded',
    'notEnoughAmplifyCost',
    // FEAT-52
    'boostCardNotInHand',
    'boostCardNotEligible',
    'boostForbidden', // FEAT-59
    // FEAT-53
    'techniqueUnavailable',
    'notInHand',
    // FEAT-60
    'staleEffectChoice',
    'effectChoiceInvalid',
    'targetUnavailable',
  ]),
  questId: z.string().optional(),
  questCardId: z.string().optional(),
  classId: playerClassSchema.optional(),
  specializationId: z.string().optional(),
  checks: z.array(eventMinimumCheckSchema).optional(),
  /** Carta envolvida na recusa, inclusive `paymentInvalid` (FEAT-11). */
  cardId: z.string().optional(),
  /** FEAT-32, FEAT-16 e FEAT-17: nos lotes (cofre, mercado, ferreiro), índice da operação recusada (a partir de 0). */
  operationIndex: nonNegativeInt.optional(),
  memberId: z.string().min(1).optional(),
  cause: tradeUnavailableCauseSchema.optional(),
})
export const actionNotAllowedDetailsSchema = actionNotAllowedDetails.refine(
  ({ reason, memberId, cause }) =>
    reason !== 'tradeOfferUnavailable' ||
    (memberId !== undefined && cause !== undefined),
  { path: ['reason'] },
)
export type ActionNotAllowedDetails = z.infer<
  typeof actionNotAllowedDetailsSchema
>

/** `409 ACTION_NOT_ALLOWED` com `details` já validado (REQ-42). */
export class ActionNotAllowedError extends ApiError {
  readonly reason: ActionNotAllowedDetails['reason']
  readonly cardId: string | undefined
  readonly operationIndex: number | undefined
  readonly checks: ActionNotAllowedDetails['checks']
  readonly memberId: ActionNotAllowedDetails['memberId']
  readonly cause: ActionNotAllowedDetails['cause']

  constructor(message: string, details: ActionNotAllowedDetails) {
    super('ACTION_NOT_ALLOWED', message, details)
    this.name = 'ActionNotAllowedError'
    this.reason = details.reason
    this.cardId = details.cardId
    this.operationIndex = details.operationIndex
    this.checks = details.checks
    this.memberId = details.memberId
    this.cause = details.cause
  }
}

export async function takePartyAction(
  partyId: string,
  { idempotencyKey, ...action }: PartyActionRequest,
): Promise<PartyActionResponse> {
  try {
    const quest = questActionSchema.safeParse(action)
    return partyActionResponseSchema.parse(
      await requestJson(
        'POST',
        `${partyPath(partyId)}/actions`,
        quest.success ? quest.data : action,
        idempotencyKey === undefined
          ? undefined
          : { 'Idempotency-Key': idempotencyKey },
      ),
    )
  } catch (error) {
    if (error instanceof ApiError && error.code === 'ACTION_NOT_ALLOWED') {
      throw new ActionNotAllowedError(
        error.message,
        parseDetails(error, actionNotAllowedDetailsSchema),
      )
    }
    throw error
  }
}

export type PartyActionRequest = PartyAction & { idempotencyKey?: string }

/**
 * Envia uma intenção (`POST /parties/:partyId/actions`) e entrega o `Party`
 * já com o efeito; erros §1.4 chegam como `ApiError`, e `ACTION_NOT_ALLOWED`
 * como `ActionNotAllowedError` com o motivo (D-55, D-57).
 */
export function usePartyAction(
  partyId: string,
  reconcile?: (response: PartyActionResponse) => Promise<PartyActionResponse>,
): UseMutationResult<PartyActionResponse, Error, PartyActionRequest> {
  return useMutation({
    mutationFn: async (action: PartyActionRequest) => {
      const response = await takePartyAction(partyId, action)
      return reconcile ? reconcile(response) : response
    },
    retry: false,
  })
}

/**
 * Prévia do Reforço (FEAT-52); sem cartas, a consulta fica parada. Nada fica em
 * cache: um efeito usado no mesmo turno muda o ataque.
 */
export function useAttackBoostPreview(
  partyId: string,
  request: AttackBoostPreviewRequest,
): UseQueryResult<AttackBoostPreview, Error> {
  return useQuery({
    queryKey: ['attackBoostPreview', partyId, request],
    queryFn: async () =>
      attackBoostPreviewSchema.parse(
        await requestJson(
          'POST',
          `${partyPath(partyId)}/combat/attack-boost-preview`,
          request,
        ),
      ),
    enabled: request.boostCopyIds.length > 0,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  })
}

/** Encerra a sessão; o sucesso invalida `useParties`. */
export function useEndSession(
  partyId: string,
): UseMutationResult<Party, Error, void> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () =>
      partySchema.parse(
        await requestJson('POST', `${partyPath(partyId)}/session/end`),
      ),
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: partiesKey }),
  })
}

export type PlayTimeState = 'active' | 'paused'

/**
 * Aviso de tempo da partida (FEAT-48, REQ-318); o backend faz a conta.
 * `keepalive`: o `paused` sai mesmo com a aba fechando.
 */
export async function sendPlayTime(
  partyId: string,
  state: PlayTimeState,
): Promise<void> {
  await requestJson(
    'POST',
    `${partyPath(partyId)}/play-time`,
    { state },
    undefined,
    { keepalive: true },
  )
}

/** Resumo da conclusão visto (REQ-319): o backend apaga o tempo. */
export async function acknowledgeDimensionCompletion(
  partyId: string,
): Promise<void> {
  await requestJson(
    'POST',
    `${partyPath(partyId)}/dimension-completion/acknowledge`,
  )
}

/** Abandona o grupo (`204`); sucesso ou erro invalida `useParties`. */
export function useAbandonParty(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (partyId: string) => {
      await requestJson('DELETE', partyPath(partyId))
    },
    retry: false,
    onSettled: () => queryClient.invalidateQueries({ queryKey: partiesKey }),
  })
}
