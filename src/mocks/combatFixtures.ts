import type { Party, PartyActionResponse } from '../api/parties'
import type { AttackBoostPreview } from '../api/combat'
import type { CombatEventCard } from '../api/catalog'
import { howlingWolvesFixture } from './catalogFixtures'
import { partyAnticipationFixture } from './randomEventFixtures'
import { standardEquipmentState } from './partyFixtures'
import { technique } from './techniqueFixtures'

const member = partyAnticipationFixture.members[0]!
const player = member.player
const combatId = 'combat-wolves'
const enemyId = 'wolf-1'

export const executableCombatCardFixture: CombatEventCard = {
  ...howlingWolvesFixture,
  id: 'fixture.executable-wolves',
  title: 'Lobo Cinzento',
  escapeThreshold: 0,
  enemies: howlingWolvesFixture.enemies.slice(0, 1).map((enemy) => ({
    ...enemy,
    health: 8,
    modifiers: { ...enemy.modifiers, reflection: 100 },
    abilities: [
      {
        id: 'bite',
        name: 'Mordida',
        text: 'Morde o oponente.',
        form: 'targeted',
        element: null,
        cost: [],
        power: 2,
        effects: [],
        cooldown: 1,
        timing: 'combat',
        classRestriction: [],
        usesPerTurn: 1,
        target: 'opponent',
        duration: null,
        channel: null,
      },
    ],
  })),
  goodOutcome: { text: howlingWolvesFixture.goodOutcome.text, steps: [] },
  badOutcome: { text: howlingWolvesFixture.badOutcome.text, steps: [] },
}

/** Combate sem coisa ruim (REQ-255): desfecho vazio do CONTRATO 1.92. */
export const combatWithoutBadOutcomeCardFixture: CombatEventCard = {
  ...executableCombatCardFixture,
  id: 'fixture.executable-wolves-no-bad',
  badOutcome: { text: '', steps: [] },
}

const combat: NonNullable<Party['combat']> = {
  finalBoss: false,
  id: combatId,
  card: executableCombatCardFixture,
  memberId: member.id,
  cycle: 1,
  maxCycles: 20,
  turn: {
    id: 'wolf-turn',
    actorId: enemyId,
    phase: 'attack',
    attacksRemaining: 0,
  },
  order: [enemyId, member.id],
  enemies: [
    {
      id: enemyId,
      blockIndex: 0,
      health: 8,
      maxHealth: 8,
      vigor: null,
      element: null,
      effectiveModifiers: executableCombatCardFixture.enemies[0]!.modifiers,
      statuses: [],
      phase: 0,
      announcement: null,
      revealedInfo: [],
    },
  ],
  attackTargetIds: [],
  boostableCards: [],
  abilities: [],
  effects: [],
  abilityStates: [],
  unavailableOptions: [],
  escape: {
    vigorCost: 2,
    threshold: 0,
    automatic: false,
    unavailableReason: null,
  },
}

type Choice = NonNullable<Party['triggeredEffectChoice']>
const optional: Choice['effects'][number] = {
  effectId: 'passive-gold',
  origin: {
    type: 'equipmentAbility',
    equipmentSlot: 'weapon',
    cardId: 'fixture.short-sword',
    abilityId: 'passive',
    effectIndex: 0,
  },
  text: 'Pague 1 ouro para recuperar 1 de Vida.',
  mode: 'optional',
  canPay: true,
  paymentCosts: [{ type: 'automatic', costIndex: 0, text: 'Pagar 1 ouro' }],
}
const automatic: Choice['effects'][number] = {
  effectId: 'automatic-gold',
  origin: { type: 'inventory', cardId: 'fixture.lucky-coin', effectIndex: 0 },
  text: 'Perca 1 ouro.',
  mode: 'automatic',
  paymentCosts: [],
}
const manual: Choice['effects'][number] = {
  ...optional,
  effectId: 'passive-discard',
  text: 'Descarte uma carta da mão.',
  paymentCosts: [
    {
      type: 'handCards',
      costIndex: 0,
      text: 'Escolha uma carta',
      count: 1,
      eligibleCopyIds: ['h1'],
    },
  ],
}

function snapshot(
  id: string,
  activeCombat: Party['combat'],
  effects: Choice['effects'],
  choiceId = 'choice-1',
): Party {
  return {
    ...partyAnticipationFixture,
    id,
    randomEventEncounter: activeCombat
      ? null
      : partyAnticipationFixture.randomEventEncounter,
    combat: activeCombat,
    lastCombatResult: null,
    triggeredEffectChoice: effects.length
      ? {
          choiceId,
          memberId: member.id,
          decisionDeadlineAt: null,
          effects,
        }
      : null,
    members: [
      {
        ...member,
        player: {
          ...player,
          gold: 1,
          health: player.maxHealth - 2,
          down: false,
          usableAbilities: [],
          availableActions: effects.length
            ? ['resolveTriggeredEffect']
            : ['revealEvent'],
        },
      },
    ],
  }
}

const anticipation = snapshot('party-trigger-anticipation', null, [optional])
const reveal = snapshot('party-combat-reveal', null, [])
const paused = snapshot('party-trigger-enemy', combat, [optional])
const simultaneous = snapshot('party-trigger-simultaneous', combat, [
  automatic,
  optional,
])
const remaining = { ...optional, canPay: false }
const invalidPayment = snapshot(
  'party-trigger-invalid',
  null,
  [manual],
  'choice-2',
)

/** Efeito opcional pago em combate: ativação e, logo depois, a cura. */
function passiveHealed(
  targetHealth: number,
): NonNullable<PartyActionResponse['combatUpdates']> {
  return [
    {
      type: 'combatEffectActivated',
      combatId,
      actorId: member.id,
      effectId: optional.effectId,
      text: optional.text,
      cardId: 'fixture.short-sword',
      targetIds: [member.id],
    },
    {
      type: 'combatHealthChanged',
      combatId,
      actorId: member.id,
      targetId: member.id,
      amount: 1,
      targetHealth,
    },
  ]
}

