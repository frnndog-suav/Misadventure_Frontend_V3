import type { DomainEvent, Party } from '../../api/parties'

/** Aviso curto do que outro jogador fez (T-404, T-405): quem e o quê. */
export type WatchNotice = {
  id: string
  /** Quem jogava: agrupa o resumo ao pular. */
  memberId: string
  subjectId: string
  did: string
  /** Com quem, no fim da frase. */
  objectId?: string
  tradeOutcome?: string
}

/** Um passo visível da vez de outro jogador. */
export type WatchStep = {
  event: DomainEvent
  /** Zona a que a moeda chega neste passo. */
  zoneId?: string
  notice?: WatchNotice
  /** Quanto dura na velocidade normal, em ms. */
  duration: number
}

export const STEP_MS = 1500
/** Menos que isto não dá para acompanhar a moeda. */
const HOP_MS = 700

const combatResultText = {
  victory: 'venceu o combate',
  defeat: 'perdeu o combate',
  escaped: 'saiu do combate sem vencer',
}

/** O evento virou combate: quem avisa é o combate, sem par solto. */
function becameCombat(events: readonly DomainEvent[], index: number): boolean {
  const { memberId } = events[index]!
  const next = events
    .slice(index + 1)
    .find(
      (event) =>
        event.memberId === memberId &&
        (event.type === 'randomEventEnded' ||
          (event.type === 'combatUpdated' &&
            event.payload.update.type === 'combatStarted')),
    )
  return next?.type === 'combatUpdated'
}

function noticeOf(
  events: readonly DomainEvent[],
  index: number,
  hostId: string | undefined,
  hostCombats: ReadonlySet<string>,
): WatchNotice | undefined {
  const event = events[index]!
  const said = (did: string, subjectId = event.memberId): WatchNotice => ({
    id: event.id,
    memberId: event.memberId,
    subjectId,
    did,
  })
  switch (event.type) {
    case 'turnStarted':
    case 'turnEnded':
    case 'moved':
    case 'randomEventRevealed':
    case 'randomEventPhaseChanged':
      return undefined
    case 'randomEventStarted':
      return becameCombat(events, index)
        ? undefined
        : said('iniciou um evento aleatório')
    case 'randomEventEnded':
      return said(
        event.payload.resolution === 'success'
          ? 'resolveu o evento aleatório'
          : 'não conseguiu resolver o evento aleatório',
      )
    case 'marketVisited':
      return said('entrou no mercado')
    case 'blacksmithVisited':
      return said('entrou no ferreiro')
    case 'recovered':
      return said(event.payload.healed ? 'recuperou vida' : 'usou Recuperar')
    case 'tradeOpened':
    case 'tradeResolved': {
      const { initiatorMemberId: from, inviteeMemberId: to } = event.payload
      // A do próprio jogador já tem a oferta e o desfecho na tela.
      if (from === hostId || to === hostId) return undefined
      if (event.type === 'tradeOpened')
        return { ...said('abriu uma oferta para', from), objectId: to }
      const { outcome } = event.payload
      return {
        ...(outcome === 'cancelled'
          ? said('cancelou a oferta para', from)
          : said(
              `${outcome === 'accepted' ? 'aceitou' : 'recusou'} a oferta de`,
              to,
            )),
        objectId: outcome === 'cancelled' ? to : from,
        tradeOutcome: outcome,
      }
    }
    case 'combatUpdated': {
      const { update } = event.payload
      if (hostCombats.has(update.combatId)) return undefined
      if (update.type === 'combatStarted') return said('iniciou um combate')
      if (update.type === 'combatEnded')
        return said(combatResultText[update.result.resolution])
      return undefined
    }
  }
}

/** Combates em que o próprio jogador luta: ele os vê na arena. */
function combatsOf(events: readonly DomainEvent[], hostId: string | undefined) {
  const ids = new Set<string>()
  for (const event of events) {
    if (event.type !== 'combatUpdated') continue
    const { update } = event.payload
    const inside =
      update.type === 'combatStarted'
        ? update.participants.some(({ id }) => id === hostId)
        : update.type === 'combatEnded' &&
          (update.result.memberId === hostId ||
            update.result.participants?.some((p) => p.memberId === hostId))
    if (inside) ids.add(update.combatId)
  }
  return ids
}

/**
 * Passos com algo para ver (T-404): início da vez, cada zona do percurso e os
 * avisos. O que aconteceu na vez do próprio jogador fica de fora.
 */
