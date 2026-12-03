import { HttpResponse } from 'msw'
import { attributeArtOf, type AttributeCard } from '../api/catalog'
import { cardCopiesSchema, type Party, type PlayerState } from '../api/parties'
import {
  dexterityBasicFixture,
  enduranceBasicFixture,
  strengthBasicFixture,
} from './catalogFixtures'
import { partyInSessionFixture } from './partyFixtures'
import exclusiveArt from '../ui/cards/default-card-art.webp'

const standardCards = [
  dexterityBasicFixture,
  enduranceBasicFixture,
  strengthBasicFixture,
]
const exclusive: AttributeCard = {
  ...(strengthBasicFixture as AttributeCard),
  id: 'fixture.strength-exclusive',
  name: 'Força Exclusiva',
  attributeArt: 'exclusive',
  artAssetId: 'fixture.strength-art',
  imageUrl: exclusiveArt,
}
const synergy: AttributeCard = {
  ...exclusive,
  id: 'fixture.strength-synergy',
  name: 'Força e Resistência',
  rarity: 'uncommon',
  attributeKind: 'synergy',
  attributes: ['strength', 'endurance'],
}
export const attributeBuildCards = [exclusive, synergy]

const standardOffer = standardCards.map(({ id: cardId }) => ({
  cardId,
  maxCopies: null,
}))
const booster = 'fixture.booster'
const modes = ['adjustDeck', 'editBuild', 'prepare', 'useVault'] as const
type Mode = (typeof modes)[number]

function modeOf(id: unknown): Mode | undefined {
  return modes.find((mode) => id === `party-feat38-${mode}`)
}

function withAvailability(player: PlayerState): PlayerState {
  function offer(mode: 'adjustDeck' | 'editBuild') {
    return [
      ...standardOffer,
      ...attributeBuildCards.flatMap((card) => {
        const cardId = card.id
        const inBuild =
          player.build.find((entry) => entry.cardId === cardId)?.copies ?? 0
        const stock =
          mode === 'adjustDeck'
            ? (player.tcgFolder.find((entry) => entry.cardId === cardId)
                ?.copies ?? 0)
            : (player.vault.slots.find((entry) => entry.cardId === cardId)
                ?.quantity ?? 0)
        const owned = inBuild + stock
        const maxCopies =
          card.attributeKind === 'basic' ? owned : Math.min(owned, 4)
        return owned === 0 ? [] : [{ cardId, maxCopies }]
      }),
    ]
  }

  return {
    ...player,
    buildAvailability: {
      adjustDeck: offer('adjustDeck'),
      editBuild: offer('editBuild'),
    },
  }
}

export function attributeBuildParty(id: unknown): Party | undefined {
  const mode = modeOf(id)
  if (mode === undefined) return
  const [member] = partyInSessionFixture.members
  const player = withAvailability({
    ...member.player,
    availableActions:
      mode === 'prepare'
        ? [...member.player.availableActions, 'prepare']
        : member.player.availableActions,
    inventory: mode === 'prepare' ? [{ cardId: booster, quantity: 1 }] : [],
    tcgFolder:
      mode === 'adjustDeck' ? [{ cardId: exclusive.id, copies: 7 }] : [],
    vault: {
      ...member.player.vault,
      slots:
        mode === 'editBuild'
          ? [{ cardId: exclusive.id, quantity: 7 }]
          : mode === 'useVault'
            ? [{ cardId: booster, quantity: 1 }]
            : [],
      decks: [member.player.build],
    },
  })
  return {
    ...partyInSessionFixture,
    id: String(id),
    members: [{ ...member, player }],
  }
}

