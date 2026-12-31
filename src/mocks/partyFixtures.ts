import avatarA from '../assets/resources/peak.webp'
import avatarB from '../assets/resources/vigor.webp'
import type {
  DimensionInvalidDetails,
  Party,
  PartyInvalidDetails,
  PartyObjectives,
  PartyPage,
  PartySummary,
} from '../api/parties'

/**
 * Fixtures dos cenários do CONTRATO §3 FEAT-05 (v0.14) e FEAT-06 (v0.21) e FEAT-07 (v0.28).
 * `id`, datas, mão e mapa são gerados (e sorteados) pelo backend; aqui são
 * valores fixos de exemplo que respeitam as invariantes do cenário (D-32,
 * D-48). Só valores prontos — nenhuma regra (Princípio 3).
 */

const partyId = 'party-os-teimosos'
const strength = 'fixture.strength-basic'
const endurance = 'fixture.endurance-basic'
const blade = 'fixture.blade-of-dusk'
const shield = 'fixture.oak-shield'
const helm = 'fixture.iron-helm'
const wand = 'fixture.arcane-wand'
const potion = 'fixture.healing-potion'

/** FEAT-17 (CONTRATO v0.85): estado padrão de uma cópia de equipamento. */
export const standardEquipmentState = {
  refinement: 0,
  enchantments: [],
  primaryModifierIndex: 0,
  realigned: false,
  repairMarks: 0,
  broken: false,
}
const gear = (cardId: string) => ({
  cardId,
  quantity: 1,
  equipmentState: standardEquipmentState,
})

/** Rotas sem montaria: uma travessia direta por destino (CONTRATO v0.88). */
export function directRoutes(moveTargets: string[]) {
  return moveTargets.map((zoneId) => ({ zoneId, direct: true, via: [] }))
}

const base = (amount: number) => ({
  label: 'Base da classe',
  operation: 'add' as const,
  amount,
})
const peak = { label: 'Pico', operation: 'multiply' as const, amount: 1.1 }

