import type { Card, CombatEventCard } from '../../api/catalog'
import type { Activation } from '../../api/effects'
import type { Party, PartyActionResponse } from '../../api/parties'
import { enemyInfoLabels } from '../../ui/labels'
import { equippedAbility } from './combatOptions'
import { combatUpdateText, enemyName } from './combatUpdateText'

type Combat = NonNullable<Party['combat']>
type Members = Party['members']
type Update = NonNullable<PartyActionResponse['combatUpdates']>[number]
type Condition = NonNullable<Combat['participants']>[number]['condition']

/** O que a arena desenha (REQ-339): só valores recebidos, nada calculado. */
export type ArenaView = {
  combatId: string
  card: CombatEventCard
  finalBoss: boolean
  cycle: number
  /** `null` quando o combate acabou sem deixar o limite recebido. */
  maxCycles: number | null
  order: string[]
  actorId: string | null
  allies: {
    id: string
    health: number
    maxHealth: number
    condition: Condition
  }[]
  enemies: {
    id: string
    blockIndex: number
    health: number
    maxHealth: number
    announcement: Combat['enemies'][number]['announcement']
    revealedInfo: Combat['enemies'][number]['revealedInfo']
    /** Veneno e silêncio, com a duração restante (REQ-372). */
    afflictions: string[]
  }[]
}

const afflictionLabel: Partial<Record<Activation['kind'], string>> = {
  poisonOnAttack: 'Envenenado',
  silenceEnemy: 'Silenciado',
}

/** Os demais status não aparecem: são informação oculta (D-212). */
function afflictionsOf(statuses: Combat['enemies'][number]['statuses']) {
  return statuses.flatMap(({ activation, duration, remaining }) => {
    const label = activation
      .map(({ kind }) => afflictionLabel[kind])
      .find((text) => text !== undefined)
    if (!label) return []
    if (remaining === null) return [label]
    const unit = duration.kind === 'forCombatCycles' ? 'ciclo' : 'turno'
    return [`${label}: ${remaining} ${unit}${remaining === 1 ? '' : 's'}`]
  })
}

/** Um momento da apresentação (REQ-341). */
export type CombatFrame = {
  view: ArenaView
  /** Anúncio do leitor de tela; quadros seguidos com o mesmo texto não repetem. */
  text: string
  ms: number
  bubble?: { id: string; text: string }
  /** `n` distingue golpes seguidos do mesmo participante. */
  strike?: { n: number; from: string; to: string }
  hits?: {
    n: number
    id: string
    text: string
    missed: boolean
    healed?: boolean
  }[]
  /** Aviso no meio da arena: ciclo novo ou quem recusou o convite. */
  overlay?: string
}

export type CombatPlayback = {
  combatId: string
  frames: CombatFrame[]
  names: ReadonlyMap<string, string>
}

export function arenaView(combat: Combat, members: Members): ArenaView {
  const solo = members.find(({ id }) => id === combat.memberId)?.player
  return {
    combatId: combat.id,
    card: combat.card,
    finalBoss: combat.finalBoss,
    cycle: combat.cycle,
    maxCycles: combat.maxCycles,
    order: combat.order,
    actorId: combat.turn.actorId,
    allies: combat.participants?.map(({ memberId, ...ally }) => ({
      id: memberId,
      ...ally,
    })) ?? [
      {
        id: combat.memberId,
        health: solo?.health ?? 0,
        maxHealth: solo?.maxHealth ?? 0,
        condition: 'standing',
      },
    ],
    enemies: combat.enemies.map(
      ({
        id,
        blockIndex,
        health,
        maxHealth,
        announcement,
        revealedInfo,
        statuses,
      }) => ({
        id,
        blockIndex,
        health,
        maxHealth,
        announcement,
        revealedInfo,
        afflictions: afflictionsOf(statuses),
      }),
    ),
  }
}

