import { z } from 'zod'
import {
  combatEventCardSchema,
  modifierValuesSchema,
  type PlayerClass,
} from './catalog'
import { playerStatusSchema } from './effects'
import type { EventPayment } from './randomEvents'
import {
  elementSchema,
  enemyInfoSchema,
  equipmentSlotSchema,
  playerClassSchema,
} from './vocabulary'

const id = z.string()
const count = z.number().int().nonnegative()
const positive = count.min(1)
const costFields = z.object({ costIndex: count, text: z.string() })
const paymentCostSchema = z.discriminatedUnion('type', [
  costFields.extend({ type: z.literal('automatic') }),
  costFields.extend({
    type: z.literal('handCards'),
    count: positive,
    eligibleCopyIds: z.array(id),
  }),
  costFields.extend({
    type: z.literal('equipmentSlots'),
    count: positive,
    eligibleSlots: z.array(equipmentSlotSchema),
  }),
  costFields.extend({
    type: z.literal('resources'),
    count: positive,
    eligibleResources: z.array(z.object({ cardId: id, maxCopies: positive })),
  }),
])
const optionSchema = z.object({
  targetIds: z.array(id),
  vigorCost: count,
  paymentCosts: z.array(paymentCostSchema),
})
/** FEAT-42: o que o jogador consegue pagar do Amplificar agora (README 17.2, regra 8). */
export const abilityAmplifyOptionSchema = z.object({
  maxUnits: positive,
  payableUnits: count,
  /** Custos de UMA unidade; `handCards.count` é por unidade. */
  unitPaymentCosts: z.array(paymentCostSchema),
  text: z.string(),
})
export type AbilityAmplifyOption = z.infer<typeof abilityAmplifyOptionSchema>
const abilityOptionSchema = optionSchema.extend({
  abilityId: id,
  /** Ausente (backend anterior à FEAT-42) = `null`. */
  amplify: abilityAmplifyOptionSchema.nullable().default(null),
})
/** Exatamente uma origem: slot de equipamento ou a montaria (FEAT-18). */
export const combatAbilityOptionSchema = z.union([
  abilityOptionSchema.extend({
    equipmentSlot: equipmentSlotSchema,
    mountAbility: z.undefined().optional(),
  }),
  abilityOptionSchema.extend({
    equipmentSlot: z.undefined().optional(),
    mountAbility: z.literal(true),
  }),
])
export type CombatAbilityOption = z.infer<typeof combatAbilityOptionSchema>
const originFields = { cardId: id, effectIndex: count }
const inventoryOrigin = z.object({
  ...originFields,
  type: z.literal('inventory'),
})
const equipmentOrigin = z.object({
  ...originFields,
  type: z.literal('equipment'),
  equipmentSlot: equipmentSlotSchema,
})
const mountOrigin = z.object({ ...originFields, type: z.literal('mount') })
/** FEAT-60. */
const specializationOrigin = z.object({
  type: z.literal('specialization'),
  classId: playerClassSchema,
  specializationId: id,
  effectIndex: count,
})
const effectFields = { effectId: id, text: z.string() }
const effectOptionSchema = optionSchema.extend({
  ...effectFields,
  origin: z.discriminatedUnion('type', [
    inventoryOrigin,
    equipmentOrigin,
    mountOrigin,
    specializationOrigin,
  ]),
})
const triggeredOptionSchema = z.object({
  ...effectFields,
  origin: z.discriminatedUnion('type', [
    inventoryOrigin,
    equipmentOrigin,
    equipmentOrigin.extend({
      type: z.literal('equipmentAbility'),
      abilityId: id,
    }),
    mountOrigin,
    mountOrigin.extend({ type: z.literal('mountAbility'), abilityId: id }),
    specializationOrigin,
  ]),
})
export const triggeredEffectChoiceSchema = z.object({
  choiceId: id,
  memberId: id,
  decisionDeadlineAt: z.iso.datetime().nullable(),
  effects: z.array(
    z.discriminatedUnion('mode', [
      triggeredOptionSchema.extend({
        mode: z.literal('automatic'),
        paymentCosts: z.tuple([]),
      }),
      triggeredOptionSchema.extend({
        mode: z.literal('optional'),
        paymentCosts: z.array(paymentCostSchema),
        canPay: z.boolean(),
      }),
    ]),
  ),
})