const member: Party['members'][number] = {
  id: 'member-lia',
  characterName: 'Lia',
  kind: 'human',
  isHost: true,
  avatarId: null,
  player: {
    completionItems: [],
    freeScavenge: false,
    questBoard: [],
    openQuests: [],
    questChoices: [],
    specializations: [],
    playerClasses: [{ playerClass: 'warrior', deckLockMet: true }],
    classTechniques: [],
    gold: 10,
    baseHealth: 20,
    maxHealth: 22,
    health: 22,
    peak: 10,
    vigor: 10,
    modifiers: {
      attack: 6,
      defense: 5,
      accuracy: 45,
      evasion: 15,
      celerity: 8,
      piercing: 0,
      reflection: 0,
    },
    hand: [
      strength,
      endurance,
      strength,
      strength,
      endurance,
      endurance,
      strength,
    ],
    attributeDeckCount: 53,
    attributeDiscardPileCount: 0,
    zoneId: 'fixture.gray-harbor',
    respawnZoneId: 'fixture.gray-harbor',
    lastKnockout: null,
    skipNextTurn: false,
    moveTargets: ['fixture.stone-bend', 'fixture.whispering-grove'],
    // FEAT-18: sem montaria, todas as rotas são diretas.
    moveRoutes: directRoutes([
      'fixture.stone-bend',
      'fixture.whispering-grove',
    ]),
    mount: null,
    // FEAT-32, FEAT-16 e FEAT-17: a cidade inicial tem `useVault`,
    // `visitBlacksmith` e `visitMarket` (CONTRATO v0.85).
    availableActions: [
      'move',
      'recover',
      'adjustDeck',
      'useVault',
      'visitBlacksmith',
      'visitMarket',
      'endTurn',
    ],
    build: [
      { cardId: endurance, copies: 30 },
      { cardId: strength, copies: 30 },
    ],
    buildSize: 60,
    tcgFolder: [],
    tcgFolderCapacity: 30,
    // FEAT-10 (CONTRATO v0.41): ⌊modificador × (100 + Pico) ÷ 100⌋, pronto do backend.
    inventory: [],
    inventoryCapacity: 10,
    equipment: {
      head: null,
      torso: null,
      legs: null,
      feet: null,
      cape: null,
      weapon: null,
      shield: null,
      accessory: null,
    },
    purseCapacity: 300,
    statuses: [],
    activatableEffects: [],
    effectiveModifiers: {
      attack: 6,
      defense: 5,
      accuracy: 49,
      evasion: 16,
      celerity: 8,
      piercing: 0,
      reflection: 0,
    },
    // FEAT-34 (CONTRATO v1.36, cenário do grupo recém-criado): parcelas prontas do backend.
    modifierBreakdown: {
      attack: [base(6), peak],
      defense: [base(5), peak],
      accuracy: [base(45), peak],
      evasion: [base(15), peak],
      celerity: [base(8), peak],
      piercing: [base(0), peak],
      reflection: [base(0), peak],
    },
    // FEAT-32 (CONTRATO v0.46): cofre vazio e capacidades do laboratório.
    vault: { slots: [], decks: [], gold: 0 },
    vaultCapacity: 30,
    vaultDeckSlots: 10,
    vaultGoldCapacity: 2000,
    scavengeTargets: [],
    lastScavenge: null,
    // FEAT-16 (CONTRATO v0.81, cenário "Estado inicial" com fator 115). A
    // vitrine é sorteada pelo backend; aqui é fixa, de exemplo (D-62 item 5).
    expansions: {
      vaultSlots: 0,
      deckSlots: 0,
      tcgFolder: 0,
      purse: 0,
      vaultGold: 0,
    },
    market: {
      zoneId: 'fixture.gray-harbor',
      factorPercent: 115,
      priceModifiers: { buyPercent: 0, sellPercent: 0 },
      stock: [
        { cardId: potion, price: 7, copiesPerPurchase: 1 },
        { cardId: 'fixture.arrows', price: 4, copiesPerPurchase: 10 },
        { cardId: 'fixture.fishing-rod', price: 23, copiesPerPurchase: 1 },
      ],
      boosters: [{ cardId: 'fixture.booster', price: 30 }],
      showcase: [
        {
          slotIndex: 0,
          offer: { cardId: strength, price: 6, destination: 'tcgFolder' },
        },
        {
          slotIndex: 1,
          offer: {
            cardId: 'fixture.short-sword',
            price: 7,
            destination: 'inventory',
          },
        },
        {
          slotIndex: 2,
          offer: {
            cardId: 'fixture.iron-ore',
            price: 6,
            destination: 'inventory',
          },
        },
        { slotIndex: 3, offer: null },
      ],
      services: [
        { expansion: 'vaultSlots', price: 50, capacity: 35 },
        { expansion: 'deckSlots', price: 100, capacity: 11 },
        { expansion: 'tcgFolder', price: 60, capacity: 40 },
        { expansion: 'purse', price: 150, capacity: 600 },
        { expansion: 'vaultGold', price: 500, capacity: 4000 },
      ],
      sellOffers: [],
      // FEAT-18: Porto Cinzento sem Estábulo.
      stable: null,
    },
    lastMarketVisit: null,
    lastBoosterOpening: null,
    // FEAT-17 (CONTRATO v0.85): nada equipado; ferreiro do Porto Cinzento,
    // com o Fio de Brasa do cenário "Estado inicial" (limiar 0 no laboratório).
    equipmentStates: {
      head: null,
      torso: null,
      legs: null,
      feet: null,
      cape: null,
      weapon: null,
      shield: null,
      accessory: null,
    },
    blacksmith: {
      zoneId: 'fixture.gray-harbor',
      blacksmith: { equipment: [] },
      workshop: null,
      enchantments: [
        {
          enchantment: {
            id: 'ember-edge',
            name: 'Fio de Brasa',
            kind: 'element',
            element: 'fire',
            bonusPercent: 10,
            materials: [{ cardId: 'fixture.ember-shard', quantity: 1 }],
          },
          gold: 50,
          threshold: 0,
        },
      ],
      recipes: [],
    },
    lastBlacksmithVisit: null,
    handCopies: [
      strength,
      endurance,
      strength,
      strength,
      endurance,
      endurance,
      strength,
    ].map((cardId, index) => ({ cardId, copyId: `h${index + 1}` })),
    nextTurnActionPointDebt: 0,
    lastRandomEvent: null,
    lastRewardSearch: null,
    lastRewardDelivery: null,
  },
}

/** Mapa de exemplo: a cidade em (0, 0); as 4 zonas ligadas por 3 travessias. */
const dimension: Party['dimension'] = {
  dimensionCardId: 'fixture.test-dimension',
  startingCityZoneId: 'fixture.gray-harbor',
  map: {
    zones: [
      {
        zoneId: 'fixture.gray-harbor',
        x: 0,
        y: 0,
        arrows: ['north', 'east', 'south', 'west'],
      },
      {
        zoneId: 'fixture.whispering-grove',
        x: 1,
        y: 0,
        arrows: ['east', 'west'],
      },
      { zoneId: 'fixture.stone-bend', x: 0, y: 1, arrows: ['north', 'east'] },
      { zoneId: 'fixture.old-mine', x: 1, y: 1, arrows: ['west'] },
    ],
    crossings: [
      { zoneIds: ['fixture.gray-harbor', 'fixture.stone-bend'] },
      { zoneIds: ['fixture.gray-harbor', 'fixture.whispering-grove'] },
      { zoneIds: ['fixture.old-mine', 'fixture.stone-bend'] },
    ],
  },
}

