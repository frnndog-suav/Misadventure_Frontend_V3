import { describe, expect, it } from 'vitest'
import type { Party, PartyActionResponse } from '../../api/parties'
import { combatScenario } from '../../mocks/combatFixtures'
import { combatPlayback } from './combatPlayback'

type Update = NonNullable<PartyActionResponse['combatUpdates']>[number]

const { party } = combatScenario('party-combat-active')!
const host = party.members[0]!
const combat = party.combat!
const enemy = combat.enemies[0]!
const base = { combatId: combat.id }
const damage = (change: object = {}): Update => ({
  ...base,
  type: 'combatDamageResolved',
  actorId: enemy.id,
  targetId: host.id,
  source: 'attack',
  hit: true,
  damage: 4,
  reflectedDamage: 0,
  targetHealth: 13,
  actorHealth: 8,
  ...change,
})
const turn = (actorId: string, cycle: number): Update => ({
  ...base,
  type: 'combatTurnStarted',
  actorId,
  turnId: 't' + cycle,
  cycle,
})

function play(combatUpdates: Update[], previous: Party | undefined = party) {
  return combatPlayback({
    previous,
    response: { ...party, combatUpdates },
    hostId: host.id,
    cards: new Map(),
  })
}

describe('REQ-341: apresentação das transições', () => {
  it('REQ-341: o golpe sai com a vida de antes e acerta com a vida recebida, sem calcular', () => {
    // 13 não é a vida anterior menos 4: vale o valor do backend.
    const frames = play([damage()])!.frames
    expect(frames).toHaveLength(2)
    const [windup, impact] = frames
    expect(windup!.view.allies[0]!.health).toBe(host.player.health)
    expect(windup!.strike).toMatchObject({ from: enemy.id, to: host.id })
    expect(windup!.hits).toBeUndefined()
    expect(impact!.view.allies[0]!.health).toBe(13)
    expect(impact!.hits).toMatchObject([
      { id: host.id, text: '−4', missed: false },
    ])
    // O mesmo texto nos dois quadros: o leitor de tela anuncia uma vez.
    expect(impact!.text).toBe(windup!.text)
  })

  it('REQ-341: erro diz "Errou" e a Reflexão fere quem atacou', () => {
    const miss = play([damage({ hit: false, damage: 0 })])!.frames.at(-1)!
    expect(miss.hits).toMatchObject([{ text: 'Errou', missed: true }])
    const reflected = play([
      damage({ reflectedDamage: 3, actorHealth: 5 }),
    ])!.frames.at(-1)!
    expect(reflected.hits).toMatchObject([
      { id: host.id, text: '−4' },
      { id: enemy.id, text: '−3' },
    ])
    expect(reflected.view.enemies[0]!.health).toBe(5)
  })

  it('REQ-341: dano de efeito não tem golpe', () => {
    const frames = play([
      damage({ source: 'effect', hit: null, actorId: null, actorHealth: null }),
    ])!.frames
    expect(frames).toHaveLength(1)
    expect(frames[0]!.strike).toBeUndefined()
  })

  it('REQ-341: só a mudança de ciclo mostra o overlay, antes do turno', () => {
    const frames = play([turn(enemy.id, 1), turn(host.id, 2)])!.frames
    expect(frames.map(({ overlay }) => overlay)).toEqual([
      undefined,
      'Ciclo 2',
      undefined,
    ])
    expect(frames[1]!.view.cycle).toBe(2)
    expect(frames[2]!.view.actorId).toBe(host.id)
  })

  it('REQ-341: o balão mostra o nome da habilidade do inimigo, e o anúncio some ao ser usado', () => {
    const frames = play([
      {
        ...base,
        type: 'combatAbilityAnnounced',
        actorId: enemy.id,
        abilityId: 'bite',
        targetIds: [host.id],
      },
      {
        ...base,
        type: 'combatAbilityUsed',
        actorId: enemy.id,
        abilityId: 'bite',
        equipmentSlot: null,
        mountAbility: false,
        amplifiedUnits: 0,
      },
    ])!.frames
    expect(frames.map(({ bubble }) => bubble)).toEqual([
      { id: enemy.id, text: 'Prepara Mordida' },
      { id: enemy.id, text: 'Mordida' },
    ])
    expect(frames[0]!.view.enemies[0]!.announcement?.abilityId).toBe('bite')
    expect(frames[1]!.view.enemies[0]!.announcement).toBeNull()
  })

  it('REQ-361: o Reforço aparece no balão de quem ataca, antes do golpe', () => {
    const frames = play([
      {
        ...base,
        type: 'combatAttackBoosted',
        actorId: host.id,
        targetId: enemy.id,
        cards: [{ copyId: 'f1', cardId: 'fixture.strength-basic' }],
        bonusPercent: 20,
      },
      damage({ actorId: host.id, targetId: enemy.id }),
    ])!.frames
    expect(frames[0]!.bubble).toEqual({ id: host.id, text: 'Reforço +20%' })
    expect(frames[1]!.strike).toMatchObject({ from: host.id, to: enemy.id })
  })

  it('REQ-341: o efeito do host usa o texto recebido, não o id', () => {
    const effect = combat.effects[0]!
    const [frame] = play([
      {
        ...base,
        type: 'combatEffectActivated',
        actorId: host.id,
        effectId: effect.effectId,
      },
    ])!.frames
    expect(frame!.bubble?.text).toBe(effect.text)
  })

  it('REQ-341: combate iniciado na resposta parte da vida anterior e dos inimigos inteiros', () => {
    const started: Update = {
      ...base,
      type: 'combatStarted',
      cardId: combat.card.id,
      cardTitle: combat.card.title,
      participants: [
        { type: 'player', id: host.id, name: 'Lia' },
        { type: 'enemy', id: enemy.id, name: 'Lobo', blockIndex: 0 },
      ],
    }
    const previous: Party = { ...party, combat: null }
    const response = {
      ...party,
      combat: { ...combat, enemies: [{ ...enemy, health: 2 }] },
      combatUpdates: [started, turn(enemy.id, 1)],
    }
    const playback = combatPlayback({
      previous,
      response,
      hostId: host.id,
      cards: new Map(),
    })!
    expect(playback.frames[0]!.view.enemies[0]!.health).toBe(enemy.maxHealth)
    expect(playback.frames[0]!.view.allies[0]!.health).toBe(host.player.health)
    // Começou e acabou na mesma resposta: a carta vem do catálogo.
    const ended = { ...response, combat: null }
    expect(
      combatPlayback({
        previous,
        response: ended,
        hostId: host.id,
        cards: new Map([[combat.card.id, combat.card]]),
      })!.frames[0]!.view,
    ).toMatchObject({ order: [enemy.id, host.id], maxCycles: null })
  })

  it('REQ-341: sem transições, ou só com as de outro combate, não há apresentação', () => {
    expect(play([])).toBeNull()
    expect(play([{ ...turn(enemy.id, 1), combatId: 'outro' }])).toBeNull()
    expect(play([turn(enemy.id, 1)], { ...party, combat: null })).toBeNull()
  })
})