/** FEAT-60 (REQ-371): escolha que um efeito de especialização pede. */
const choiceOption = z.object({ optionId: id })
export const effectChoiceSchema = z.object({
  choiceId: id,
  memberId: id,
  origin: specializationOrigin,
  text: z.string(),
  options: z.array(
    z.discriminatedUnion('type', [
      choiceOption.extend({
        type: z.literal('element'),
        element: elementSchema,
      }),
      choiceOption.extend({
        type: z.enum(['attributeCard', 'eventCard']),
        cardId: id,
      }),
      choiceOption.extend({
        type: z.literal('die'),
        roll: positive.max(20),
      }),
      choiceOption.extend({
        type: z.literal('material'),
        cardId: id,
        inputs: z.array(id),
      }),
    ]),
  ),
  min: count,
  max: count,
  /** A ordem de `optionIds` conta. */
  ordered: z.boolean(),
  canDecline: z.boolean(),
})
export type EffectChoice = z.infer<typeof effectChoiceSchema>

export type ResolveEffectChoiceAction = {
  type: 'resolveEffectChoice'
  choiceId: string
} & ({ decision: 'choose'; optionIds: string[] } | { decision: 'decline' })

const decision = z.object({ id, combatId: id, memberId: id })
/** Antes do primeiro ciclo (T-336); ausente só em recibos anteriores. */
const recruitment = decision.extend({ card: combatEventCardSchema.optional() })
export const pendingCombatDecisionSchema = z.discriminatedUnion('type', [
  recruitment.extend({
    type: z.literal('roster'),
    candidateMemberIds: z.array(id),
  }),
  recruitment.extend({
    type: z.literal('invite'),
    initiatorMemberId: id,
    cardTitle: z.string(),
  }),
  recruitment.extend({
    type: z.literal('order'),
    defaultMemberIds: z.array(id),
    alternativeMemberOrders: z.array(z.array(id)),
  }),
  decision.extend({ type: z.literal('turn'), turnId: id }),
  decision.extend({
    type: z.literal('reward'),
    rewardId: id,
    rotationPosition: positive.optional(),
  }),
])

/** FEAT-50: o que o ator tem mas não pode usar agora, com o motivo pronto. */
const blocked = z.object({
  /** `null` = bloqueada para todos os oponentes. */
  targetId: id.nullable(),
  reasonText: z.string(),
})
const blockedAbility = blocked.extend({
  type: z.literal('ability'),
  abilityId: id,
})
export const combatUnavailableOptionSchema = z.union([
  blocked.extend({ type: z.literal('attack') }),
  blockedAbility.extend({
    equipmentSlot: equipmentSlotSchema,
    mountAbility: z.undefined().optional(),
  }),
  blockedAbility.extend({
    equipmentSlot: z.undefined().optional(),
    mountAbility: z.literal(true),
  }),
  blocked.extend({
    ...effectFields,
    type: z.literal('effect'),
    origin: effectOptionSchema.shape.origin,
  }),
])
export type CombatUnavailableOption = z.infer<
  typeof combatUnavailableOptionSchema
>

const condition = z.enum(['standing', 'knockedOut', 'escaped'])

export const combatStateSchema = z.object({
  finalBoss: z.boolean().default(false),
  id,
  cardId: id.optional(),
  card: combatEventCardSchema,
  memberId: id,
  participants: z
    .array(
      z.object({ memberId: id, health: count, maxHealth: count, condition }),
    )
    .optional(),
  cycle: positive,
  maxCycles: positive,
  turn: z.object({
    id,
    actorId: id,
    phase: z.enum(['prepare', 'attack']),
    attacksRemaining: count,
  }),
  order: z.array(id),
  enemies: z.array(
    z.object({
      id,
      blockIndex: count,
      health: count,
      maxHealth: count,
      vigor: count.nullable(),
      element: elementSchema.nullable(),
      effectiveModifiers: modifierValuesSchema,
      statuses: z.array(playerStatusSchema),
      /** FEAT-47: fases já iniciadas; ausente (save anterior) = 0. */
      phase: count.default(0),
      announcement: z
        .object({ abilityId: id, targetIds: z.array(id) })
        .nullable()
        .default(null),
      /** FEAT-50: ausente (backend anterior) = nada revelado. */
      revealedInfo: z.array(enemyInfoSchema).default([]),
    }),
  ),
  attackTargetIds: z.array(id),
  /** FEAT-59: alvos que aceitam Reforço; ausente (backend anterior) = todos. */
  boostTargetIds: z.array(id).optional(),
  /** FEAT-52: cartas do Reforço, na ordem da mão; ausente (backend anterior) = nenhuma. */
  boostableCards: z
    .array(z.object({ copyId: id, role: z.enum(['main', 'secondary']) }))
    .default([]),
  abilities: z.array(combatAbilityOptionSchema),
  effects: z.array(effectOptionSchema),
  abilityStates: z.array(
    z.object({
      actorId: id,
      equipmentSlot: equipmentSlotSchema.nullable(),
      mountAbility: z.boolean().default(false),
      abilityId: id,
      cooldownRemaining: count,
      usesRemaining: count,
      charges: count.nullable(),
      /** FEAT-60: cargas pedidas agora; `null` = não é Canalizada. */
      chargesRequired: positive.nullable().default(null),
      active: z.boolean(),
    }),
  ),
  unavailableOptions: z.array(combatUnavailableOptionSchema).default([]),
  escape: z.object({
    vigorCost: count,
    threshold: count,
    automatic: z.boolean(),
    unavailableReason: z.string().nullable(),
  }),
})

