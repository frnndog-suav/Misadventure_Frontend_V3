import type { Party } from '../api/parties'
import { partyInSessionFixture } from './partyFixtures'

/** CONTRATO v0.52: estados estáticos de ativação, sem executar efeitos no MSW. */
const member = partyInSessionFixture.members[0]!

export const partyEffectsReadyFixture: Party = {
  ...partyInSessionFixture,
  id: 'party-com-efeitos',
  turn: { ...partyInSessionFixture.turn, actionPoints: 0 },
  members: [
    {
      ...member,
      player: {
        ...member.player,
        health: 17,
        inventory: [
          { cardId: 'fixture.healing-potion', quantity: 2 },
          { cardId: 'fixture.strength-tonic', quantity: 1 },
        ],
        availableActions: ['prepare', 'endTurn'],
        activatableEffects: [
          {
            cardId: 'fixture.healing-potion',
            effectIndex: 0,
            source: 'inventory',
            handPayment: null,
            allyTargetIds: [],
          },
          {
            cardId: 'fixture.strength-tonic',
            effectIndex: 0,
            source: 'inventory',
            handPayment: null,
            allyTargetIds: [],
          },
        ],
      },
    },
  ],
}

/**
 * Aditivo FEAT-11 (CONTRATO v1.130): Força Aprimorada na mão, ativável. A
 * lista vem pronta do backend; inventário e equipamento sem efeitos ativáveis.
 */
export const partyHandEffectReadyFixture: Party = {
  ...partyInSessionFixture,
  id: 'party-mao-ativavel',
  members: [
    {
      ...member,
      player: {
        ...member.player,
        hand: ['fixture.strength-basic', 'fixture.strength-enhanced'],
        availableActions: ['prepare', 'endTurn'],
        activatableEffects: [
          {
            cardId: 'fixture.strength-enhanced',
            effectIndex: 0,
            source: 'hand',
            handPayment: null,
            allyTargetIds: [],
          },
        ],
      },
    },
  ],
}

/** 200 de `activate` da Força Aprimorada: a cópia sai da mão e vai ao descarte. */
export const partyHandEffectActivatedFixture: Party = {
  ...partyHandEffectReadyFixture,
  members: [
    {
      ...member,
      player: {
        ...partyHandEffectReadyFixture.members[0]!.player,
        hand: ['fixture.strength-basic'],
        attributeDiscardPileCount: member.player.attributeDiscardPileCount + 1,
        activatableEffects: [],
      },
    },
  ],
}

export const partyPotionActivatedFixture: Party = {
  ...partyEffectsReadyFixture,
  members: [
    {
      ...member,
      player: {
        ...partyEffectsReadyFixture.members[0]!.player,
        health: 22,
        inventory: [
          { cardId: 'fixture.healing-potion', quantity: 1 },
          { cardId: 'fixture.strength-tonic', quantity: 1 },
        ],
      },
    },
  ],
}

export const partyTonicActivatedFixture: Party = {
  ...partyEffectsReadyFixture,
  members: [
    {
      ...member,
      player: {
        ...partyEffectsReadyFixture.members[0]!.player,
        inventory: [{ cardId: 'fixture.healing-potion', quantity: 2 }],
        effectiveModifiers: { ...member.player.effectiveModifiers, attack: 9 },
        activatableEffects: [
          {
            cardId: 'fixture.healing-potion',
            effectIndex: 0,
            source: 'inventory',
            handPayment: null,
            allyTargetIds: [],
          },
        ],
        statuses: [
          {
            statusId: 'status-tonic',
            sourceCardId: 'fixture.strength-tonic',
            effectIndex: 0,
            text: '+3 de Ataque durante 2 vezes suas.',
            mark: 'buff',
            activation: [
              {
                kind: 'modifierFlat',
                changes: [{ modifier: 'attack', amount: 3 }],
              },
            ],
            duration: { kind: 'forOwnTurns', turns: 2 },
            remaining: 2,
          },
        ],
      },
    },
  ],
}