function resume(
  party: Party,
  paid: boolean,
  /** Transições de outros efeitos, entre o opcional e o golpe do inimigo. */
  others: NonNullable<PartyActionResponse['combatUpdates']> = [],
): PartyActionResponse {
  const current = party.members[0]!
  const health = current.player.health + Number(paid)
  const activeCombat = party.combat
  const turnId = 'player-turn'
  return {
    ...party,
    triggeredEffectChoice: null,
    combat: activeCombat
      ? {
          ...activeCombat,
          turn: {
            id: turnId,
            actorId: member.id,
            phase: 'prepare',
            attacksRemaining: 1,
          },
          attackTargetIds: [enemyId],
        }
      : null,
    members: [
      {
        ...current,
        player: {
          ...current.player,
          gold: paid ? 0 : current.player.gold,
          health,
          availableActions: activeCombat
            ? ['combatAttack', 'endCombatTurn']
            : ['revealEvent'],
        },
      },
    ],
    combatUpdates: activeCombat
      ? [
          ...(paid ? passiveHealed(health) : []),
          ...others,
          {
            type: 'combatDamageResolved',
            combatId,
            actorId: enemyId,
            targetId: member.id,
            source: 'attack',
            hit: true,
            damage: 0,
            reflectedDamage: 0,
            targetHealth: health,
            actorHealth: 8,
          },
          {
            type: 'combatTurnStarted',
            combatId,
            actorId: member.id,
            turnId,
            cycle: 1,
          },
        ]
      : [],
  }
}

const pausedAfterReveal: PartyActionResponse = {
  ...paused,
  id: reveal.id,
  combatUpdates: [
    {
      type: 'combatStarted',
      combatId,
      cardId: executableCombatCardFixture.id,
      cardTitle: executableCombatCardFixture.title,
      participants: [
        { type: 'player', id: member.id, name: member.characterName },
        {
          type: 'enemy',
          id: enemyId,
          name: 'Lobo Cinzento',
          blockIndex: 0,
        },
      ],
    },
    {
      type: 'combatTurnStarted',
      combatId,
      actorId: enemyId,
      turnId: combat.turn.id,
      cycle: 1,
    },
  ],
}

type Scenario = {
  party: Party
  actions: Readonly<Record<string, PartyActionResponse>>
}

const automaticFirst: PartyActionResponse = {
  ...snapshot(simultaneous.id, combat, [remaining], 'choice-2'),
  members: [
    {
      ...simultaneous.members[0]!,
      player: {
        ...simultaneous.members[0]!.player,
        gold: 0,
      },
    },
  ],
  combatUpdates: [
    {
      type: 'combatEffectActivated',
      combatId,
      actorId: member.id,
      effectId: automatic.effectId,
    },
  ],
}
const optionalDeclinedFirst = resume(
  { ...simultaneous, members: automaticFirst.members },
  false,
)
const optionalPaidFirst = resume(
  simultaneous,
  true,
  automaticFirst.combatUpdates,
)
const unavailablePayment = snapshot(
  'party-trigger-unpayable',
  combat,
  [remaining],
  'choice-2',
)

const resumedCombat = resume(pausedAfterReveal, false)
export { combat as combatFixture }

const victory: NonNullable<Party['lastCombatResult']> = {
  finalBoss: false,
  combatId,
  cardId: executableCombatCardFixture.id,
  memberId: member.id,
  resolution: 'victory',
  cause: 'enemiesDefeated',
  playerDown: true,
  peakDelta: 1,
}
const fatalReflection: PartyActionResponse = {
  ...resumedCombat,
  combat: null,
  lastCombatResult: victory,
  pendingRewards: [
    {
      id: 'combat-reward',
      memberId: member.id,
      cardId: 'fixture.short-sword',
      origin: { type: 'fixed' },
      source: { type: 'combatEvent', combatId },
      destination: 'inventory',
      discardOptions: [],
      decisionDeadlineAt: null,
    },
  ],
  members: [
    {
      ...member,
      player: {
        ...player,
        health: 0,
        down: true,
        usableAbilities: [],
        availableActions: ['resolveReward'],
      },
    },
  ],
  combatUpdates: [
    {
      type: 'combatDamageResolved',
      combatId,
      actorId: member.id,
      targetId: enemyId,
      source: 'attack',
      hit: true,
      damage: 8,
      reflectedDamage: player.maxHealth - 2,
      targetHealth: 0,
      actorHealth: 0,
    },
    { type: 'combatEnded', combatId, result: victory },
  ],
}
const rewardLeft: PartyActionResponse = {
  ...fatalReflection,
  pendingRewards: [],
  members: [
    {
      ...fatalReflection.members[0]!,
      player: {
        ...fatalReflection.members[0]!.player,
        availableActions: [],
      },
    },
  ],
  combatUpdates: [],
}
const afterDecline = resume(invalidPayment, false)
const manualPaid: PartyActionResponse = {
  ...afterDecline,
  members: [
    {
      ...afterDecline.members[0]!,
      player: {
        ...afterDecline.members[0]!.player,
        hand: afterDecline.members[0]!.player.hand.slice(1),
        handCopies: afterDecline.members[0]!.player.handCopies.filter(
          ({ copyId }) => copyId !== 'h1',
        ),
      },
    },
  ],
}

const ore = 'fixture.iron-ore'
const weapon = 'fixture.short-sword'
const combatAbility = {
  equipmentSlot: 'weapon',
  abilityId: 'strike',
  targetIds: [enemyId],
  vigorCost: 1,
  paymentCosts: [{ type: 'automatic', costIndex: 0, text: 'Pague 1 Vigor' }],
  amplify: null,
} satisfies NonNullable<Party['combat']>['abilities'][number]
const combatEffect = {
  effectId: 'focus',
  origin: {
    type: 'equipment',
    equipmentSlot: 'weapon',
    cardId: weapon,
    effectIndex: 0,
  },
  text: 'Concentrar',
  targetIds: [],
  vigorCost: 0,
  paymentCosts: [],
} satisfies NonNullable<Party['combat']>['effects'][number]
const soloCombat = {
  ...resumedCombat.combat!,
  abilities: [combatAbility],
  effects: [combatEffect],
}
export const knockoutCombatFixture = soloCombat