/** FEAT-52: prévia do Reforço, pronta para exibir. */
export const attackBoostPreviewSchema = z.object({
  bonusPercent: count,
  capped: z.boolean(),
  attack: count,
  boostedAttack: count,
  parts: z.array(z.object({ percent: count, text: z.string() })),
})
export type AttackBoostPreview = z.infer<typeof attackBoostPreviewSchema>

export type AttackBoostPreviewRequest = CombatTurnAction & {
  boostCopyIds: string[]
  /** FEAT-59. */
  targetId?: string
}

export const combatResultSchema = z.object({
  finalBoss: z.boolean().default(false),
  combatId: id,
  cardId: id,
  memberId: id,
  resolution: z.enum(['victory', 'defeat', 'escaped']),
  cause: z.enum([
    'enemiesDefeated',
    'playerDown',
    'escapeSucceeded',
    'cycleLimit',
  ]),
  playerDown: z.boolean(),
  peakDelta: z.number().int(),
  participants: z
    .array(
      z.object({
        memberId: id,
        condition,
        peakDelta: z.int(),
        vigorDelta: z.int(),
        goldGranted: count,
        rewardIds: z.array(id),
        knockedOut: z.boolean(),
        revived: z.boolean(),
        respawned: z.boolean(),
        skipsNextTurn: z.boolean(),
      }),
    )
    .optional(),
})

const update = z.object({ combatId: id })
const inviteUpdate = update.extend({
  initiatorMemberId: id,
  inviteeMemberId: id,
})
export const combatUpdateSchema = z.discriminatedUnion('type', [
  inviteUpdate.extend({ type: z.literal('combatInviteOpened') }),
  inviteUpdate.extend({
    type: z.literal('combatInviteAnswered'),
    accept: z.boolean(),
  }),
  update.extend({
    type: z.literal('combatRosterConfirmed'),
    initiatorMemberId: id,
    participantMemberIds: z.array(id),
    declinedMemberIds: z.array(id),
  }),
  update.extend({
    type: z.literal('combatParticipantKnockedOut'),
    memberId: id,
  }),
  update.extend({ type: z.literal('combatParticipantRevived'), memberId: id }),
  update.extend({
    type: z.literal('combatRewardDelivered'),
    memberId: id,
    rewardId: id,
  }),
  update.extend({
    type: z.literal('combatStarted'),
    cardId: id,
    cardTitle: z.string(),
    participants: z.array(
      z.discriminatedUnion('type', [
        z.object({ type: z.literal('player'), id, name: z.string() }),
        z.object({
          type: z.literal('enemy'),
          id,
          name: z.string(),
          blockIndex: count,
        }),
      ]),
    ),
  }),
  update.extend({
    type: z.literal('combatTurnStarted'),
    actorId: id,
    turnId: id,
    cycle: positive,
  }),
  update.extend({
    type: z.literal('combatAbilityUsed'),
    actorId: id,
    abilityId: id,
    equipmentSlot: equipmentSlotSchema.nullable(),
    mountAbility: z.boolean().default(false),
    /** FEAT-42: unidades de Amplificar pagas (0 sem Amplificar). */
    amplifiedUnits: count.default(0),
    /** FEAT-50: recibos anteriores não trazem os campos novos. */
    targetIds: z.array(id).optional(),
  }),
  update.extend({
    type: z.literal('combatPhaseEntered'),
    actorId: id,
    phase: positive,
  }),
  update.extend({
    type: z.literal('combatAbilityAnnounced'),
    actorId: id,
    abilityId: id,
    targetIds: z.array(id),
  }),
  update.extend({
    type: z.literal('combatAnnouncementCanceled'),
    actorId: id,
    abilityId: id,
    reason: z.enum(['silenced', 'turnSkipped', 'noTarget', 'unavailable']),
  }),
  update.extend({
    type: z.literal('combatEffectActivated'),
    actorId: id,
    effectId: id,
    /** FEAT-50: recibos anteriores não trazem os três campos. */
    text: z.string().optional(),
    cardId: id.nullable().optional(),
    targetIds: z.array(id).optional(),
  }),
  update.extend({
    type: z.literal('combatHealthChanged'),
    actorId: id.nullable(),
    targetId: id,
    /** O que mudou de fato: cura positiva, perda negativa. */
    amount: z.int(),
    targetHealth: count,
  }),
  update.extend({
    type: z.literal('combatEnemyInfoRevealed'),
    actorId: id,
    targetIds: z.array(id),
    info: z.array(enemyInfoSchema),
  }),
  update.extend({
    type: z.literal('combatAttackBoosted'),
    actorId: id,
    targetId: id,
    cards: z.array(z.object({ copyId: id, cardId: id })),
    bonusPercent: count,
  }),
  update.extend({
    type: z.literal('combatDamageResolved'),
    actorId: id.nullable(),
    targetId: id,
    source: z.enum(['attack', 'ability', 'effect']),
    hit: z.boolean().nullable(),
    damage: count,
    reflectedDamage: count,
    targetHealth: count,
    actorHealth: count.nullable(),
  }),
  update.extend({
    type: z.literal('combatEscapeAttempted'),
    actorId: id,
    naturalRoll: z.number().nullable(),
    total: z.number().nullable(),
    threshold: count,
    vigorSpent: count,
    succeeded: z.boolean(),
  }),
  update.extend({
    type: z.literal('combatGoldRolled'),
    memberId: id,
    text: z.string(),
    roll: positive.max(20),
    minimum: count,
    gold: count,
  }),
  update.extend({ type: z.literal('combatEnded'), result: combatResultSchema }),
])