/** Início da coleção (CONTRATO, "Objetivos da coleção"): nada reunido. */
export const startObjectives = (
  members: Party['members'],
): PartyObjectives => ({
  completedDimensions: [],
  current: {
    dimensionCardId: 'fixture.test-dimension',
    name: 'Dimensão de Teste',
    steps: [
      {
        type: 'gatherItems',
        status: 'current',
        items: [{ cardId: 'fixture.shard', required: 3, hint: null }],
        members: members.map(({ id }) => ({
          memberId: id,
          items: [{ cardId: 'fixture.shard', quantity: 0, missing: 3 }],
        })),
      },
    ],
  },
})

/** 201 de POST /parties com "Os Teimosos" / "Lia" / `warrior`. */
export const partyCreatedFixture: Party = {
  lastDimensionCompletion: null,
  objectives: startObjectives([member]),
  id: partyId,
  name: 'Os Teimosos',
  status: 'idle',
  members: [member],
  dimension,
  turnOrder: [member.id],
  randomEventEncounter: null,
  pendingRewards: [],
  turn: { round: 1, memberId: member.id, actionPoints: 3 },
  createdAt: '2026-11-14T21:30:00.000Z',
  savedAt: '2026-11-14T21:30:00.000Z',
}

/** 200 de POST …/session (Continuar). */
export const partyInSessionFixture: Party = {
  ...partyCreatedFixture,
  status: 'inSession',
}

export function partyWithHelpersFixture(count: number): Party {
  const [human] = partyCreatedFixture.members
  const helpers = Array.from({ length: count }, (_, index) => ({
    ...human,
    id: `fixture.helper-${index + 1}`,
    characterName: `Ajudante ${index + 1}`,
    kind: 'aiHelper' as const,
    isHost: false,
    player: {
      ...human.player,
      hand: [],
      availableActions: [],
    },
  }))
  const members = [human, ...helpers]
  return {
    ...partyCreatedFixture,
    id: `fixture.party-with-${count}-helpers`,
    status: 'idle',
    members,
    objectives: startObjectives(members),
    turnOrder: [
      helpers[0].id,
      human.id,
      ...helpers.slice(1).map(({ id }) => id),
    ],
    turn: { ...partyCreatedFixture.turn, memberId: helpers[0].id },
  }
}

/** 200 de POST …/session/end (grava o save e deixa `idle`). */
export const partyIdleFixture: Party = {
  ...partyCreatedFixture,
  savedAt: '2026-11-14T22:05:00.000Z',
}

/**
 * Party em sessão com o jogador em `zoneId` (cenário de mover, FEAT-07 e
 * FEAT-08): o resto do `player` fica igual; `moveTargets` e os 2 pontos de
 * ação que restam depois de 1 movimento são valores prontos do backend.
 */
function partyMovedTo(zoneId: string, moveTargets: string[]): Party {
  return {
    ...partyInSessionFixture,
    members: [
      {
        ...member,
        player: {
          ...member.player,
          zoneId,
          moveTargets,
          moveRoutes: directRoutes(moveTargets),
          // Fora da cidade: sem `useVault` (FEAT-32), sem mercado (FEAT-16)
          // e sem ferreiro (FEAT-17).
          market: null,
          blacksmith: null,
          availableActions: ['move', 'recover', 'adjustDeck', 'endTurn'],
        },
      },
    ],
    turn: { ...partyInSessionFixture.turn, actionPoints: 2 },
    savedAt: '2026-11-14T21:40:00.000Z',
  }
}

/** 200 de POST …/actions com `move` para `fixture.stone-bend`. */
export const partyMovedToStoneBendFixture = partyMovedTo('fixture.stone-bend', [
  'fixture.gray-harbor',
  'fixture.old-mine',
])

/** 200 de POST …/actions com `move` para `fixture.whispering-grove`. */
export const partyMovedToGroveFixture = partyMovedTo(
  'fixture.whispering-grove',
  ['fixture.gray-harbor'],
)

/**
 * Grupo de exemplo com 0 pontos de ação (CONTRATO §3 FEAT-08): jogador em
 * `fixture.stone-bend`, só `endTurn` disponível. O `id` próprio é a chave do
 * cenário no handler (D-56 item 3).
 */
