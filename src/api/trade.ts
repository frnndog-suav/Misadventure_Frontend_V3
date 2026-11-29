import { z } from 'zod'
import { equipmentStateSchema } from './blacksmith'

const id = z.string().min(1)
const count = z.int().nonnegative()
const item = { cardId: id, copies: z.int().positive() }
const indexed = z.strictObject({
  ...item,
  space: z.enum(['inventory', 'mountInventory']),
  slotIndex: count,
})
const unindexed = z.strictObject({
  ...item,
  space: z.enum(['tcgFolder', 'mountTcgFolder', 'completionItems']),
})

const tradeItemSchema = z.union([indexed, unindexed])
const tradeSideSchema = z
  .strictObject({
    gold: count,
    items: z.array(tradeItemSchema),
  })
  .refine(
    ({ items }) => {
      const origins = items.map((item) =>
        JSON.stringify([
          item.space,
          'slotIndex' in item ? item.slotIndex : item.cardId,
        ]),
      )
      return new Set(origins).size === items.length
    },
    { path: ['items'], message: 'Duplicate trade origin' },
  )

const negotiate = z
  .strictObject({
    type: z.literal('negotiate'),
    inviteeMemberId: id,
    expectedRevision: z.int().positive(),
    offered: tradeSideSchema,
    requested: tradeSideSchema,
  })
  .refine(
    ({ offered, requested }) =>
      offered.gold > 0 ||
      requested.gold > 0 ||
      offered.items.length > 0 ||
      requested.items.length > 0,
    { path: ['offered'], message: 'Trade requires a transfer' },
  )

export const tradeDecisionActionTypes = [
  'respondToTrade',
  'cancelTrade',
] as const
export const tradeActionTypes = [
  'negotiate',
  ...tradeDecisionActionTypes,
] as const
export const tradeActionSchema = z.discriminatedUnion('type', [
  negotiate,
  z.strictObject({
    type: z.literal('respondToTrade'),
    tradeId: id,
    accept: z.boolean(),
  }),
  z.strictObject({ type: z.literal('cancelTrade'), tradeId: id }),
])
export type TradeAction = z.infer<typeof tradeActionSchema>
export type TradeItem = z.infer<typeof tradeItemSchema>
export type TradeSide = z.infer<typeof tradeSideSchema>

const tradeItemViewSchema = z.union([
  indexed.extend({ equipmentState: equipmentStateSchema.optional() }),
  unindexed,
])
const tradeSideViewSchema = z.object({
  gold: count,
  items: z.array(tradeItemViewSchema),
})
const tradeMemberOptions = tradeSideViewSchema.extend({ memberId: id })
export const tradeOptionsSchema = z.object({
  initiator: tradeMemberOptions,
  targets: z.array(tradeMemberOptions),
})
export const pendingTradeSchema = z.object({
  id,
  initiatorMemberId: id,
  inviteeMemberId: id,
  offered: tradeSideViewSchema,
  requested: tradeSideViewSchema,
  decisionDeadlineAt: z.null(),
  availableActions: z.array(z.enum(tradeDecisionActionTypes)),
})
export const tradeReferenceSchema = z.object({
  tradeId: id,
  initiatorMemberId: id,
  inviteeMemberId: id,
})
export const tradeResolutionSchema = tradeReferenceSchema.extend({
  outcome: z.enum(['accepted', 'declined', 'cancelled']),
})
export const tradeUnavailableCauseSchema = z.enum([
  'assetUnavailable',
  'inventoryFull',
  'tcgFolderFull',
  'purseFull',
])
export type TradeItemView = z.infer<typeof tradeItemViewSchema>
export type TradeSideView = z.infer<typeof tradeSideViewSchema>
export type TradeMemberOptions = z.infer<typeof tradeMemberOptions>
export type TradeOptions = z.infer<typeof tradeOptionsSchema>
export type PendingTrade = z.infer<typeof pendingTradeSchema>
export type TradeReference = z.infer<typeof tradeReferenceSchema>
export type TradeResolution = z.infer<typeof tradeResolutionSchema>