const soloActions = [
  'activateCombatEffect',
  'useAbility',
  'escapeCombat',
  'combatAttack',
  'endCombatTurn',
] as const
const soloSnapshot: Party = {
  ...reveal,
  randomEventEncounter: null,
  combat: soloCombat,
  members: [
    {
      ...member,
      player: {
        ...resumedCombat.members[0]!.player,
        equipment: { ...player.equipment, weapon },
        equipmentStates: {
          ...player.equipmentStates,
          weapon: standardEquipmentState,
        },
        availableActions: [...soloActions],
      },
    },
  ],
}
const soloActive: PartyActionResponse = {
  ...soloSnapshot,
  combatUpdates: [
    pausedAfterReveal.combatUpdates![0]!,
    {
      type: 'combatTurnStarted',
      combatId,
      actorId: member.id,
      turnId: soloCombat.turn.id,
      cycle: 1,
    },
  ],
}
function soloAfterOption(
  type: 'useAbility' | 'activateCombatEffect',
): PartyActionResponse {
  const player = soloActive.members[0]!.player
  return {
    ...soloActive,
    combat: {
      ...soloCombat,
      abilities: [],
      effects: [],
    },
    members: [
      {
        ...member,
        player: {
          ...player,
          vigor:
            player.vigor -
            (type === 'useAbility' ? combatAbility.vigorCost : 0),
          availableActions: ['escapeCombat', 'combatAttack', 'endCombatTurn'],
        },
      },
    ],
    combatUpdates: [
      type === 'useAbility'
        ? {
            type: 'combatAbilityUsed',
            combatId,
            actorId: member.id,
            abilityId: combatAbility.abilityId,
            equipmentSlot: 'weapon',
            mountAbility: false,
            amplifiedUnits: 0,
            targetIds: [enemyId],
          }
        : {
            type: 'combatEffectActivated',
            combatId,
            actorId: member.id,
            effectId: combatEffect.effectId,
            text: combatEffect.text,
            cardId: weapon,
            targetIds: [member.id],
          },
    ],
  }
}

function soloEnd(resolution: 'escaped' | 'defeat'): PartyActionResponse {
  const escaped = resolution === 'escaped'
  const result = {
    ...victory,
    resolution,
    cause: escaped ? 'escapeSucceeded' : 'playerDown',
    playerDown: !escaped,
    peakDelta: escaped ? -2 : 0,
  } satisfies NonNullable<Party['lastCombatResult']>
  return {
    ...soloActive,
    combat: null,
    lastCombatResult: result,
    members: [
      {
        ...member,
        player: {
          ...soloActive.members[0]!.player,
          down: !escaped,
          health: escaped ? soloActive.members[0]!.player.health : 0,
          vigor:
            soloActive.members[0]!.player.vigor -
            (escaped ? soloCombat.escape.vigorCost : 0),
          availableActions: escaped ? ['endTurn'] : [],
        },
      },
    ],
    combatUpdates: [
      escaped
        ? {
            type: 'combatEscapeAttempted',
            combatId,
            actorId: member.id,
            naturalRoll: 1,
            total: 1,
            threshold: 0,
            vigorSpent: soloCombat.escape.vigorCost,
            succeeded: true,
          }
        : {
            type: 'combatDamageResolved',
            combatId,
            actorId: enemyId,
            targetId: member.id,
            source: 'attack',
            hit: true,
            damage: soloActive.members[0]!.player.health,
            reflectedDamage: 0,
            targetHealth: 0,
            actorHealth: 8,
          },
      { type: 'combatEnded', combatId, result },
    ],
  }
}

const preparePlayer: Party['members'][number]['player'] = {
  ...player,
  equipment: { ...player.equipment, weapon },
  equipmentStates: {
    ...player.equipmentStates,
    weapon: standardEquipmentState,
  },
  inventory: [{ cardId: ore, quantity: 2 }],
  availableActions: ['prepare', 'endTurn'],
  usableAbilities: [
    {
      equipmentSlot: 'weapon',
      abilityId: 'focus',
      amplify: {
        text: 'Amplificar: pague 1 ouro por unidade.',
        maxUnits: 1,
        payableUnits: 1,
        unitPaymentCosts: [
          { type: 'automatic', costIndex: 0, text: 'Pague 1 ouro' },
        ],
      },
      targetIds: [],
      vigorCost: 0,
      paymentCosts: [
        { type: 'automatic', costIndex: 0, text: 'Custo autom?tico' },
        {
          type: 'handCards',
          costIndex: 1,
          text: 'Descarte uma carta',
          count: 1,
          eligibleCopyIds: ['h1'],
        },
        {
          type: 'equipmentSlots',
          costIndex: 2,
          text: 'Entregue o equipamento',
          count: 1,
          eligibleSlots: ['weapon'],
        },
        {
          type: 'resources',
          costIndex: 3,
          text: 'Primeiro min?rio',
          count: 1,
          eligibleResources: [{ cardId: ore, maxCopies: 2 }],
        },
        {
          type: 'resources',
          costIndex: 4,
          text: 'Segundo min?rio',
          count: 1,
          eligibleResources: [{ cardId: ore, maxCopies: 2 }],
        },
      ],
    },
  ],
}
const prepareParty: Party = {
  ...snapshot('party-combat-prepare', null, []),
  randomEventEncounter: null,
  members: [{ ...member, player: preparePlayer }],
}
const prepared: PartyActionResponse = {
  ...prepareParty,
  members: [
    {
      ...member,
      player: {
        ...preparePlayer,
        equipment: { ...preparePlayer.equipment, weapon: null },
        equipmentStates: { ...preparePlayer.equipmentStates, weapon: null },
        inventory: [],
        hand: preparePlayer.hand.slice(1),
        handCopies: preparePlayer.handCopies.filter(
          ({ copyId }) => copyId !== 'h1',
        ),
        availableActions: ['endTurn'],
        usableAbilities: [],
      },
    },
  ],
  combatUpdates: [],
}

const soloResponses = {
  'combatAttack:wolf-1': fatalReflection,
  'resolveReward:combat-reward:leave': rewardLeft,
  escapeCombat: soloEnd('escaped'),
  endCombatTurn: soloEnd('defeat'),
  useAbility: soloAfterOption('useAbility'),
  activateCombatEffect: soloAfterOption('activateCombatEffect'),
}

const withoutBadCard = (response: PartyActionResponse): PartyActionResponse => {
  const result = response.lastCombatResult
  if (result === null || result === undefined) return response
  const next = { ...result, cardId: combatWithoutBadOutcomeCardFixture.id }
  return {
    ...response,
    lastCombatResult: next,
    combatUpdates: response.combatUpdates?.map((update) =>
      update.type === 'combatEnded' ? { ...update, result: next } : update,
    ),
  }
}