export const partyNoPointsFixture: Party = {
  ...partyMovedToStoneBendFixture,
  id: 'party-sem-pontos',
  members: [
    {
      ...member,
      player: {
        ...partyMovedToStoneBendFixture.members[0].player,
        availableActions: ['endTurn'],
      },
    },
  ],
  turn: { ...partyInSessionFixture.turn, actionPoints: 0 },
  savedAt: '2026-11-14T21:50:00.000Z',
}

/** 200 de POST …/actions com `endTurn`: rodada 2, pontos cheios. */
export const partyNextRoundFixture: Party = {
  ...partyInSessionFixture,
  turn: { round: 2, memberId: member.id, actionPoints: 3 },
  savedAt: '2026-11-14T21:45:00.000Z',
}

/**
 * Party em sessão depois de uma ação de 1 ponto que não muda a zona
 * (Recuperar, Ajustar deck; CONTRATO §3 FEAT-09): 2 pontos restantes e o
 * `player` com as mudanças prontas do backend.
 */
function partyAfterDeckAction(
  player: Partial<Party['members'][number]['player']>,
  savedAt: string,
): Party {
  return {
    ...partyInSessionFixture,
    members: [{ ...member, player: { ...member.player, ...player } }],
    turn: { ...partyInSessionFixture.turn, actionPoints: 2 },
    savedAt,
  }
}

/** 200 de `recover` `drawToHand` com a mão já cheia: nada comprado, vida e Vigor no máximo. */
export const partyRecoveredDrawFixture = partyAfterDeckAction(
  {},
  '2026-11-14T21:41:00.000Z',
)

/** 200 de `recover` `shuffleHand`: mão vazia, as 7 cartas de volta ao deck. */
export const partyRecoveredShuffleHandFixture = partyAfterDeckAction(
  { hand: [], handCopies: [], attributeDeckCount: 60 },
  '2026-11-14T21:42:00.000Z',
)

/** 200 de `recover` `shuffleDiscard` com o descarte vazio. */
export const partyRecoveredShuffleDiscardFixture = partyAfterDeckAction(
  {},
  '2026-11-14T21:43:00.000Z',
)

/** 200 de `recover` `none` (FEAT-51): só o ponto gasto; mão, deck e descarte iguais. */
export const partyRecoveredNoneFixture = partyAfterDeckAction(
  {},
  '2026-11-14T21:43:30.000Z',
)

/** 200 de `adjustDeck` com a build atual (sem mudança): mesma build, 7 na mão. */
export const partyDeckAdjustedFixture = partyAfterDeckAction(
  {},
  '2026-11-14T21:44:00.000Z',
)

/**
 * Grupo de exemplo com equipamentos no inventário (CONTRATO §3 FEAT-10):
 * `B`, `D`, `H`, `R` e 2 poções; `prepare` disponível. O `id` próprio é a
 * chave do cenário no handler (D-58 item 4).
 */
export const partyGearInSessionFixture: Party = {
  ...partyInSessionFixture,
  id: 'party-com-equipamento',
  members: [
    {
      ...member,
      player: {
        ...member.player,
        inventory: [
          gear(blade),
          gear(shield),
          gear(helm),
          gear(wand),
          { cardId: potion, quantity: 2 },
        ],
        availableActions: [
          'move',
          'recover',
          'prepare',
          'adjustDeck',
          'useVault',
          'visitBlacksmith',
          'visitMarket',
          'endTurn',
        ],
      },
    },
  ],
  savedAt: '2026-11-14T21:55:00.000Z',
}

const gearPlayer = partyGearInSessionFixture.members[0].player

/** 200 de `prepare` `equip` de `B`: arma em uso, `B` fora do inventário, Ataque 9, Precisão 50, pontos intactos. */
export const partyBladeEquippedFixture: Party = {
  ...partyGearInSessionFixture,
  members: [
    {
      ...member,
      player: {
        ...gearPlayer,
        inventory: [
          gear(shield),
          gear(helm),
          gear(wand),
          { cardId: potion, quantity: 2 },
        ],
        equipment: { ...gearPlayer.equipment, weapon: blade },
        equipmentStates: {
          ...gearPlayer.equipmentStates,
          weapon: standardEquipmentState,
        },
        effectiveModifiers: {
          ...gearPlayer.effectiveModifiers,
          attack: 9,
          accuracy: 50,
        },
      },
    },
  ],
  savedAt: '2026-11-14T21:56:00.000Z',
}