export function attributeBuildAction(
  party: Party,
  type: unknown,
  operation: unknown,
  rawBuild: unknown,
  cardId: unknown,
  operationIndex?: number,
): Response | undefined {
  const [member] = party.members
  const player = member.player
  const mode = type === 'adjustDeck' ? 'adjustDeck' : 'editBuild'
  const inVault = type === 'useVault'
  const respond = (updated: PlayerState) =>
    HttpResponse.json({
      ...party,
      members: [{ ...member, player: withAvailability(updated) }],
      turn: {
        ...party.turn,
        actionPoints: party.turn.actionPoints - Number(type !== 'prepare'),
      },
      savedAt: '2026-12-03T18:00:00.000Z',
    })
  const refusal = (reason: string, refusedCardId?: string) =>
    HttpResponse.json(
      {
        error: {
          code: 'ACTION_NOT_ALLOWED',
          message: 'Esta ação não é permitida agora.',
          details: { reason, cardId: refusedCardId, operationIndex },
        },
      },
      { status: 409 },
    )

  if (
    (type === 'prepare' || inVault) &&
    operation === 'openBooster' &&
    cardId === booster
  ) {
    const eligible = [
      strengthBasicFixture as AttributeCard,
      ...attributeBuildCards,
    ].filter(
      (card) =>
        attributeArtOf(card) === 'exclusive' && card.artAssetId !== null,
    )
    const common = eligible.find((card) => card.rarity === 'common')
    const uncommon = eligible.find((card) => card.rarity === 'uncommon')
    if (!common || !uncommon) return refusal('boosterEmpty', booster)
    const drawn = [...Array.from({ length: 7 }, () => common.id), uncommon.id]
    const quantities = [...new Set(drawn)].map((id) => ({
      cardId: id,
      quantity: drawn.filter((entry) => entry === id).length,
    }))
    return respond({
      ...player,
      inventory: inVault ? player.inventory : [],
      tcgFolder: inVault
        ? player.tcgFolder
        : quantities.map(({ cardId, quantity }) => ({
            cardId,
            copies: quantity,
          })),
      vault: inVault ? { ...player.vault, slots: quantities } : player.vault,
      lastBoosterOpening: {
        boosterCardId: booster,
        via: inVault ? 'useVault' : 'prepare',
        cards: drawn.map((id) => ({
          cardId: id,
          destination: inVault ? 'vault' : 'tcgFolder',
        })),
      },
    })
  }

  if (type !== 'adjustDeck' && !(inVault && operation === 'editBuild')) return
  const parsed = cardCopiesSchema.array().safeParse(rawBuild)
  if (!parsed.success) return
  const build = parsed.data
  const buildSize = build.reduce((sum, { copies }) => sum + copies, 0)
  if (buildSize < 60) return refusal('buildBelowMinimum')
  const offer = player.buildAvailability?.[mode] ?? []
  for (const { cardId, copies } of build) {
    const max = offer.find((entry) => entry.cardId === cardId)?.maxCopies
    if (max !== null && copies > (max ?? 0)) {
      const kind = attributeBuildCards.find(
        (card) => card.id === cardId,
      )?.attributeKind
      return refusal(
        kind === 'synergy' && copies > 4 ? 'copyLimitExceeded' : 'notOwned',
        cardId,
      )
    }
  }
  const remaining = offer.flatMap(({ cardId, maxCopies }) => {
    if (maxCopies === null) return []
    const old =
      player.build.find((entry) => entry.cardId === cardId)?.copies ?? 0
    const stock = inVault
      ? (player.vault.slots.find((entry) => entry.cardId === cardId)
          ?.quantity ?? 0)
      : (player.tcgFolder.find((entry) => entry.cardId === cardId)?.copies ?? 0)
    const copies =
      old +
      stock -
      (build.find((entry) => entry.cardId === cardId)?.copies ?? 0)
    return copies > 0 ? [{ cardId, copies }] : []
  })
  return respond({
    ...player,
    build,
    buildSize,
    tcgFolder: inVault ? player.tcgFolder : remaining,
    vault: inVault
      ? {
          ...player.vault,
          slots: remaining.map(({ cardId, copies }) => ({
            cardId,
            quantity: copies,
          })),
        }
      : player.vault,
  })
}
