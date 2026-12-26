import type { ClassDefinition } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'

/** Inicial do nome da classe primária, no lugar do ícone (REQ-145). */
export function classGlyph(
  member: PartyMember,
  classes: ClassDefinition[],
): string {
  const primary = member.player.playerClasses[0]?.playerClass
  const name = classes.find((c) => c.playerClass === primary)?.name
  return name?.charAt(0).toUpperCase() ?? '?'
}

export function turnTitle(member: PartyMember): string {
  return member.isHost ? 'Sua vez' : `Vez de ${member.characterName}`
}