export const combatActionTypes = [
  'confirmCombatRoster',
  'respondCombatInvite',
  'confirmCombatOrder',
  'activateCombatEffect',
  'useAbility',
  'escapeCombat',
  'combatAttack',
  'endCombatTurn',
  'resolveTriggeredEffect',
] as const

const decisionAction = z.strictObject({
  combatId: id.min(1),
  decisionId: id.min(1),
})
export const combatDecisionActionSchema = z.discriminatedUnion('type', [
  decisionAction.extend({
    type: z.literal('confirmCombatRoster'),
    inviteeMemberIds: z.array(id.min(1)),
  }),
  decisionAction.extend({
    type: z.literal('respondCombatInvite'),
    accept: z.boolean(),
  }),
  decisionAction.extend({
    type: z.literal('confirmCombatOrder'),
    memberIds: z.array(id.min(1)),
  }),
])

export type CombatDecisionAction = z.infer<typeof combatDecisionActionSchema>

/** FEAT-18: habilidade de equipamento em uso ou da montaria, nunca as duas. */
export type AbilitySource =
  | { equipmentSlot: z.infer<typeof equipmentSlotSchema>; mountAbility?: never }
  | { equipmentSlot?: never; mountAbility: true }

type CombatTurnAction = { combatId: string; turnId: string }
type PaidCombatAction = { targetId?: string; payment?: EventPayment }

/** FEAT-42: `payment.handCards` traz as cópias de todas as unidades juntas. */
export type AbilityAmplifyRequest = { units: number; payment?: EventPayment }

export type CombatAction = CombatTurnAction &
  /** FEAT-52: `boostCopyIds` são cópias da mão; ausente = sem Reforço. */
  (
    | { type: 'combatAttack'; targetId: string; boostCopyIds?: string[] }
    | { type: 'endCombatTurn' }
    | { type: 'escapeCombat' }
    /** FEAT-56: fora de `availableActions`; quem libera é `classTechniques`. */
    | {
        type: 'useClassTechnique'
        playerClass: PlayerClass
        discardCopyIds: string[]
      }
    | (PaidCombatAction & {
        type: 'useAbility'
        abilityId: string
        amplify?: AbilityAmplifyRequest
      } & AbilitySource)
    | (PaidCombatAction & { type: 'activateCombatEffect'; effectId: string })
  )

export type ResolveTriggeredEffectAction = {
  type: 'resolveTriggeredEffect'
  choiceId: string
  effectId: string
} & (
  | { decision: 'resolve' | 'decline'; payment?: never }
  | { decision: 'pay'; payment?: EventPayment }
)
