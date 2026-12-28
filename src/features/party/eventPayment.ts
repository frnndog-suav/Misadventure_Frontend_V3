import type { Party, PartyMember } from '../../api/parties'
import type { RandomEventAction } from '../../api/randomEvents'

type Encounter = NonNullable<Party['randomEventEncounter']>
type Progress = Encounter['requirements'][number]
type Requirement = NonNullable<Encounter['card']>['requirements'][number]
type Player = PartyMember['player']

/** Cópias da mão já escolhidas para cada requisito (chave de `pickKey`). */
export type PickedCopies = Record<string, string[]>

export const pickKey = (encounterId: string, requirementId: string) =>
  `${encounterId}:${requirementId}`

/** O que o requisito aceita agora, com as listas que vieram do backend. */
export function paymentChoices(
  progress: Progress,
  requirement: Requirement | undefined,
  player: Player,
) {
  const {
    handCardSelection,
    eligibleHandCopyIds,
    eligibleEquipmentSlots,
    eligibleResourceCardIds,
    remaining,
    amountDue,
  } = progress
  const random = handCardSelection === 'random'
  const hand =
    handCardSelection === 'choose'
      ? player.handCopies.filter(({ copyId }) =>
          eligibleHandCopyIds.includes(copyId),
        )
      : []
  const equipment = random ? [] : eligibleEquipmentSlots
  const resources = random
    ? []
    : [...new Set(eligibleResourceCardIds)]
        .map((cardId) => ({
          cardId,
          quantity: player.inventory.reduce(
            (total, slot) =>
              total + (slot.cardId === cardId ? slot.quantity : 0),
            0,
          ),
        }))
        .filter(({ quantity }) => quantity > 0)
  const handCount =
    handCardSelection !== 'choose'
      ? 0
      : requirement?.kind === 'manipulateAttributeCards'
        ? remaining && 'copies' in remaining
          ? remaining.copies
          : (amountDue ?? requirement.count)
        : 1
  return {
    random,
    hand,
    handCount,
    equipment,
    resources,
    /** Uma carta quita a parte: o gesto já paga, sem seleção. */
    single: handCount === 1 && !equipment.length && !resources.length,
  }
}

/** Um comando do mini menu da carta da mão (REQ-336). */
export type HandCommand = { label: string; disabled: boolean; run: () => void }

/** "Pagar com esta carta" de cada cópia, por requisito que a aceita (REQ-336). */
export function handPayCommands({
  encounter,
  player,
  picked,
  pending,
  onPick,
  onPay,
}: {
  encounter: Encounter
  player: Player
  picked: PickedCopies
  pending: boolean
  onPick: (key: string, copyIds: string[]) => void
  onPay: (action: RandomEventAction) => void
}): Map<string, HandCommand[]> {
  const commands = new Map<string, HandCommand[]>()
  const payable = encounter.requirements.filter(
    (r) => r.payable && r.handCardSelection === 'choose',
  )
  for (const progress of payable) {
    const { requirementId } = progress
    const requirement = encounter.card?.requirements.find(
      ({ id }) => id === requirementId,
    )
    const { hand, handCount, single } = paymentChoices(
      progress,
      requirement,
      player,
    )
    const key = pickKey(encounter.id, requirementId)
    const chosen = (picked[key] ?? []).filter((id) =>
      hand.some(({ copyId }) => copyId === id),
    )
    const target =
      payable.length > 1 ? ` · ${requirement?.text ?? requirementId}` : ''
    for (const { copyId } of hand) {
      const isChosen = !single && chosen.includes(copyId)
      const command: HandCommand = {
        label: `${isChosen ? 'Tirar do pagamento' : 'Pagar com esta carta'}${target}`,
        disabled: pending || (!isChosen && chosen.length >= handCount),
        run: () => {
          if (single)
            onPay({
              type: 'payEventRequirement',
              encounterId: encounter.id,
              requirementId,
              payment: { handCards: [copyId] },
            })
          else
            onPick(
              key,
              isChosen
                ? chosen.filter((id) => id !== copyId)
                : [...chosen, copyId],
            )
        },
      }
      commands.set(copyId, [...(commands.get(copyId) ?? []), command])
    }
  }
  return commands
}
