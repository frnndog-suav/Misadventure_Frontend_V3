import type { DomainEvent, Party } from '../../api/parties'
import { combatUpdateText, participantNames } from './combatUpdateText'

/** Texto de um acontecimento das vezes dos ajudantes (REQ-107). */
export function eventText(event: DomainEvent, name: (id: string) => string) {
  switch (event.type) {
    case 'turnStarted':
      return `Início da vez em ${name(event.payload.zoneId)}`
    case 'turnEnded':
      return 'Fim da vez'
    case 'moved':
      return `Movimento · ${[event.payload.fromZoneId, ...event.payload.traversedZoneIds].map(name).join(' → ')}`
    case 'randomEventStarted':
      return `Evento aleatório · Antecipação em ${name(event.payload.zoneId)}`
    case 'randomEventRevealed':
      return `Evento aleatório · ${event.payload.cardTitle}`
    case 'randomEventPhaseChanged':
      return event.payload.phase === 'success' ? 'Êxito' : 'Revés'
    case 'randomEventEnded':
      return 'Evento aleatório encerrado'
    case 'marketVisited':
      return `${name(event.memberId)} entrou no mercado`
    case 'blacksmithVisited':
      return `${name(event.memberId)} entrou no ferreiro`
    case 'recovered':
      return `${name(event.memberId)} ${event.payload.healed ? 'recuperou vida' : 'usou Recuperar'}`
    case 'tradeOpened':
      return `${name(event.payload.initiatorMemberId)} abriu uma oferta para ${name(event.payload.inviteeMemberId)}.`
    case 'tradeResolved': {
      const { initiatorMemberId, inviteeMemberId, outcome } = event.payload
      if (outcome === 'cancelled')
        return `${name(initiatorMemberId)} cancelou a oferta para ${name(inviteeMemberId)}.`
      const decision = outcome === 'accepted' ? 'aceitou' : 'recusou'
      return `${name(inviteeMemberId)} ${decision} a oferta de ${name(initiatorMemberId)}.`
    }
    case 'combatUpdated':
      return combatUpdateText(event.payload.update, name)
  }
}

/** Nomes conhecidos depois de `events`: membros, inimigos e habilidades. */
export function namesAfter(
  events: readonly DomainEvent[],
  members: Party['members'],
  combatNames: ReadonlyMap<string, string>,
): Map<string, string> {
  const names = new Map([
    ...combatNames,
    ...members.map(({ id, characterName }) => [id, characterName] as const),
  ])
  for (const entry of events)
    if (
      entry.type === 'combatUpdated' &&
      entry.payload.update.type === 'combatStarted'
    )
      for (const [id, name] of participantNames(
        entry.payload.update.participants,
      ))
        names.set(id, name)
  return names
}

export type HelperSummary = {
  memberId: string
  /** Alguém caiu na vez dele: aviso de atenção. */
  alarming: boolean
  lines: string[]
}

/** O principal da vez de cada ajudante, para o aviso do fim (REQ-348). */
export function helperSummaries(
  events: readonly DomainEvent[],
  name: (id: string) => string,
): HelperSummary[] {
  const byMember = new Map<string, HelperSummary>()
  for (const event of events) {
    const summary = byMember.get(event.memberId) ?? {
      memberId: event.memberId,
      alarming: false,
      lines: [],
    }
    byMember.set(event.memberId, summary)
    const update =
      event.type === 'combatUpdated' ? event.payload.update.type : undefined
    if (update === 'combatParticipantKnockedOut') summary.alarming = true
    const main = update
      ? update === 'combatEnded' || update === 'combatParticipantKnockedOut'
      : ![
          'turnStarted',
          'turnEnded',
          'randomEventStarted',
          'randomEventEnded',
        ].includes(event.type)
    if (main) summary.lines.push(eventText(event, name))
  }
  return [...byMember.values()]
}