/**
 * FEAT-42 (CONTRATO v1.105): Machado Rúnico em combate, mão com 2 cartas de
 * Força e 1 de Destreza, Vigor 10. Só respostas prontas por número de unidades.
 */
const amplifyHand = [
  { copyId: 's1', cardId: 'fixture.strength-basic' },
  { copyId: 's2', cardId: 'fixture.strength-basic' },
  { copyId: 'd1', cardId: 'fixture.dexterity-basic' },
]
const amplifyOption = {
  equipmentSlot: 'weapon',
  abilityId: 'cleave',
  targetIds: [enemyId],
  vigorCost: 2,
  paymentCosts: [{ type: 'automatic', costIndex: 0, text: 'Pague 2 Vigor' }],
  amplify: {
    maxUnits: 3,
    payableUnits: 2,
    unitPaymentCosts: [
      {
        type: 'handCards',
        costIndex: 0,
        count: 1,
        eligibleCopyIds: ['s1', 's2'],
        text: 'Descarte 1 carta de Força',
      },
    ],
    text: 'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
  },
} satisfies NonNullable<Party['combat']>['abilities'][number]
const plainOption = {
  ...amplifyOption,
  abilityId: 'bash',
  amplify: null,
} satisfies NonNullable<Party['combat']>['abilities'][number]
export const amplifyCombatOptionFixture = amplifyOption
export const amplifyCombatHandFixture = amplifyHand
const amplifySnapshot: Party = {
  ...soloSnapshot,
  id: 'party-combat-amplify',
  combat: { ...soloCombat, abilities: [amplifyOption, plainOption] },
  members: [
    {
      ...member,
      player: {
        ...soloSnapshot.members[0]!.player,
        equipment: { ...player.equipment, weapon: 'fixture.rune-axe' },
        hand: amplifyHand.map(({ cardId }) => cardId),
        handCopies: amplifyHand,
        vigor: 10,
      },
    },
  ],
}
function amplifyAfter(units: number): PartyActionResponse {
  const base = amplifySnapshot.members[0]!
  const paid = amplifyHand.slice(units)
  return {
    ...soloActive,
    combat: { ...soloCombat, abilities: [] },
    members: [
      {
        ...base,
        player: {
          ...base.player,
          vigor: 8,
          hand: paid.map(({ cardId }) => cardId),
          handCopies: paid,
          availableActions: ['escapeCombat', 'combatAttack', 'endCombatTurn'],
        },
      },
    ],
    combatUpdates: [
      {
        type: 'combatAbilityUsed',
        combatId,
        actorId: member.id,
        abilityId: 'cleave',
        equipmentSlot: 'weapon',
        mountAbility: false,
        amplifiedUnits: units,
        targetIds: [enemyId],
      },
    ],
  }
}

/**
 * FEAT-52 (CONTRATO v1.173): Guerreiro com Força, Força, Resistência, Sabedoria
 * e Sorte. Prévias e respostas prontas para cada escolha possível de cartas.
 */
const boostHand = [
  { copyId: 'f1', cardId: 'fixture.strength-basic' },
  { copyId: 'f2', cardId: 'fixture.strength-basic' },
  { copyId: 'r1', cardId: 'fixture.endurance-basic' },
  { copyId: 's1', cardId: 'fixture.wisdom-basic' },
  { copyId: 'l1', cardId: 'fixture.luck-basic' },
]
const boostPreview = (
  bonusPercent: number,
  boostedAttack: number,
  ...parts: [percent: number, text: string][]
): AttackBoostPreview => ({
  bonusPercent,
  capped: false,
  attack: 6,
  boostedAttack,
  parts: parts.map(([percent, text]) => ({ percent, text })),
})
const oneStrength = boostPreview(20, 7, [20, '1 carta principal'])
const strengthAndWisdom = boostPreview(
  35,
  8,
  [20, '1 carta principal'],
  [10, '1 carta secundária'],
  [5, '2 cartas no mesmo ataque'],
)
const mixedPair = boostPreview(
  60,
  10,
  [40, '2 cartas principais'],
  [5, '2 cartas no mesmo ataque'],
  [15, 'Dupla mista de Força e Resistência'],
)
const mixedPairAndWisdom = boostPreview(
  75,
  11,
  [40, '2 cartas principais'],
  [10, '1 carta secundária'],
  [10, '3 cartas no mesmo ataque'],
  [15, 'Dupla mista de Força e Resistência'],
)
/** Chave: cópias escolhidas, na ordem da mão. */
export const attackBoostPreviews: Readonly<Record<string, AttackBoostPreview>> =
  {
    f1: oneStrength,
    f2: oneStrength,
    r1: oneStrength,
    s1: boostPreview(10, 7, [10, '1 carta secundária']),
    'f1,f2': boostPreview(
      60,
      10,
      [40, '2 cartas principais'],
      [5, '2 cartas no mesmo ataque'],
      [15, 'Dupla de Força'],
    ),
    'f1,r1': mixedPair,
    'f2,r1': mixedPair,
    'f1,s1': strengthAndWisdom,
    'f2,s1': strengthAndWisdom,
    'r1,s1': strengthAndWisdom,
    'f1,f2,r1': boostPreview(
      85,
      12,
      [60, '3 cartas principais'],
      [10, '3 cartas no mesmo ataque'],
      [15, 'Dupla de Força'],
    ),
    'f1,f2,s1': boostPreview(
      75,
      11,
      [40, '2 cartas principais'],
      [10, '1 carta secundária'],
      [10, '3 cartas no mesmo ataque'],
      [15, 'Dupla de Força'],
    ),
    'f1,r1,s1': mixedPairAndWisdom,
    'f2,r1,s1': mixedPairAndWisdom,
    'f1,f2,r1,s1': boostPreview(
      100,
      13,
      [60, '3 cartas principais'],
      [10, '1 carta secundária'],
      [15, '4 cartas no mesmo ataque'],
      [15, 'Dupla de Força'],
    ),
    // FEAT-60, lote 3: segundo ataque do Mestre Marcial.
    d1: { ...boostPreview(20, 6, [20, '1 carta principal']), attack: 5 },
    d2: { ...boostPreview(20, 6, [20, '1 carta principal']), attack: 5 },
    'd1,d2': {
      ...boostPreview(
        60,
        8,
        [40, '2 cartas principais'],
        [5, '2 cartas no mesmo ataque'],
        [15, 'Dupla de Destreza'],
      ),
      attack: 5,
    },
  }