/** Nomes dos participantes e das habilidades dos inimigos (REQ-303, REQ-312). */
export function combatantNames(
  view:
    | {
        card: ArenaView['card']
        enemies: Pick<ArenaView['enemies'][number], 'id' | 'blockIndex'>[]
      }
    | null
    | undefined,
  members: Members,
): Map<string, string> {
  const names = new Map(
    members.map(({ id, characterName }) => [id, characterName]),
  )
  for (const enemy of view?.enemies ?? []) {
    const block = view?.card.enemies[enemy.blockIndex]
    if (!block) continue
    names.set(
      enemy.id,
      enemyName(block.name, enemy.blockIndex, view!.card.enemies.length),
    )
    // As transições citam a habilidade do inimigo pelo id (REQ-303).
    for (const ability of block.abilities)
      if ('id' in ability) names.set(ability.id, ability.name)
  }
  return names
}

/** Vida de antes do combate: a do estado anterior ou, sem ele, a cheia. */
function rested(
  view: ArenaView,
  before: Members,
  firstActor: string | undefined,
): ArenaView {
  return {
    ...view,
    cycle: 1,
    actorId: firstActor ?? null,
    allies: view.allies.map((ally) => ({
      ...ally,
      health:
        before.find(({ id }) => id === ally.id)?.player.health ??
        ally.maxHealth,
      condition: 'standing',
    })),
    enemies: view.enemies.map((enemy) => ({
      ...enemy,
      health: enemy.maxHealth,
      announcement: null,
      revealedInfo: [],
      afflictions: [],
    })),
  }
}

/** Combate que começou e acabou na mesma resposta, sem estado próprio. */
function endedView(
  started: Extract<Update, { type: 'combatStarted' }>,
  updates: Update[],
  before: Members,
  card: Card | undefined,
): ArenaView | null {
  if (card?.type !== 'combatEvent') return null
  const actors = updates.flatMap((u) =>
    u.type === 'combatTurnStarted' ? [u.actorId] : [],
  )
  const ids = started.participants.map(({ id }) => id)
  return {
    combatId: started.combatId,
    card,
    finalBoss: false,
    cycle: 1,
    maxCycles: null,
    order: [...new Set([...actors, ...ids])],
    actorId: actors[0] ?? null,
    allies: started.participants.flatMap(({ type, id }) => {
      if (type !== 'player') return []
      const player = before.find((member) => member.id === id)?.player
      return [
        {
          id,
          health: player?.health ?? 0,
          maxHealth: player?.maxHealth ?? 0,
          condition: 'standing' as const,
        },
      ]
    }),
    enemies: started.participants.flatMap((entry) => {
      if (entry.type !== 'enemy') return []
      const health = card.enemies[entry.blockIndex]?.health ?? 0
      return [
        {
          id: entry.id,
          blockIndex: entry.blockIndex,
          health,
          maxHealth: health,
          announcement: null,
          revealedInfo: [],
          afflictions: [],
        },
      ]
    }),
  }
}