/** 200 de `prepare` `unequip` de `weapon`: arma no fim do inventário, Ataque 6. */
export const partyBladeUnequippedFixture: Party = {
  ...partyGearInSessionFixture,
  members: [
    {
      ...member,
      player: {
        ...gearPlayer,
        inventory: [
          gear(shield),
          gear(helm),
          gear(wand),
          { cardId: potion, quantity: 2 },
          gear(blade),
        ],
      },
    },
  ],
  savedAt: '2026-11-14T21:57:00.000Z',
}

/** 200 da doação de `P` × 2 (laboratório): inventário com `P` em 2. */
export const partyGrantedCardFixture: Party = {
  ...partyCreatedFixture,
  members: [
    {
      ...member,
      player: {
        ...member.player,
        inventory: [{ cardId: potion, quantity: 2 }],
      },
    },
  ],
  savedAt: '2026-11-14T21:58:00.000Z',
}

/** 200 da doação de 295 de ouro (laboratório): ouro 300, 5 perdidas. */
export const partyGrantedGoldFixture: Party = {
  ...partyCreatedFixture,
  members: [{ ...member, player: { ...member.player, gold: 300 } }],
  savedAt: '2026-11-14T21:59:00.000Z',
}

const fishingRod = 'fixture.fishing-rod'
const silverFish = 'fixture.silver-fish'

/**
 * 200 da doação de `F` (laboratório, CONTRATO §3 FEAT-32): `scavengeTargets`
 * com `S` e `scavenge` antes de `useVault`, prontos do backend.
 */
export const partyFishingRodGrantedFixture: Party = {
  ...partyCreatedFixture,
  members: [
    {
      ...member,
      player: {
        ...member.player,
        inventory: [{ cardId: fishingRod, quantity: 1 }],
        scavengeTargets: [silverFish],
        availableActions: [
          'move',
          'recover',
          'adjustDeck',
          'scavenge',
          'useVault',
          'visitBlacksmith',
          'visitMarket',
          'endTurn',
        ],
      },
    },
  ],
  savedAt: '2026-11-18T21:00:00.000Z',
}

/**
 * Grupo de exemplo com `F` no inventário, em sessão: o `id` próprio é a chave
 * do cenário no handler (D-59 item 11), para o Vasculhar aparecer no dev.
 */
export const partyFishingRodInSessionFixture: Party = {
  ...partyFishingRodGrantedFixture,
  id: 'party-com-vara',
  status: 'inSession',
}

/** 200 de `scavenge` de `S` com `F` no inventário: `S` achado, 2 pontos. */
export const partyScavengedFixture: Party = {
  ...partyInSessionFixture,
  members: [
    {
      ...member,
      player: {
        ...partyFishingRodGrantedFixture.members[0].player,
        inventory: [
          { cardId: fishingRod, quantity: 1 },
          { cardId: silverFish, quantity: 1 },
        ],
        lastScavenge: {
          cardId: silverFish,
          found: true,
          delivery: 'inventory',
        },
      },
    },
  ],
  turn: { ...partyInSessionFixture.turn, actionPoints: 2 },
  savedAt: '2026-11-18T21:01:00.000Z',
}

/**
 * 200 de `useVault` com `P` ×3 e 100 de ouro: guardar 2 `P`, guardar 60 de
 * ouro e descartar 1 `P` (CONTRATO §3 FEAT-32). Valores prontos do backend.
 */
export const partyVaultUsedFixture: Party = {
  ...partyInSessionFixture,
  members: [
    {
      ...member,
      player: {
        ...member.player,
        gold: 40,
        inventory: [{ cardId: potion, quantity: 1 }],
        vault: {
          slots: [{ cardId: potion, quantity: 1 }],
          decks: [],
          gold: 60,
        },
      },
    },
  ],
  turn: { ...partyInSessionFixture.turn, actionPoints: 2 },
  savedAt: '2026-11-18T21:02:00.000Z',
}

/** FEAT-48: dimensão em andamento de um save da lista. */
export function currentDimensionFixture(
  round: number,
  playTimeSeconds: number,
): NonNullable<PartySummary['currentDimension']> {
  return {
    dimensionCardId: 'fixture.test-dimension',
    name: 'Dimensão de Teste',
    collectionId: 'fixture',
    collectionName: 'Coleção de Teste',
    round,
    playTimeSeconds,
  }
}

/** 200 de GET /parties com o grupo criado. */
export const partiesFixture: PartySummary[] = [
  {
    id: partyId,
    name: 'Os Teimosos',
    status: 'idle',
    characterNames: ['Lia'],
    createdAt: '2026-11-14T21:30:00.000Z',
    savedAt: '2026-11-14T21:30:00.000Z',
    currentDimension: currentDimensionFixture(1, 0),
    completedDimensionCount: 0,
  },
]