const boostSnapshot: Party = {
  ...soloSnapshot,
  id: 'party-combat-boost',
  combat: {
    ...soloCombat,
    boostableCards: [
      { copyId: 'f1', role: 'main' },
      { copyId: 'f2', role: 'main' },
      { copyId: 'r1', role: 'main' },
      { copyId: 's1', role: 'secondary' },
    ],
  },
  members: [
    {
      ...member,
      player: {
        ...soloSnapshot.members[0]!.player,
        hand: boostHand.map(({ cardId }) => cardId),
        handCopies: boostHand,
        // FEAT-56: disponível antes do primeiro ataque.
        classTechniques: [technique],
      },
    },
  ],
}
/** FEAT-59: o segundo inimigo impede o Reforço. */
const forbiddenId = 'wolf-2'
const boostForbiddenSnapshot: Party = {
  ...boostSnapshot,
  id: 'party-combat-boost-forbidden',
  combat: {
    ...boostSnapshot.combat!,
    card: {
      ...soloCombat.card,
      enemies: [...soloCombat.card.enemies, ...soloCombat.card.enemies],
    },
    order: [...soloCombat.order, forbiddenId],
    enemies: [
      ...soloCombat.enemies,
      { ...soloCombat.enemies[0]!, id: forbiddenId, blockIndex: 1 },
    ],
    attackTargetIds: [enemyId, forbiddenId],
    boostTargetIds: [enemyId],
  },
}
function boostAfter(
  copyIds: readonly string[],
  bonusPercent: number,
  snapshot = boostSnapshot,
  attackedId = enemyId,
): PartyActionResponse {
  const combat = snapshot.combat!
  const { player } = snapshot.members[0]!
  const spent = boostHand.filter(({ copyId }) => copyIds.includes(copyId))
  const kept = boostHand.filter(({ copyId }) => !copyIds.includes(copyId))
  const boosted = spent.length > 0
  const targetHealth = boosted ? 2 : 5
  return {
    ...snapshot,
    combat: {
      ...combat,
      boostableCards: [],
      turn: { ...combat.turn, phase: 'attack', attacksRemaining: 0 },
      enemies: combat.enemies.map((enemy) =>
        enemy.id === attackedId ? { ...enemy, health: targetHealth } : enemy,
      ),
      attackTargetIds: [],
      abilities: [],
      effects: [],
    },
    members: [
      {
        ...member,
        player: {
          ...player,
          classTechniques: player.classTechniques.map((entry) => ({
            ...entry,
            available: false,
            unavailableReason: 'A preparação deste turno já acabou.',
          })),
          hand: kept.map(({ cardId }) => cardId),
          handCopies: kept,
          attributeDiscardPileCount:
            player.attributeDiscardPileCount + spent.length,
          availableActions: ['escapeCombat', 'endCombatTurn'],
        },
      },
    ],
    combatUpdates: [
      ...(boosted
        ? [
            {
              type: 'combatAttackBoosted' as const,
              combatId,
              actorId: member.id,
              targetId: attackedId,
              cards: spent,
              bonusPercent,
            },
          ]
        : []),
      {
        type: 'combatDamageResolved',
        combatId,
        actorId: member.id,
        targetId: enemyId,
        source: 'attack',
        hit: true,
        damage: 8 - targetHealth,
        reflectedDamage: 0,
        targetHealth,
        actorHealth: player.health,
      },
    ],
  }
}
const boostActions = (snapshot: Party) =>
  Object.fromEntries([
    ['combatAttack:wolf-1', boostAfter([], 0, snapshot)],
    ['combatAttack:wolf-2', boostAfter([], 0, snapshot, forbiddenId)],
    ...Object.entries(attackBoostPreviews).map(([key, { bonusPercent }]) => [
      `combatAttack:wolf-1:${key}`,
      boostAfter(key.split(','), bonusPercent, snapshot),
    ]),
  ]) as Record<string, PartyActionResponse>

/** FEAT-47 (CONTRATO v1.147): três respostas prontas, na ordem do cenário. */
const phasesCard: CombatEventCard = {
  ...executableCombatCardFixture,
  enemies: executableCombatCardFixture.enemies.map((enemy) => ({
    ...enemy,
    abilities: enemy.abilities.map((ability) => ({
      ...ability,
      telegraphed: true,
    })),
    phases: [
      {
        healthBelowPercent: 70,
        behavior: 'hunter',
        modifiers: { attack: 2, defense: -1 },
      },
      {
        healthBelowPercent: 30,
        targetPriority: ['knockoutChance', 'lowestHealth'],
      },
    ],
  })),
}
type PhasesEnemy = Partial<NonNullable<Party['combat']>['enemies'][number]>
function phasesParty(enemy: PhasesEnemy): Party {
  return {
    ...soloSnapshot,
    id: 'party-combat-phases',
    combat: {
      ...soloCombat,
      card: phasesCard,
      enemies: soloCombat.enemies.map((current) => ({ ...current, ...enemy })),
    },
  }
}
function phasesStep(
  enemy: PhasesEnemy,
  combatUpdates: NonNullable<PartyActionResponse['combatUpdates']>,
): PartyActionResponse {
  return { ...phasesParty(enemy), combatUpdates }
}
const announcedEnemy = {
  health: 5,
  phase: 1,
  announcement: { abilityId: 'bite', targetIds: [member.id] },
}
const phasesActions = {
  'combatAttack:wolf-1': phasesStep({ health: 5, phase: 1 }, [
    {
      type: 'combatDamageResolved',
      combatId,
      actorId: member.id,
      targetId: enemyId,
      source: 'attack',
      hit: true,
      damage: 3,
      reflectedDamage: 0,
      targetHealth: 5,
      actorHealth: player.maxHealth - 2,
    },
    { type: 'combatPhaseEntered', combatId, actorId: enemyId, phase: 1 },
  ]),
  endCombatTurn: phasesStep(announcedEnemy, [
    {
      type: 'combatAbilityAnnounced',
      combatId,
      actorId: enemyId,
      abilityId: 'bite',
      targetIds: [member.id],
    },
  ]),
  useAbility: phasesStep({ health: 5, phase: 1 }, [
    {
      type: 'combatAnnouncementCanceled',
      combatId,
      actorId: enemyId,
      abilityId: 'bite',
      reason: 'silenced',
    },
  ]),
}
const phasesSnapshot = phasesParty({})
const announcedSnapshot = {
  ...phasesParty(announcedEnemy),
  id: 'party-combat-announced',
}