/** Aplica o que a transição informa; o resto fica como estava. */
function apply(view: ArenaView, update: Update): ArenaView {
  const ally = (id: string, change: Partial<ArenaView['allies'][number]>) => ({
    ...view,
    allies: view.allies.map((a) => (a.id === id ? { ...a, ...change } : a)),
  })
  const enemy = (
    id: string,
    change: Partial<ArenaView['enemies'][number]>,
  ) => ({
    ...view,
    enemies: view.enemies.map((e) => (e.id === id ? { ...e, ...change } : e)),
  })
  switch (update.type) {
    case 'combatTurnStarted':
      return { ...view, actorId: update.actorId, cycle: update.cycle }
    case 'combatDamageResolved': {
      const health = (id: string, current: number) =>
        id === update.targetId
          ? update.targetHealth
          : id === update.actorId
            ? (update.actorHealth ?? current)
            : current
      return {
        ...view,
        allies: view.allies.map((a) => ({
          ...a,
          health: health(a.id, a.health),
        })),
        enemies: view.enemies.map((e) => ({
          ...e,
          health: health(e.id, e.health),
        })),
      }
    }
    case 'combatHealthChanged': {
      const change = { health: update.targetHealth }
      return view.allies.some(({ id }) => id === update.targetId)
        ? ally(update.targetId, change)
        : enemy(update.targetId, change)
    }
    case 'combatEnemyInfoRevealed':
      return {
        ...view,
        enemies: view.enemies.map((e) =>
          update.targetIds.includes(e.id)
            ? {
                ...e,
                revealedInfo: [...new Set([...e.revealedInfo, ...update.info])],
              }
            : e,
        ),
      }
    case 'combatParticipantKnockedOut':
      return ally(update.memberId, { condition: 'knockedOut' })
    case 'combatParticipantRevived':
      return ally(update.memberId, { condition: 'standing' })
    case 'combatEscapeAttempted':
      return update.succeeded
        ? ally(update.actorId, { condition: 'escaped' })
        : view
    case 'combatAbilityAnnounced':
      return enemy(update.actorId, {
        announcement: {
          abilityId: update.abilityId,
          targetIds: update.targetIds,
        },
      })
    case 'combatAnnouncementCanceled':
      return enemy(update.actorId, { announcement: null })
    case 'combatAbilityUsed':
      return view.enemies.some(
        (e) =>
          e.id === update.actorId &&
          e.announcement?.abilityId === update.abilityId,
      )
        ? enemy(update.actorId, { announcement: null })
        : view
    default:
      return view
  }
}

const minus = (value: number) => (value > 0 ? `−${value}` : '0')

function framesOf(
  n: number,
  view: ArenaView,
  update: Update,
  name: (id: string) => string,
  abilityName: string | undefined,
): CombatFrame[] {
  const after = apply(view, update)
  const text = combatUpdateText(update, name, abilityName)
  const say = (id: string, bubble: string, ms = 1000): CombatFrame[] => [
    { view: after, text, ms, bubble: { id, text: bubble } },
  ]
  switch (update.type) {
    // Antes da arena ou mostradas no resultado.
    case 'combatInviteOpened':
    case 'combatInviteAnswered':
    case 'combatRewardDelivered':
      return []
    // Quem entrou está na arena; quem recusou só aparece aqui (REQ-110).
    case 'combatRosterConfirmed': {
      const declined = update.declinedMemberIds.map(name).join(', ')
      return declined
        ? [{ view, text, ms: 1500, overlay: `Recusaram: ${declined}` }]
        : []
    }
    case 'combatStarted':
      return [{ view: after, text, ms: 700 }]
    case 'combatEnded':
      return [{ view: after, text, ms: 500 }]
    case 'combatTurnStarted': {
      const turn: CombatFrame = { view: after, text, ms: 500 }
      return update.cycle === view.cycle
        ? [turn]
        : [
            {
              view: { ...view, cycle: update.cycle, actorId: null },
              text: `Ciclo ${update.cycle}`,
              ms: 1200,
              overlay: `Ciclo ${update.cycle}`,
            },
            turn,
          ]
    }
    case 'combatAbilityUsed':
      return say(
        update.actorId,
        (abilityName ?? name(update.abilityId)) +
          (update.amplifiedUnits > 0 ? ` ×${update.amplifiedUnits}` : ''),
        1100,
      )
    case 'combatEffectActivated':
      return say(update.actorId, update.text ?? name(update.effectId), 1100)
    case 'combatEnemyInfoRevealed':
      return [
        {
          view: after,
          text,
          ms: 1500,
          overlay: `Revelado: ${update.info.map((info) => enemyInfoLabels[info]).join(', ')}`,
        },
      ]
    case 'combatHealthChanged': {
      const healed = update.amount > 0
      const hit = {
        n,
        id: update.targetId,
        text: healed ? `+${update.amount}` : minus(-update.amount),
        missed: false,
        healed,
      }
      return [{ view: after, text, ms: 900, hits: [hit] }]
    }
    case 'combatAbilityAnnounced':
      return say(update.actorId, `Prepara ${name(update.abilityId)}`, 1200)
    case 'combatAnnouncementCanceled':
      return say(update.actorId, `${name(update.abilityId)} cancelada`)
    case 'combatPhaseEntered':
      // REQ-338: a fase em si fica oculta, também no anúncio.
      return [
        {
          ...say(update.actorId, 'Mudou de fase')[0]!,
          text: `${name(update.actorId)} mudou de fase`,
        },
      ]
    case 'combatGoldRolled':
      return say(
        update.memberId,
        `D20: ${update.roll} · ${update.gold > 0 ? `+${update.gold} de ouro` : 'nenhum ouro'}`,
        1400,
      )
    case 'combatParticipantKnockedOut':
      return say(update.memberId, 'Nocaute!')
    case 'combatParticipantRevived':
      return say(update.memberId, 'De volta!')
    case 'combatEscapeAttempted':
      return say(
        update.actorId,
        (update.succeeded ? 'Fugiu!' : 'Não conseguiu fugir') +
          (update.total === null
            ? ''
            : ` ${update.total} contra ${update.threshold}`),
        1400,
      )
    case 'combatAttackBoosted':
      return say(update.actorId, `Reforço +${update.bonusPercent}%`)
    case 'combatDamageResolved': {
      const { actorId, targetId, source, hit, damage, reflectedDamage } = update
      const missed = hit === false
      const hits = [
        { n, id: targetId, text: missed ? 'Errou' : minus(damage), missed },
        ...(actorId !== null && reflectedDamage > 0
          ? [{ n, id: actorId, text: minus(reflectedDamage), missed: false }]
          : []),
      ]
      const impact: CombatFrame = { view: after, text, ms: 900, hits }
      if (actorId === null || actorId === targetId || source === 'effect')
        return [impact]
      const strike = { n, from: actorId, to: targetId }
      const bubble =
        source === 'attack' ? { id: actorId, text: 'Ataque' } : undefined
      return [
        { view, text, ms: 350, strike, ...(bubble && { bubble }) },
        { ...impact, strike, ...(bubble && { bubble }) },
      ]
    }
    default: {
      const _exhaustive: never = update
      return _exhaustive
    }
  }
}