/** Últimos dois saves de um servidor com 12 (página 2, `?page=2`). */
export const partiesSecondPageFixture: PartySummary[] = [11, 12].map((n) => ({
  id: `party-apoio-${n}`,
  name: `Grupo de apoio ${n}`,
  status: 'idle',
  characterNames: ['Teo'],
  createdAt: '2026-11-01T12:00:00.000Z',
  savedAt: '2026-11-02T12:00:00.000Z',
  currentDimension: currentDimensionFixture(3, 2700),
  completedDimensionCount: 0,
}))

/** Página de `GET /parties` (CONTRATO §3 FEAT-05, aditivo de saves paginados). */
export function partyPageFixture(
  items: PartySummary[],
  page: number,
  pageSize: PartyPage['pageSize'],
  total: number = items.length,
): PartyPage {
  return { items, total, page, pageSize }
}

/** 400 de `GET /parties` com consulta inválida. */
export const partyQueryInvalidFixture = {
  error: {
    code: 'PARTY_QUERY_INVALID',
    message: 'Filtro de jogos inválido.',
    details: {
      fields: [{ field: 'status', reason: 'invalidValue' }],
    },
  },
} as const

interface PartyInvalidEnvelope {
  error: {
    code: 'PARTY_INVALID'
    message: string
    details: PartyInvalidDetails
  }
}

/** 400 de POST /parties com nome em branco e personagem longo demais. */
export const partyInvalidFieldsFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: {
      fields: [
        { field: 'name', reason: 'blank' },
        { field: 'characterName', reason: 'tooLong' },
      ],
    },
  },
}

/** 400 de POST /parties "Solo" com `minPlayers = 2` no laboratório. */
export const partyBelowMinPlayersFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: { fields: [{ field: 'members', reason: 'belowMinPlayers' }] },
  },
}

/** 400 de POST /parties sem `playerClass`. */
export const partyClassRequiredFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: { fields: [{ field: 'playerClass', reason: 'required' }] },
  },
}

/** 400 de POST /parties com `playerClass: "mage"` (sem classe publicada). */
/** FEAT-34: 400 de POST /parties com avatarId fora da galeria. */
export const partyUnknownAvatarFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: { fields: [{ field: 'avatarId', reason: 'unknownAvatar' }] },
  },
}

/** FEAT-53: `techniqueAttribute` fora dos atributos essenciais da classe. */
export const partyNotEssentialFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: {
      fields: [{ field: 'techniqueAttribute', reason: 'notEssential' }],
    },
  },
}

/** FEAT-34: GET /catalog/avatars (conteúdo de teste e MSW). */
export const avatarsFixture = [
  {
    id: 'test-avatar-a',
    name: 'Avatar A',
    assetId: null,
    imageUrl: avatarA,
    origin: 'gallery' as const,
    ownerId: null,
  },
  {
    id: 'test-avatar-b',
    name: 'Avatar B',
    assetId: null,
    imageUrl: avatarB,
    origin: 'gallery' as const,
    ownerId: null,
  },
]

export const partyUnknownClassFixture: PartyInvalidEnvelope = {
  error: {
    code: 'PARTY_INVALID',
    message: 'Dados do grupo inválidos.',
    details: { fields: [{ field: 'playerClass', reason: 'unknownClass' }] },
  },
}

/**
 * 409 DIMENSION_INVALID. Sem cenário no contrato (a `fixture` é válida); os
 * problemas são exemplos com os textos do `validate-dimension` (FEAT-31),
 * usados só nos testes que trocam o handler.
 */
export const dimensionInvalidFixture: {
  error: {
    code: 'DIMENSION_INVALID'
    message: string
    details: DimensionInvalidDetails
  }
} = {
  error: {
    code: 'DIMENSION_INVALID',
    message:
      'Não foi possível preparar a dimensão. Avise o designer da coleção.',
    details: {
      dimensionCardId: null,
      problems: ['A coleção precisa de pelo menos 1 zona Urbana publicada.'],
    },
  },
}

/** 404 de grupo inexistente ou abandonado. */
export const partyNotFoundFixture = {
  error: { code: 'PARTY_NOT_FOUND', message: 'Grupo não encontrado.' },
} as const

/** 409 de encerrar sessão num grupo sem sessão. */
export const partySessionNotActiveFixture = {
  error: {
    code: 'PARTY_SESSION_NOT_ACTIVE',
    message: 'Não há sessão em andamento neste grupo.',
  },
} as const