/** REQ-311: três aliados, três inimigos e todas as ações do turno, para o palco. */
const crowdEnemies = ['wolf-1', 'wolf-2', 'wolf-3']
const crowdSnapshot: Party = {
  ...soloSnapshot,
  id: 'party-combat-crowd',
  combat: {
    ...soloCombat,
    // REQ-312: três lobos iguais, um bloco por inimigo.
    card: {
      ...soloCombat.card,
      enemies: crowdEnemies.flatMap(() => soloCombat.card.enemies),
    },
    participants: [member.id, 'Bruna', 'Caio'].map((memberId) => ({
      memberId,
      health: 20,
      maxHealth: 22,
      condition: 'standing' as const,
    })),
    order: [member.id, 'Bruna', 'Caio', ...crowdEnemies],
    enemies: crowdEnemies.map((id, blockIndex) => ({
      ...soloCombat.enemies[0]!,
      id,
      blockIndex,
    })),
    attackTargetIds: crowdEnemies,
    abilities: [{ ...combatAbility, targetIds: crowdEnemies }],
  },
  members: soloSnapshot.members.map((current) => ({
    ...current,
    player: {
      ...current.player,
      availableActions: [...soloActions],
    },
  })),
}

/**
 * FEAT-50 (CONTRATO v1.168): só os modificadores revelados, uma habilidade
 * bloqueada com motivo e uma ação que responde com as transições novas.
 */
const study = {
  ...combatEffect,
  effectId: 'study',
  text: 'Estudar o inimigo',
  targetIds: [enemyId],
}
const hurtPlayer = soloSnapshot.members[0]!.player
const secretsSnapshot: Party = {
  ...soloSnapshot,
  id: 'party-combat-secrets',
  objectives: {
    completedDimensions: [],
    current: {
      dimensionCardId: 'fixture.test-dimension',
      name: 'Dimensão de Teste',
      steps: [
        {
          type: 'gatherItems',
          status: 'current',
          items: [
            {
              cardId: 'fixture.shard',
              required: 3,
              hint: 'Dizem que as raízes mais velhas guardam promessas.',
            },
          ],
          members: [
            {
              memberId: member.id,
              items: [{ cardId: 'fixture.shard', quantity: 0, missing: 3 }],
            },
          ],
        },
      ],
    },
  },
  combat: {
    ...soloCombat,
    card: {
      ...phasesCard,
      enemies: phasesCard.enemies.map((enemy) => ({ ...enemy, vigor: 3 })),
    },
    enemies: soloCombat.enemies.map((enemy) => ({
      ...enemy,
      vigor: 3,
      revealedInfo: ['modifiers'],
    })),
    attackTargetIds: [enemyId],
    abilities: [],
    effects: [study],
    unavailableOptions: [
      {
        type: 'ability',
        abilityId: 'strike',
        equipmentSlot: 'weapon',
        targetId: null,
        reasonText: 'Faltam 2 de Vigor.',
      },
    ],
  },
  members: [
    {
      ...soloSnapshot.members[0]!,
      player: { ...hurtPlayer, health: hurtPlayer.maxHealth - 5 },
    },
  ],
}
const studied: PartyActionResponse = {
  ...secretsSnapshot,
  combat: {
    ...secretsSnapshot.combat!,
    enemies: secretsSnapshot.combat!.enemies.map((enemy) => ({
      ...enemy,
      revealedInfo: ['modifiers', 'abilities', 'vigor', 'phases'],
    })),
    effects: [],
  },
  members: [
    {
      ...soloSnapshot.members[0]!,
      player: { ...hurtPlayer, health: hurtPlayer.maxHealth - 2 },
    },
  ],
  combatUpdates: [
    {
      type: 'combatEffectActivated',
      combatId,
      actorId: member.id,
      effectId: study.effectId,
      text: study.text,
      cardId: weapon,
      targetIds: [enemyId],
    },
    {
      type: 'combatHealthChanged',
      combatId,
      actorId: member.id,
      targetId: member.id,
      amount: 3,
      targetHealth: hurtPlayer.maxHealth - 2,
    },
    {
      type: 'combatEnemyInfoRevealed',
      combatId,
      actorId: member.id,
      targetIds: [enemyId],
      info: ['abilities', 'vigor', 'phases'],
    },
  ],
}

