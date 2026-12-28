import type { AbilitySource } from '../../api/combat'
import type { Card } from '../../api/catalog'
import type { Party, PartyActionResponse, PartyMember } from '../../api/parties'

type Combat = NonNullable<Party['combat']>
type Update = NonNullable<PartyActionResponse['combatUpdates']>[number]

export const conditionLabel = {
  standing: 'De pé',
  knockedOut: 'Caído',
  escaped: 'Fugiu',
}

/** Carta da habilidade: a do slot de equipamento ou a da montaria (FEAT-18). */
export type AbilityOrigin =
  | Combat['abilities'][number]
  | Extract<Combat['unavailableOptions'][number], { type: 'ability' }>
  | Extract<Update, { type: 'combatAbilityUsed' }>

export function abilityCardId(
  option: AbilityOrigin,
  host: PartyMember,
): string | null | undefined {
  return option.mountAbility
    ? host.player.mount?.cardId
    : option.equipmentSlot && host.player.equipment[option.equipmentSlot]
}

/** Origem enviada com a habilidade: `equipmentSlot` ou `mountAbility`. */
export function abilitySource(
  option: Combat['abilities'][number],
): AbilitySource {
  return option.mountAbility
    ? { mountAbility: true }
    : { equipmentSlot: option.equipmentSlot }
}

export function equippedAbility(
  option: AbilityOrigin,
  host: PartyMember,
  cards: ReadonlyMap<string, Card>,
) {
  const card = cards.get(abilityCardId(option, host) ?? '')
  if (card && 'abilities' in card) {
    return card.abilities.find(
      (ability) => 'id' in ability && ability.id === option.abilityId,
    )
  }
}