/**
 * Apresentação das transições do combate do host (REQ-341), a partir do estado
 * anterior. `null` sem combate dele na resposta ou sem o que mostrar.
 */
export function combatPlayback({
  previous,
  response,
  hostId,
  cards,
}: {
  previous: Party | undefined
  response: PartyActionResponse
  hostId: string | undefined
  cards: ReadonlyMap<string, Card>
}): CombatPlayback | null {
  const all = response.combatUpdates ?? []
  const active = previous?.combat
  const started = all.find(
    (u) =>
      u.type === 'combatStarted' &&
      u.participants.some(({ type, id }) => type === 'player' && id === hostId),
  )
  const combatId = active?.id ?? started?.combatId
  if (combatId === undefined) return null
  const updates = all.filter((u) => u.combatId === combatId)
  const before = previous?.members ?? response.members
  const current = response.combat?.id === combatId ? response.combat : null

  let view: ArenaView | null = null
  if (active) view = arenaView(active, before)
  else if (current)
    view = rested(
      arenaView(current, response.members),
      before,
      updates.find((u) => u.type === 'combatTurnStarted')?.actorId,
    )
  else if (started?.type === 'combatStarted')
    view = endedView(started, updates, before, cards.get(started.cardId))
  if (!view) return null

  const names = combatantNames(view, response.members)
  for (const { effectId, text } of [
    ...(active?.effects ?? []),
    ...(previous?.triggeredEffectChoice?.effects ?? []),
  ])
    names.set(effectId, text)
  const name = (id: string) => names.get(id) ?? id

  const frames: CombatFrame[] = []
  for (const update of updates) {
    const actor =
      update.type === 'combatAbilityUsed'
        ? before.find(({ id }) => id === update.actorId)
        : undefined
    const abilityName =
      update.type === 'combatAbilityUsed' && actor
        ? equippedAbility(update, actor, cards)?.name
        : undefined
    const next = framesOf(frames.length, view, update, name, abilityName)
    frames.push(...next)
    view = next.at(-1)?.view ?? view
  }
  return frames.length > 0 ? { combatId, frames, names } : null
}