export function watchSteps(
  events: readonly DomainEvent[],
  hostId: string | undefined,
): WatchStep[] {
  const hostCombats = combatsOf(events, hostId)
  return events.flatMap((event, index): WatchStep[] => {
    if (event.memberId === hostId) return []
    if (event.type === 'turnStarted') return [{ event, duration: STEP_MS }]
    if (event.type === 'moved') {
      const { traversedZoneIds } = event.payload
      const duration = Math.max(HOP_MS, STEP_MS / traversedZoneIds.length)
      return traversedZoneIds.map((zoneId) => ({ event, zoneId, duration }))
    }
    const notice = noticeOf(events, index, hostId, hostCombats)
    return notice ? [{ event, notice, duration: STEP_MS }] : []
  })
}

/** Onde cada moeda está no passo `index`, só com o que foi recebido. */
function positionsAt(
  steps: readonly WatchStep[],
  index: number,
  events: readonly DomainEvent[],
  before: Party | undefined,
): Map<string, string> {
  const at = new Map<string, string>()
  // Antes da primeira notícia do membro, ele está de onde vai sair.
  for (const event of events) {
    if (at.has(event.memberId)) continue
    if (event.type === 'turnStarted')
      at.set(event.memberId, event.payload.zoneId)
    else if (event.type === 'moved')
      at.set(event.memberId, event.payload.fromZoneId)
  }
  for (const member of before?.members ?? [])
    at.set(member.id, member.player.zoneId)
  for (const { event, zoneId } of steps.slice(0, index + 1)) {
    if (event.type === 'turnStarted')
      at.set(event.memberId, event.payload.zoneId)
    else if (zoneId !== undefined) at.set(event.memberId, zoneId)
  }
  return at
}

/**
 * A partida como quem assiste a vê no passo `index` (T-404): o estado de antes
 * do lote, se ainda for a mesma dimensão, com as moedas onde estavam, sem ação
 * nem encontro. O estado confirmado só entra no fim.
 */
export function watchedParty(
  party: Party,
  before: Party | undefined,
  events: readonly DomainEvent[],
  steps: readonly WatchStep[],
  index: number,
): Party {
  const { event } = steps[index]!
  const inDimension = (candidate: Party | undefined) =>
    candidate?.dimension.dimensionCardId === event.dimensionId
  const base = before && inDimension(before) ? before : party
  const positions = positionsAt(steps, index, events, before)
  const zones = new Set(base.dimension.map.zones.map(({ zoneId }) => zoneId))
  const opening = events.findLast(
    (candidate, at) =>
      candidate.type === 'turnStarted' &&
      candidate.memberId === event.memberId &&
      at <= events.indexOf(event),
  )
  return {
    ...base,
    turn: {
      ...base.turn,
      memberId: event.memberId,
      round: event.round,
      ...(opening?.type === 'turnStarted' && {
        actionPoints: opening.payload.actionPoints,
      }),
    },
    members: base.members.map((member) => {
      const zoneId = positions.get(member.id)
      return {
        ...member,
        player: {
          ...member.player,
          ...(zoneId !== undefined && zones.has(zoneId) && { zoneId }),
          availableActions: [],
        },
      }
    }),
    pendingRewards: [],
    randomEventEncounter: null,
    combat: null,
    pendingCombatDecision: null,
    pendingTrade: null,
    tradeOptions: null,
    triggeredEffectChoice: null,
    effectChoice: null,
  }
}

/** O que foi feito, sem quem fez: "abriu uma oferta para Lia". */
export function noticeText(
  { did, objectId }: WatchNotice,
  name: (id: string) => string,
): string {
  return objectId === undefined ? did : `${did} ${name(objectId)}`
}

/** Resumo ao pular: uma linha por ajudante com o que faltava avisar. */
export function skippedSummary(
  notices: readonly WatchNotice[],
  name: (id: string) => string,
): { memberId: string; text: string }[] {
  const lines = new Map<string, { subjectId: string; text: string }>()
  for (const notice of notices) {
    const { memberId, subjectId } = notice
    const did = noticeText(notice, name)
    const line = lines.get(memberId)
    lines.set(memberId, {
      subjectId,
      text: !line
        ? `${name(subjectId)} ${did}`
        : line.subjectId === subjectId
          ? `${line.text}, ${did}`
          : `${line.text}; ${name(subjectId)} ${did}`,
    })
  }
  return [...lines].map(([memberId, { text }]) => ({
    memberId,
    text: `${text}.`,
  }))
}
