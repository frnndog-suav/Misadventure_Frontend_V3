import { HttpResponse } from 'msw'
import type { Party, PartyActionResponse } from '../api/parties'
import { emberShardFixture, ironOreFixture } from './catalogFixtures'
import { combatScenario } from './combatFixtures'
import { actionNotAllowedFixture, partyInSessionFixture } from './partyFixtures'

/**
 * FEAT-60, lotes 4 a 9 (CONTRATO v1.218): janelas de escolha, com os formatos
 * recebidos da API. Respostas prontas; nada é sorteado nem conferido aqui.
 */
type Choice = NonNullable<Party['effectChoice']>
type Player = Party['members'][number]['player']

const host = partyInSessionFixture.members[0]!

function withPlayer(party: Party, change: Partial<Player>): Party {
  return {
    ...party,
    members: party.members.map((member) =>
      member.isHost
        ? { ...member, player: { ...member.player, ...change } }
        : member,
    ),
  }
}

const choice = (
  classId: Choice['origin']['classId'],
  specializationId: string,
  change: Partial<Choice>,
): Choice => ({
  choiceId: `${specializationId}:effect-choice:1`,
  memberId: host.id,
  origin: {
    type: 'specialization',
    classId,
    specializationId,
    effectIndex: 0,
  },
  text: '',
  options: [],
  min: 1,
  max: 1,
  ordered: false,
  canDecline: true,
  ...change,
})

function paused(id: string, base: Party, effectChoice: Choice): Party {
  return {
    ...withPlayer(base, { availableActions: ['resolveEffectChoice'] }),
    id,
    effectChoice,
  }
}

export const oracleChoiceFixture = paused(
  'party-escolha-oraculo',
  partyInSessionFixture,
  choice('cleric', 'oracle', {
    text: 'Uma vez por vez, veja as 3 cartas do topo do seu deck de atributos e reordene-as.',
    options: ['strength', 'endurance', 'dexterity'].map((attribute, i) => ({
      type: 'attributeCard',
      optionId: String(i),
      cardId: `fixture.${attribute}-basic`,
    })),
    min: 3,
    max: 3,
    ordered: true,
    canDecline: false,
  }),
)

export const tricksterChoiceFixture = paused(
  'party-escolha-trapaceiro',
  partyInSessionFixture,
  choice('rogue', 'trickster', {
    text: 'Uma vez por vez, em fuga, evento ou ferreiro, role dois D20 e escolha um.',
    options: [
      { type: 'die', optionId: 'first', roll: 12 },
      { type: 'die', optionId: 'second', roll: 12 },
    ],
    canDecline: false,
  }),
)

export const transmuterChoiceFixture = paused(
  'party-escolha-transmutador',
  partyInSessionFixture,
  choice('alchemist', 'transmuter', {
    text: 'Uma vez por vez, fora de combate, troque 2 materiais da mesma raridade por 1 à escolha dessa raridade.',
    options: [ironOreFixture, emberShardFixture].map(({ id }) => ({
      type: 'material',
      optionId: id,
      cardId: id,
      inputs: [ironOreFixture.id, ironOreFixture.id],
    })),
  }),
)

export const spyChoiceFixture = paused(
  'party-escolha-espiao',
  {
    ...partyInSessionFixture,
    randomEventEncounter: {
      id: 'encounter-spy',
      memberId: host.id,
      zoneType: 'urban',
      phase: 'anticipation',
      card: null,
      payments: [],
      decisionDeadlineAt: null,
      requirements: [],
      escape: null,
    },
  },
  choice('rogue', 'spy', {
    text: 'Uma vez por vez, na antecipação, veja a próxima carta de evento e decida se a manda para o fundo.',
    options: [
      {
        type: 'eventCard',
        optionId: 'bottom',
        cardId: 'fixture.wounded-traveler',
      },
    ],
  }),
)

const combatParty = combatScenario('party-combat-active')!.party
export const elementalChoiceFixture = paused(
  'party-escolha-elemental',
  combatParty,
  {
    ...choice('sorcerer', 'elemental', {
      text: 'Uma vez por combate, escolha o elemento da sua próxima habilidade.',
      options: (['fire', 'water', 'frost'] as const).map((element) => ({
        type: 'element',
        optionId: element,
        element,
      })),
    }),
    memberId: combatParty.members[0]!.id,
  },
)

/** Sem janela aberta: as três ações que a abrem. */
export const specializationActionsFixture: Party = {
  ...withPlayer(partyInSessionFixture, {
    availableActions: [
      'move',
      'inspectDeck',
      'rollTwice',
      'transmute',
      'endTurn',
    ],
    inventory: [
      { cardId: ironOreFixture.id, quantity: 3 },
      { cardId: 'fixture.healing-potion', quantity: 1 },
    ],
  }),
  id: 'party-acoes-especializacao',
}

const parties = [
  oracleChoiceFixture,
  tricksterChoiceFixture,
  transmuterChoiceFixture,
  spyChoiceFixture,
  elementalChoiceFixture,
  specializationActionsFixture,
]
const opened = {
  inspectDeck: oracleChoiceFixture,
  rollTwice: tricksterChoiceFixture,
  transmute: transmuterChoiceFixture,
}

export function effectChoiceParty(id: unknown): Party | undefined {
  return parties.find((party) => party.id === id)
}

function resolved(party: Party): PartyActionResponse {
  return {
    ...withPlayer(party, {
      availableActions: party.combat
        ? ['combatAttack', 'endCombatTurn']
        : party.randomEventEncounter
          ? ['revealEvent']
          : ['move', 'endTurn'],
    }),
    effectChoice: null,
    combatUpdates: [],
  }
}

export function effectChoiceAction(
  id: unknown,
  body: unknown,
): Response | undefined {
  const party = effectChoiceParty(id)
  if (!party) return undefined
  const action = body as { type?: string; choiceId?: string }
  const deny = (reason: string) =>
    HttpResponse.json(
      { error: { ...actionNotAllowedFixture.error, details: { reason } } },
      { status: 409 },
    )
  if (action.type === 'resolveEffectChoice') {
    // A janela pode ter sido aberta no grupo das ações, que não guarda estado.
    const known = party.effectChoice
      ? [party]
      : parties.filter(({ effectChoice }) => effectChoice)
    return known.some(
      ({ effectChoice }) => effectChoice?.choiceId === action.choiceId,
    )
      ? HttpResponse.json(resolved(party))
      : deny('staleEffectChoice')
  }
  if (party.effectChoice) return deny('choicePending')
  const next = opened[action.type as keyof typeof opened]
  return next
    ? HttpResponse.json({ ...next, id: party.id, combatUpdates: [] })
    : undefined
}