const peak30 = { label: 'Pico', operation: 'multiply', amount: 1.3 } as const
const at30 = (amount: number) => [
  { label: 'Base da classe', operation: 'add' as const, amount },
  peak30,
]
const warrior30 = {
  effectiveModifiers: {
    attack: 7,
    defense: 6,
    accuracy: 58,
    evasion: 19,
    celerity: 10,
    piercing: 0,
    reflection: 0,
  },
  modifierBreakdown: {
    attack: at30(6),
    defense: at30(5),
    accuracy: at30(45),
    evasion: at30(15),
    celerity: at30(8),
    piercing: at30(0),
    reflection: at30(0),
  },
}
/** FEAT-60 (CONTRATO v1.196): Guerreiro com Pico 30 e trava cumprida. */
function specialized(
  specializationId: 'gladiator' | 'swordsman',
  overrides: Partial<Party['members'][number]['player']>,
): Party {
  return {
    ...soloSnapshot,
    id: `party-combat-${specializationId}`,
    members: [
      {
        ...soloSnapshot.members[0]!,
        player: {
          ...hurtPlayer,
          peak: 30,
          maxHealth: 26,
          health: 26,
          specializations: [
            { classId: 'warrior', specializationId, deckLockMet: true },
          ],
          ...overrides,
        },
      },
    ],
  }
}
/** Ciclo 3: +2 de Ataque, 10 no total. */
const gladiatorBase = specialized('gladiator', {
  equipment: { ...hurtPlayer.equipment, weapon: null },
  equipmentStates: { ...hurtPlayer.equipmentStates, weapon: null },
  effectiveModifiers: { ...warrior30.effectiveModifiers, attack: 10 },
  modifierBreakdown: {
    ...warrior30.modifierBreakdown,
    attack: [
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Gladiador', operation: 'add', amount: 2 },
      peak30,
    ],
  },
  statuses: [
    {
      statusId: 'status-gladiator',
      sourceCardId: null,
      sourceSpecialization: {
        classId: 'warrior',
        specializationId: 'gladiator',
      },
      effectIndex: 0,
      text: 'Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.',
      mark: 'buff',
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
      ],
      duration: { kind: 'untilNextCombatEnd' },
      remaining: null,
    },
  ],
})
const gladiatorSnapshot: Party = {
  ...gladiatorBase,
  combat: { ...soloCombat, cycle: 3, abilities: [], effects: [] },
}
const swordsmanSnapshot = specialized('swordsman', {
  // A Espada Curta soma +2 de Ataque.
  effectiveModifiers: {
    ...warrior30.effectiveModifiers,
    attack: 10,
    accuracy: 71,
  },
  modifierBreakdown: {
    ...warrior30.modifierBreakdown,
    attack: [
      { label: 'Base da classe', operation: 'add', amount: 6 },
      { label: 'Espada Curta', operation: 'add', amount: 2 },
      peak30,
    ],
    accuracy: [
      { label: 'Base da classe', operation: 'add', amount: 45 },
      { label: 'Espadachim', operation: 'add', amount: 10 },
      peak30,
    ],
  },
})
const swordsman = swordsmanSnapshot.members[0]!
const swordsmanAttack: PartyActionResponse = {
  ...swordsmanSnapshot,
  combat: {
    ...soloCombat,
    turn: { ...soloCombat.turn, phase: 'attack', attacksRemaining: 0 },
    attackTargetIds: [],
    abilities: [],
    effects: [],
  },
  members: [
    {
      ...swordsman,
      player: {
        ...swordsman.player,
        hand: [...swordsman.player.hand, 'fixture.strength-basic'],
        handCopies: [
          ...swordsman.player.handCopies,
          { copyId: 'drawn-1', cardId: 'fixture.strength-basic' },
        ],
        attributeDeckCount: swordsman.player.attributeDeckCount - 1,
        availableActions: ['endCombatTurn'],
      },
    },
  ],
  combatUpdates: [
    {
      type: 'combatEffectActivated',
      combatId,
      actorId: member.id,
      effectId: 'swordsman-draw',
      text: 'No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.',
      cardId: null,
      targetIds: [member.id],
    },
    {
      type: 'combatDamageResolved',
      combatId,
      actorId: member.id,
      targetId: enemyId,
      source: 'attack',
      hit: false,
      damage: 0,
      reflectedDamage: 0,
      targetHealth: soloCombat.enemies[0]!.health,
      actorHealth: 26,
    },
  ],
}

/**
 * FEAT-60, lote 3 (CONTRATO v1.205): Mestre Marcial sem arma, com dois ataques
 * no turno. O primeiro, sem Reforço, deixa um; o segundo, reforçado, nenhum.
 */
const martialHand = [
  { copyId: 'd1', cardId: 'fixture.dexterity-basic' },
  { copyId: 'd2', cardId: 'fixture.dexterity-basic' },
  { copyId: 'r1', cardId: 'fixture.endurance-basic' },
]
const martialSnapshot: Party = {
  ...soloSnapshot,
  id: 'party-combat-martial-master',
  combat: {
    ...soloCombat,
    turn: { ...soloCombat.turn, phase: 'prepare', attacksRemaining: 2 },
    boostableCards: [
      { copyId: 'd1', role: 'main' },
      { copyId: 'd2', role: 'main' },
    ],
    abilities: [],
    effects: [],
  },
  members: [
    {
      ...soloSnapshot.members[0]!,
      player: {
        ...hurtPlayer,
        playerClasses: [{ playerClass: 'monk', deckLockMet: true }],
        specializations: [
          {
            classId: 'monk',
            specializationId: 'martial-master',
            deckLockMet: true,
          },
        ],
        peak: 30,
        maxHealth: 26,
        health: 26,
        equipment: { ...hurtPlayer.equipment, weapon: null },
        equipmentStates: { ...hurtPlayer.equipmentStates, weapon: null },
        effectiveModifiers: {
          attack: 5,
          defense: 2,
          accuracy: 59,
          evasion: 33,
          celerity: 15,
          piercing: 0,
          reflection: 0,
        },
        modifierBreakdown: {
          attack: at30(4),
          defense: at30(2),
          accuracy: at30(46),
          evasion: at30(26),
          celerity: at30(12),
          piercing: at30(0),
          reflection: at30(0),
        },
        hand: martialHand.map(({ cardId }) => cardId),
        handCopies: martialHand,
        availableActions: ['escapeCombat', 'combatAttack', 'endCombatTurn'],
      },
    },
  ],
}
function martialAttack(
  attacksRemaining: number,
  targetHealth: number,
  damage: number,
  boost?: { cards: typeof martialHand; bonusPercent: number },
): PartyActionResponse {
  const combat = martialSnapshot.combat!
  const host = martialSnapshot.members[0]!
  const spent = boost?.cards ?? []
  const kept = martialHand.filter((copy) => !spent.includes(copy))
  const done = attacksRemaining === 0
  return {
    ...martialSnapshot,
    combat: {
      ...combat,
      turn: { ...combat.turn, phase: 'attack', attacksRemaining },
      enemies: combat.enemies.map((enemy) => ({
        ...enemy,
        health: targetHealth,
      })),
      ...(done && { attackTargetIds: [], boostableCards: [] }),
    },
    members: [
      {
        ...host,
        player: {
          ...host.player,
          hand: kept.map(({ cardId }) => cardId),
          handCopies: kept,
          attributeDiscardPileCount:
            host.player.attributeDiscardPileCount + spent.length,
          availableActions: done
            ? ['escapeCombat', 'endCombatTurn']
            : host.player.availableActions,
        },
      },
    ],
    combatUpdates: [
      ...(boost
        ? [
            {
              type: 'combatAttackBoosted' as const,
              combatId,
              actorId: member.id,
              targetId: enemyId,
              ...boost,
            },
          ]
        : []),
      {
        type: 'combatDamageResolved',
        combatId,
        actorId: member.id,
        targetId: enemyId,
        source: 'attack',
        hit: true,
        damage,
        reflectedDamage: 0,
        targetHealth,
        actorHealth: 26,
      },
    ],
  }
}

