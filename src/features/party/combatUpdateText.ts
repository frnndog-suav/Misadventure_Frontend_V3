import type { PartyActionResponse } from '../../api/parties'
import { enemyInfoLabels } from '../../ui/labels'

type Update = NonNullable<PartyActionResponse['combatUpdates']>[number]

export const combatResolutionLabel = {
  victory: 'Vitória',
  defeat: 'Derrota',
  escaped: 'Fuga',
}

const cancelReasonLabel = {
  silenced: 'silenciado',
  turnSkipped: 'perdeu o turno',
  noTarget: 'nenhum alvo de pé',
  unavailable: 'habilidade indisponível',
}

/** REQ-262 e REQ-312: com mais de um inimigo, "#n" pela ordem dos blocos. */
export function enemyName(name: string, blockIndex: number, total: number) {
  return total > 1 ? `#${blockIndex + 1} ${name}` : name
}

/** Nomes de `combatStarted`, que chegam do backend sem o "#n". */
export function participantNames(
  participants: Extract<Update, { type: 'combatStarted' }>['participants'],
): [string, string][] {
  const enemies = participants.filter((p) => p.type === 'enemy').length
  return participants.map((p) => [
    p.id,
    p.type === 'enemy' ? enemyName(p.name, p.blockIndex, enemies) : p.name,
  ])
}

export function combatUpdateText(
  update: Update,
  name: (id: string) => string,
  abilityName?: string,
) {
  switch (update.type) {
    case 'combatInviteOpened':
      return `${name(update.initiatorMemberId)} convidou ${name(update.inviteeMemberId)} para o combate`
    case 'combatInviteAnswered':
      return `${name(update.inviteeMemberId)} ${update.accept ? 'aceitou' : 'recusou'} o convite`
    case 'combatRosterConfirmed':
      return `Elenco confirmado · ${update.participantMemberIds.map(name).join(', ')}${update.declinedMemberIds.length ? ' · Recusaram: ' + update.declinedMemberIds.map(name).join(', ') : ''}`
    case 'combatParticipantKnockedOut':
      return `${name(update.memberId)} foi nocauteado`
    case 'combatParticipantRevived':
      return `${name(update.memberId)} foi revivido`
    case 'combatRewardDelivered':
      return `${name(update.memberId)} recebeu uma recompensa do combate`
    case 'combatStarted':
      return `Combate iniciado · ${update.cardTitle} · ${update.participants.map(({ id }) => name(id)).join(', ')}`
    case 'combatTurnStarted':
      return `Turno de ${name(update.actorId)} · ciclo ${update.cycle}`
    case 'combatAbilityUsed':
      if (update.amplifiedUnits > 0)
        return `${name(update.actorId)} usou ${abilityName ?? update.abilityId} amplificada ${update.amplifiedUnits}×`
      return `${name(update.actorId)} usou ${abilityName ?? name(update.abilityId)}`
    case 'combatPhaseEntered':
      return `${name(update.actorId)} entrou na fase ${update.phase}`
    case 'combatAbilityAnnounced':
      return `${name(update.actorId)} anunciou ${name(update.abilityId)} em ${update.targetIds.map(name).join(', ')}`
    case 'combatAnnouncementCanceled':
      return `${name(update.actorId)} · anúncio de ${name(update.abilityId)} cancelado · ${cancelReasonLabel[update.reason]}`
    case 'combatEffectActivated':
      return `${name(update.actorId)} ativou ${update.text ?? name(update.effectId)}`
    case 'combatHealthChanged':
      return `${name(update.targetId)} ${update.amount > 0 ? 'recuperou' : 'perdeu'} ${Math.abs(update.amount)} de vida · ${update.targetHealth} PV`
    case 'combatEnemyInfoRevealed':
      return `Revelado: ${update.info.map((info) => enemyInfoLabels[info]).join(', ')} · ${update.targetIds.map(name).join(', ')}`
    case 'combatAttackBoosted':
      return `${name(update.actorId)} reforçou o ataque em ${name(update.targetId)} com ${update.cards.length} ${update.cards.length === 1 ? 'carta' : 'cartas'} · +${update.bonusPercent}% de Ataque`
    case 'combatDamageResolved':
      return `${update.actorId === null ? 'Efeito' : name(update.actorId)} → ${name(update.targetId)} · ${update.hit === false ? 'errou' : `${update.damage} de dano`} · ${update.targetHealth} PV${update.reflectedDamage ? ` · Reflexão: ${update.reflectedDamage} de dano` : ''}`
    case 'combatEscapeAttempted':
      return `${name(update.actorId)} · fuga ${update.succeeded ? 'bem-sucedida' : 'falhou'} · ${update.vigorSpent} Vigor${update.total === null ? '' : ` · total ${update.total}, limiar ${update.threshold}`}`
    case 'combatGoldRolled':
      return `${name(update.memberId)} rolou ${update.roll} (precisava de ${update.minimum}) · ${update.gold > 0 ? `+${update.gold} de ouro` : 'nenhum ouro'}`
    case 'combatEnded':
      return `Combate encerrado · ${combatResolutionLabel[update.result.resolution]}`
  }
}