/** 409 de ação sem travessia com a zona atual (CONTRATO §3 FEAT-07). */
export const actionNotAllowedFixture = {
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details: { reason: 'notConnected' },
  },
} as const

/** 409 de `move` sem pontos de ação (CONTRATO §3 FEAT-08). */
export const actionNoActionPointsFixture = {
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details: { reason: 'noActionPoints' },
  },
} as const

/** 409 de `adjustDeck` com a build abaixo do mínimo (CONTRATO §3 FEAT-09). */
export const actionBuildBelowMinimumFixture = {
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details: { reason: 'buildBelowMinimum' },
  },
} as const

/** 409 de `adjustDeck` com cópias além da build + pasta de `cardId`. */
export function actionNotOwnedFixture(cardId: string) {
  return {
    error: {
      code: 'ACTION_NOT_ALLOWED',
      message: 'Esta ação não é permitida agora.',
      details: { reason: 'notOwned', cardId },
    },
  } as const
}

/** 409 de `prepare` recusado pela regra (CONTRATO §3 FEAT-10). */
export function actionPrepareNotAllowedFixture(
  reason:
    | 'notInInventory'
    | 'notEquipment'
    | 'peakRequirementNotMet'
    | 'classRestricted'
    | 'shieldBlocked'
    | 'inventoryFull'
    | 'slotEmpty',
) {
  return {
    error: {
      code: 'ACTION_NOT_ALLOWED',
      message: 'Esta ação não é permitida agora.',
      details: { reason },
    },
  } as const
}

/** 400 de `prepare` com `operation` desconhecida (CONTRATO §3 FEAT-10). */
export const actionInvalidUnknownOperationFixture = {
  error: {
    code: 'ACTION_INVALID',
    message: 'Ação inválida.',
    details: { fields: [{ field: 'operation', reason: 'unknownOperation' }] },
  },
} as const

/** 409 de `scavenge` de carta fora de `scavengeTargets` (CONTRATO §3 FEAT-32). */
export const actionNotScavengeableFixture = {
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details: { reason: 'notScavengeable' },
  },
} as const

/** 409 do lote com `take` de 5 `P` na 2ª operação (CONTRATO §3 FEAT-32). */
export const actionNotInVaultFixture = {
  error: {
    code: 'ACTION_NOT_ALLOWED',
    message: 'Esta ação não é permitida agora.',
    details: { reason: 'notInVault', operationIndex: 1 },
  },
} as const

/** 400 de `useVault` com `operations: []` (CONTRATO §3 FEAT-32). */
export const actionInvalidOperationsLengthFixture = {
  error: {
    code: 'ACTION_INVALID',
    message: 'Ação inválida.',
    details: { fields: [{ field: 'operations', reason: 'invalidLength' }] },
  },
} as const

/** 400 da doação de carta que não se doa (CONTRATO §3 FEAT-10). */
export const labGrantNotGrantableFixture = {
  error: {
    code: 'LAB_GRANT_INVALID',
    message: 'Doação inválida.',
    details: { fields: [{ field: 'cardId', reason: 'notGrantable' }] },
  },
} as const

/** 404 da doação para um membro que não é do grupo. */
export const memberNotFoundFixture = {
  error: {
    code: 'MEMBER_NOT_FOUND',
    message: 'Membro não encontrado neste grupo.',
  },
} as const

/** 400 de `recover` com opção desconhecida (CONTRATO §3 FEAT-09). */
export const actionInvalidUnknownOptionFixture = {
  error: {
    code: 'ACTION_INVALID',
    message: 'Ação inválida.',
    details: { fields: [{ field: 'option', reason: 'unknownOption' }] },
  },
} as const

/** 400 de `move` para uma zona que não é do mapa. */
export const actionInvalidZoneNotInMapFixture = {
  error: {
    code: 'ACTION_INVALID',
    message: 'Ação inválida.',
    details: { fields: [{ field: 'zoneId', reason: 'zoneNotInMap' }] },
  },
} as const

/** 400 de ação com `type` desconhecido. */
export const actionInvalidUnknownActionFixture = {
  error: {
    code: 'ACTION_INVALID',
    message: 'Ação inválida.',
    details: { fields: [{ field: 'type', reason: 'unknownAction' }] },
  },
} as const