const scenarios: ReadonlyMap<unknown, Scenario> = new Map<unknown, Scenario>([
  [
    secretsSnapshot.id,
    { party: secretsSnapshot, actions: { activateCombatEffect: studied } },
  ],
  [
    amplifySnapshot.id,
    {
      party: amplifySnapshot,
      actions: {
        useAbility: amplifyAfter(0),
        'useAbility:amplify:2': amplifyAfter(2),
      },
    },
  ],
  [
    boostSnapshot.id,
    { party: boostSnapshot, actions: boostActions(boostSnapshot) },
  ],
  [
    boostForbiddenSnapshot.id,
    {
      party: boostForbiddenSnapshot,
      actions: boostActions(boostForbiddenSnapshot),
    },
  ],
  [gladiatorSnapshot.id, { party: gladiatorSnapshot, actions: {} }],
  [
    swordsmanSnapshot.id,
    {
      party: swordsmanSnapshot,
      actions: { [`combatAttack:${enemyId}`]: swordsmanAttack },
    },
  ],
  [
    martialSnapshot.id,
    {
      party: martialSnapshot,
      actions: {
        [`combatAttack:${enemyId}`]: martialAttack(1, 6, 2),
        [`combatAttack:${enemyId}:d1`]: martialAttack(0, 2, 4, {
          cards: martialHand.slice(0, 1),
          bonusPercent: 20,
        }),
        [`combatAttack:${enemyId}:d2`]: martialAttack(0, 2, 4, {
          cards: martialHand.slice(1, 2),
          bonusPercent: 20,
        }),
        [`combatAttack:${enemyId}:d1,d2`]: martialAttack(0, 1, 5, {
          cards: martialHand.slice(0, 2),
          bonusPercent: 60,
        }),
        endCombatTurn: soloEnd('defeat'),
      },
    },
  ],
  [crowdSnapshot.id, { party: crowdSnapshot, actions: {} }],
  [phasesSnapshot.id, { party: phasesSnapshot, actions: phasesActions }],
  [announcedSnapshot.id, { party: announcedSnapshot, actions: phasesActions }],
  [
    'party-combat-solo',
    {
      party: { ...reveal, id: 'party-combat-solo' },
      actions: { ...soloResponses, 'revealEvent:e1': soloActive },
    },
  ],
  [
    'party-combat-immediate',
    {
      party: { ...reveal, id: 'party-combat-immediate' },
      actions: {
        'revealEvent:e1': {
          ...fatalReflection,
          combatUpdates: [
            ...soloActive.combatUpdates!,
            ...fatalReflection.combatUpdates!,
          ],
        },
      },
    },
  ],
  [
    'party-combat-active',
    {
      party: { ...soloSnapshot, id: 'party-combat-active' },
      actions: soloResponses,
    },
  ],
  [
    'party-combat-no-bad',
    {
      party: {
        ...soloSnapshot,
        id: 'party-combat-no-bad',
        combat: {
          ...soloCombat,
          card: combatWithoutBadOutcomeCardFixture,
        },
      },
      actions: Object.fromEntries(
        Object.entries(soloResponses).map(([key, response]) => [
          key,
          withoutBadCard(response),
        ]),
      ),
    },
  ],
  [
    prepareParty.id,
    { party: prepareParty, actions: { 'prepare:useAbility': prepared } },
  ],
  [
    reveal.id,
    {
      party: reveal,
      actions: {
        'revealEvent:e1': pausedAfterReveal,
        'passive-gold:decline': resumedCombat,
        'combatAttack:wolf-1': fatalReflection,
        'resolveReward:combat-reward:leave': rewardLeft,
        'passive-gold:pay': resume(pausedAfterReveal, true),
      },
    },
  ],
  [
    'party-trigger-anticipation-decline',
    {
      party: { ...anticipation, id: 'party-trigger-anticipation-decline' },
      actions: {
        'passive-gold:decline': resume(anticipation, false),
      },
    },
  ],
  [
    anticipation.id,
    {
      party: anticipation,
      actions: {
        'passive-gold:decline': resume(anticipation, false),
        'passive-gold:pay': resume(anticipation, true),
      },
    },
  ],
  [
    paused.id,
    {
      party: paused,
      actions: {
        'passive-gold:decline': resume(paused, false),
        'passive-gold:pay': resume(paused, true),
      },
    },
  ],
  [
    simultaneous.id,
    {
      party: simultaneous,
      actions: {
        'automatic-gold:resolve': automaticFirst,
        'passive-gold:pay': optionalPaidFirst,
        'passive-gold:decline': {
          ...optionalDeclinedFirst,
          combatUpdates: [
            ...automaticFirst.combatUpdates!,
            ...optionalDeclinedFirst.combatUpdates!,
          ],
        },
        'passive-gold:decline:choice-2': resume(automaticFirst, false),
      },
    },
  ],
  [
    unavailablePayment.id,
    {
      party: unavailablePayment,
      actions: {
        'passive-gold:decline': resume(unavailablePayment, false),
      },
    },
  ],
  [
    invalidPayment.id,
    {
      party: invalidPayment,
      actions: {
        'passive-discard:decline': resume(invalidPayment, false),
        'passive-discard:pay': manualPaid,
      },
    },
  ],
])

const confirmed = new Map<unknown, Party>()

export function resetCombatScenarios() {
  confirmed.clear()
}

export function combatScenario(partyId: unknown) {
  const scenario = scenarios.get(partyId)
  if (scenario)
    return { ...scenario, party: confirmed.get(partyId) ?? scenario.party }
}

export function acceptCombatResponse(
  partyId: unknown,
  response: PartyActionResponse,
) {
  const { combatUpdates, ...snapshot } = response
  const party = { ...snapshot, id: String(partyId) }
  confirmed.set(partyId, party)
  return { ...party, combatUpdates: combatUpdates ?? [] }
}