// FEAT-49: sequências prontas do contrato, sem reproduzir a busca do servidor.
const orderSaves: PartySummary[] = (
  [
    ['Bia, Zeca', 10, 2, 600, 'Ártico', 'Vale'],
    ['Ávila', 2, 10, 90, 'Bosque', 'Abismo'],
    ['bia, Ana', 0, 2, 90, 'Ártico', 'Cume'],
    ['Caio', 2],
    ['Caio', 2],
    ['Davi', 0, 1, 0, 'Bosque', 'Abismo'],
  ] as const
).map(
  (
    [members, completedDimensionCount, round, seconds, collectionName, name],
    i,
  ) => ({
    ...partiesFixture[0]!,
    id: 'S' + (i + 1),
    name: i === 5 ? 'Outro' : 'Ordem ' + (i + 1),
    savedAt: '2026-12-27T10:0' + [1, 2, 3, 4, 4, 5][i] + ':00.000Z',
    status: round ? 'idle' : 'frozen',
    characterNames: members.split(', '),
    completedDimensionCount,
    currentDimension:
      round && seconds !== undefined && collectionName && name
        ? { ...currentDimensionFixture(round, seconds), collectionName, name }
        : null,
  }),
)
const orderPages: Record<string, [string, string]> = {
  dimension: ['31245', '21345'],
  members: ['23145', '45132'],
  round: ['31245', '23145'],
  playTimeSeconds: ['32145', '13245'],
  completedDimensionCount: ['34521', '14523'],
  name: ['12345', '54321'],
  status: ['32145', '45321'],
  savedAt: ['12345', '45321'],
  createdAt: ['45321', '45321'],
}

// Índices em [Os Teimosos, ...completionPartySummaries]. Datas iguais.
const sameDimension = [5, 7, 6, 8, 1, 0, 10]
const nextDimension = [9, 2]
const missing = [3, 4]
const zeroSeconds = [9, 2, 0]
const fortySeconds = [5, 7, 6, 8, 1, 10]
const tied = [5, 9, 7, 6, 8, 1, 3, 4, 2, 0, 10]
const active = [5, 9, 7, 6, 8, 1, 2, 10]
const defaultPages: Record<string, [number[], number[]]> = {
  dimension: [
    [...sameDimension, ...nextDimension, ...missing],
    [...nextDimension, ...sameDimension, ...missing],
  ],
  members: [tied, tied],
  round: [
    [5, 9, 7, 6, 8, 1, 2, 0, 10, ...missing],
    [5, 9, 7, 6, 8, 1, 2, 0, 10, ...missing],
  ],
  playTimeSeconds: [
    [...zeroSeconds, ...fortySeconds, ...missing],
    [...fortySeconds, ...zeroSeconds, ...missing],
  ],
  completedDimensionCount: [
    [...sameDimension, 9, 3, 4, 2],
    [9, 3, 4, 2, ...sameDimension],
  ],
  name: [
    [5, 9, 7, 6, 8, 1, 2, 0, 3, 4, 10],
    [10, 4, 3, 0, 2, 1, 5, 9, 7, 6, 8],
  ],
  status: [
    [...active, 4, 0, 3],
    [3, 4, 0, ...active],
  ],
  createdAt: [tied, tied],
  savedAt: [tied, tied],
}

export function campaignFixture(
  params: URLSearchParams,
  saves: PartySummary[],
) {
  const size = Number(params.get('pageSize') ?? 10)
  const page = Number(params.get('page') ?? 1)
  const sort = params.get('sort') ?? 'savedAt'
  const order =
    params.get('order') ??
    (['savedAt', 'createdAt'].includes(sort) ? 'desc' : 'asc')
  const sequence = orderPages[sort]
  const field = ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50].includes(size)
    ? 'pageSize'
    : !Object.hasOwn(orderPages, sort)
      ? 'sort'
      : null
  if (field)
    return {
      error: {
        ...partyQueryInvalidFixture.error,
        details: { fields: [{ field, reason: 'invalidValue' }] },
      },
    }
  const q = params.get('q')
  if (
    !sequence ||
    !['asc', 'desc'].includes(order) ||
    !Number.isInteger(page) ||
    page < 1 ||
    [...params.keys()].some(
      (key) => !['q', 'sort', 'order', 'pageSize', 'page'].includes(key),
    )
  )
    return partyQueryInvalidFixture
  let items: PartySummary[]
  if (q === 'ordem')
    items = [...sequence[order === 'asc' ? 0 : 1]].map(
      (id) => orderSaves[Number(id) - 1]!,
    )
  else if (q === 'Teimosos') items = partiesFixture
  else if (q === 'zzz') items = []
  else if (q === null)
    items =
      params.has('sort') || params.has('order')
        ? defaultPages[sort]![order === 'asc' ? 0 : 1].map((i) => saves[i]!)
        : saves
  else return partyQueryInvalidFixture
  return partyPageFixture(
    items.slice((page - 1) * size, page * size),
    page,
    size as PartyPage['pageSize'],
    items.length,
  )
}
