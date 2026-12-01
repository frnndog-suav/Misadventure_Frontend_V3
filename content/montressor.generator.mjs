// Uso: node content/montressor.generator.mjs <pasta-de-saída>
// Gera a coleção de teste "Montressor" em dois formatos:
//  - pasta de conteúdo do backend (<out>/content/montressor/*.json), para o validate:content
//  - CollectionExport (<out>/montressor.collection.json), para "Importar coleção" no /lab/editor
import fs from 'node:fs'
import path from 'node:path'

const out = process.argv[2]
const C = 'montressor'
const id = (slug) => `${C}.${slug}`

// ---------- efeitos ----------
const fx = (
  text,
  activation,
  { cost = [], duration = { kind: 'immediate' }, mark = null } = {},
) => ({
  text,
  trigger: null,
  cost,
  activation,
  duration,
  mark,
})
const outcomeFx = (text, activation) => ({
  type: 'effect',
  effect: { text, activation, duration: { kind: 'immediate' }, mark: null },
})
const consume = [{ kind: 'consumeSelf' }]

// ---------- atributos (12) ----------
const ATTR = [
  ['strength', 'Força'],
  ['dexterity', 'Destreza'],
  ['endurance', 'Resistência'],
  ['intelligence', 'Inteligência'],
  ['wisdom', 'Sabedoria'],
  ['charisma', 'Carisma'],
  ['spirit', 'Espírito'],
  ['sanity', 'Sanidade'],
  ['luck', 'Sorte'],
]
const attribute = [
  ...ATTR.map(([a, name]) => ({
    id: id(`${a}-basic`),
    name,
    flavorText: null,
    rarity: 'common',
    attributeKind: 'basic',
    attributes: [a],
    effects: [],
  })),
  {
    id: id('valor-and-guile'),
    name: 'Bravura e Astúcia',
    flavorText: 'Nem todo golpe precisa ser honesto.',
    rarity: 'uncommon',
    attributeKind: 'synergy',
    attributes: ['strength', 'dexterity'],
    effects: [],
  },
  {
    id: id('starlit-insight'),
    name: 'Intuição Estrelada',
    flavorText: 'As constelações de Montressor sussurram respostas.',
    rarity: 'rare',
    attributeKind: 'synergy',
    attributes: ['wisdom', 'spirit'],
    effects: [],
  },
  {
    id: id('iron-will'),
    name: 'Vontade de Ferro',
    flavorText: 'Quem já viu a Cripta não teme mais nada.',
    rarity: 'epic',
    attributeKind: 'enhanced',
    attributes: ['sanity'],
    effects: [
      fx('Ao usar esta carta, recupere 2 de vida.', [
        { kind: 'heal', amount: 2 },
      ]),
    ],
  },
]

// ---------- equipamentos (10) ----------
const eq = (slug, name, rarity, slot, modifiers, extra = {}) => ({
  id: id(slug),
  name,
  flavorText: extra.flavorText ?? null,
  rarity,
  slot,
  tags: extra.tags ?? [],
  modifiers: modifiers.map(([modifier, value]) => ({ modifier, value })),
  peakRequirement: extra.peakRequirement ?? null,
  classRestriction: extra.classRestriction ?? [],
  blocksShield: extra.blocksShield ?? false,
  abilities: [],
  effects: extra.effects ?? [],
  refinement: extra.refinement ?? null,
  enchantment: extra.enchantment ?? null,
  priceMultiplier: extra.priceMultiplier ?? 1,
  scavengeTool: null,
})
const equipment = [
  eq(
    'squire-longsword',
    'Espada Longa do Escudeiro',
    'common',
    'weapon',
    [['attack', 2]],
    {
      tags: ['espada'],
      flavorText: 'Toda lenda começa com uma lâmina modesta.',
      refinement: {
        maxLevel: 5,
        materials: [{ cardId: id('montressor-iron'), quantity: 1 }],
      },
      enchantment: { slots: [{ kind: 'element', minRefinement: 2 }] },
    },
  ),
  eq(
    'dragonbone-greataxe',
    'Machado de Osso de Dragão',
    'epic',
    'weapon',
    [
      ['attack', 5],
      ['piercing', 1],
    ],
    {
      tags: ['machado', 'duas mãos'],
      blocksShield: true,
      peakRequirement: 40,
      flavorText: 'Ainda está quente ao toque.',
    },
  ),
  eq(
    'willow-staff',
    'Cajado de Salgueiro',
    'uncommon',
    'weapon',
    [
      ['attack', 1],
      ['accuracy', 2],
    ],
    {
      tags: ['cajado'],
      classRestriction: ['mage', 'druid', 'sorcerer', 'warlock'],
    },
  ),
  eq(
    'elven-longbow',
    'Arco Longo Élfico',
    'rare',
    'weapon',
    [
      ['attack', 3],
      ['accuracy', 3],
    ],
    {
      tags: ['arco', 'duas mãos'],
      blocksShield: true,
      classRestriction: ['ranger', 'rogue'],
    },
  ),
  eq(
    'tower-shield',
    'Escudo-Torre de Valdren',
    'uncommon',
    'shield',
    [
      ['defense', 3],
      ['celerity', -1],
    ],
    {
      tags: ['escudo'],
    },
  ),
  eq('chainmail', 'Cota de Malha', 'common', 'torso', [['defense', 2]], {
    tags: ['metal'],
  }),
  eq('wanderer-boots', 'Botas do Andarilho', 'common', 'feet', [
    ['celerity', 1],
    ['evasion', 1],
  ]),
  eq('owl-hood', 'Capuz da Coruja', 'uncommon', 'head', [['evasion', 2]], {
    flavorText: 'Enxerga-se melhor no escuro com ele.',
  }),
  eq('mirror-cape', 'Capa Espelhada', 'rare', 'cape', [['reflection', 2]], {
    effects: [
      fx(
        '+10% de Evasão enquanto estiver em uso.',
        [
          {
            kind: 'modifierPercent',
            changes: [{ modifier: 'evasion', percent: 10 }],
          },
        ],
        { duration: { kind: 'whileSourceActive' }, mark: 'buff' },
      ),
    ],
  }),
  eq(
    'kings-signet',
    'Sinete do Rei Caído',
    'legendary',
    'accessory',
    [
      ['attack', 1],
      ['defense', 1],
    ],
    {
      flavorText: 'O último rei de Montressor nunca o tirou do dedo.',
      effects: [
        fx(
          'Gaste 3 de Vigor: ganhe 8 moedas de ouro.',
          [{ kind: 'gainGold', amount: 8 }],
          { cost: [{ kind: 'spendVigor', amount: 3 }] },
        ),
      ],
    },
  ),
]

// ---------- itens (9) ----------
const it = (slug, name, rarity, itemCategory, extra = {}) => ({
  id: id(slug),
  name,
  flavorText: extra.flavorText ?? null,
  rarity,
  itemCategory,
  tags: extra.tags ?? [],
  effects: extra.effects ?? [],
  toolKind: extra.toolKind ?? null,
  scavengeZoneTypes: extra.scavengeZoneTypes ?? [],
  scavengeTool: extra.scavengeTool ?? null,
  ...(extra.stockPrice !== undefined ? { stockPrice: extra.stockPrice } : {}),
})
const item = [
  it('red-potion', 'Poção Rubra', 'common', 'consumable', {
    tags: ['poção'],
    stockPrice: 6,
    effects: [
      fx('Recupera 5 de vida.', [{ kind: 'heal', amount: 5 }], {
        cost: consume,
      }),
    ],
  }),
  it('blue-tonic', 'Tônico Azul', 'common', 'consumable', {
    tags: ['poção'],
    stockPrice: 8,
    effects: [
      fx('Restaura 4 de Vigor.', [{ kind: 'restoreVigor', amount: 4 }], {
        cost: consume,
      }),
    ],
  }),
  it(
    'troll-blood-draught',
    'Gole de Sangue de Troll',
    'uncommon',
    'consumable',
    {
      stockPrice: 14,
      effects: [
        fx(
          '+3 de Defesa durante 2 vezes suas.',
          [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'defense', amount: 3 }],
            },
          ],
          {
            cost: consume,
            duration: { kind: 'forOwnTurns', turns: 2 },
            mark: 'buff',
          },
        ),
      ],
    },
  ),
  it('montressor-iron', 'Ferro de Montressor', 'common', 'material', {
    tags: ['minério'],
    scavengeTool: 'pickaxe',
  }),
  it('moonpetal', 'Pétala Lunar', 'uncommon', 'material', { tags: ['erva'] }),
  it('dwarven-pickaxe', 'Picareta Anã', 'common', 'tool', {
    tags: ['ferramenta'],
    toolKind: 'pickaxe',
    scavengeZoneTypes: ['underground', 'mountainous'],
    stockPrice: 18,
  }),
  it('gilded-die', 'Dado Dourado', 'rare', 'treasure', {
    flavorText: 'Sempre cai do lado que o dono deseja… quase sempre.',
    effects: [
      fx(
        'Pague 4 moedas: some 2 ao resultado do dado até o fim do evento.',
        [{ kind: 'diceResultModifier', amount: 2 }],
        {
          cost: [{ kind: 'payGold', amount: 4 }],
          duration: { kind: 'untilEventEnd' },
          mark: 'buff',
        },
      ),
    ],
  }),
  it('saint-relic', 'Relíquia de Santa Aurélia', 'epic', 'relic', {
    effects: [
      fx('Doe 3 de vida: compre 2 cartas.', [{ kind: 'drawCards', count: 2 }], {
        cost: [{ kind: 'donateLife', amount: 3 }],
      }),
    ],
  }),
]

// ---------- montaria (1) ----------
const mount = [
  {
    id: id('highland-pony'),
    name: 'Pônei das Terras Altas',
    flavorText: 'Teimoso, mas nunca se perde.',
    rarity: 'uncommon',
    mountTypes: ['beast'],
    creature: 'Pônei',
    effects: [
      fx(
        'Pague 2 de ouro: recupere 3 de vida.',
        [{ kind: 'heal', amount: 3 }],
        { cost: [{ kind: 'payGold', amount: 2 }] },
      ),
    ],
    abilities: [],
  },
]

// ---------- eventos aleatórios (5) ----------
const rnd = (slug, title, flavorText, requirements, good, bad) => ({
  id: id(slug),
  title,
  flavorText,
  requirements,
  goodOutcome: good,
  badOutcome: bad,
  noEscape: false,
  escapeThreshold: null,
})
const reqAttr = (rid, text, specific, any = 0) => ({
  id: rid,
  text,
  kind: 'attributes',
  specific,
  any,
})
const randomEvent = [
  rnd(
    'wandering-bard',
    'O Bardo Errante',
    'Uma canção conhecida ecoa na estrada.',
    [reqAttr('sing-along', 'Entregue 2 símbolos de Carisma.', { charisma: 2 })],
    {
      text: 'O bardo, encantado, divide suas moedas.',
      steps: [outcomeFx('Ganhe 6 de ouro.', [{ kind: 'gainGold', amount: 6 }])],
    },
    {
      text: 'Você desafina e o bardo cobra pela lição.',
      steps: [outcomeFx('Perca 3 de ouro.', [{ kind: 'loseGold', amount: 3 }])],
    },
  ),
  rnd(
    'collapsed-bridge',
    'A Ponte Desabada',
    'Tábuas podres pendem sobre o abismo.',
    [
      reqAttr('cross', 'Entregue 1 símbolo de Destreza e 1 de Força.', {
        dexterity: 1,
        strength: 1,
      }),
    ],
    {
      text: 'Você atravessa e encontra um baú do outro lado.',
      steps: [{ type: 'drawRewards', count: 1 }],
    },
    {
      text: 'Uma tábua cede e você cai no riacho.',
      steps: [outcomeFx('Perca 3 de vida.', [{ kind: 'loseLife', amount: 3 }])],
    },
  ),
  rnd(
    'whispering-shrine',
    'O Santuário Sussurrante',
    'Velas acendem sozinhas quando você se aproxima.',
    [
      reqAttr('pray', 'Entregue 1 símbolo de Espírito e 1 de Sabedoria.', {
        spirit: 1,
        wisdom: 1,
      }),
    ],
    {
      text: 'Uma bênção antiga recai sobre você.',
      steps: [outcomeFx('Recupere 4 de vida.', [{ kind: 'heal', amount: 4 }])],
    },
    {
      text: 'Vozes perturbam sua mente.',
      steps: [outcomeFx('Perca 2 de vida.', [{ kind: 'loseLife', amount: 2 }])],
    },
  ),
  rnd(
    'riddle-sphinx',
    'O Enigma da Esfinge de Pedra',
    'Olhos de pedra seguem cada passo.',
    [
      reqAttr('answer', 'Entregue 2 símbolos de Inteligência.', {
        intelligence: 2,
      }),
    ],
    {
      text: 'A esfinge sorri e revela um tesouro.',
      steps: [{ type: 'drawRewards', count: 2 }],
    },
    {
      text: 'A resposta errada custa caro.',
      steps: [outcomeFx('Perca 4 de ouro.', [{ kind: 'loseGold', amount: 4 }])],
    },
  ),
  rnd(
    'lost-merchant',
    'O Mercador Perdido',
    'Uma carroça atolada e um homem desesperado.',
    [reqAttr('help', 'Entregue 2 símbolos quaisquer.', {}, 2)],
    {
      text: 'Agradecido, ele paga pela ajuda.',
      steps: [outcomeFx('Ganhe 5 de ouro.', [{ kind: 'gainGold', amount: 5 }])],
    },
    {
      text: 'O esforço foi em vão e cansativo.',
      steps: [outcomeFx('Perca 1 de vida.', [{ kind: 'loseLife', amount: 1 }])],
    },
  ),
]

// ---------- eventos de combate (3) ----------
const enemy = (
  name,
  enemyTypes,
  creature,
  enemyCategory,
  health,
  m,
  extra = {},
) => ({
  name,
  flavorText: null,
  count: extra.count ?? 1,
  enemyTypes,
  creature,
  enemyCategory,
  element: extra.element ?? null,
  health,
  modifiers: {
    attack: m[0],
    defense: m[1],
    accuracy: m[2],
    evasion: m[3],
    celerity: m[4],
    piercing: 0,
    reflection: 0,
  },
  vigor: null,
  abilities: [],
  behavior: extra.behavior ?? 'aggressive',
})
const combatEvent = [
  {
    id: id('goblin-raiders'),
    title: 'Saqueadores Goblins',
    flavorText: 'Risadas e o tilintar de lâminas tortas.',
    enemies: [
      enemy(
        'Goblin Saqueador',
        ['humanoid'],
        'Goblin',
        'common',
        5,
        [2, 1, 2, 2, 2],
        { count: 2 },
      ),
    ],
    goodOutcome: {
      text: 'Os goblins fogem largando o butim.',
      steps: [{ type: 'drawRewards', count: 1 }],
    },
    badOutcome: {
      text: 'Eles levam parte do seu ouro.',
      steps: [outcomeFx('Perca 4 de ouro.', [{ kind: 'loseGold', amount: 4 }])],
    },
    noEscape: false,
  },
  {
    id: id('crypt-skeletons'),
    title: 'Esqueletos da Cripta',
    flavorText: 'Ossos se erguem do pó.',
    enemies: [
      enemy(
        'Esqueleto Guardião',
        ['undead'],
        'Esqueleto',
        'common',
        7,
        [3, 2, 2, 1, 1],
        { count: 2, behavior: 'defensive' },
      ),
    ],
    goodOutcome: {
      text: 'Entre os ossos, algo brilha.',
      steps: [{ type: 'drawRewards', count: 1 }],
    },
    badOutcome: {
      text: 'O frio da morte penetra seus ossos.',
      steps: [outcomeFx('Perca 3 de vida.', [{ kind: 'loseLife', amount: 3 }])],
    },
    noEscape: false,
  },
  {
    id: id('marsh-troll'),
    title: 'O Troll do Pântano',
    flavorText: 'O chão treme sob passos pesados.',
    enemies: [
      enemy(
        'Troll do Pântano',
        ['beast'],
        'Troll',
        'elite',
        18,
        [5, 3, 2, 1, 1],
        { behavior: 'hunter', element: 'organic' },
      ),
    ],
    goodOutcome: {
      text: 'O troll tomba; seu covil guarda riquezas.',
      steps: [{ type: 'drawRewards', count: 2 }],
    },
    badOutcome: {
      text: 'Você foge ferido pelo lamaçal.',
      steps: [outcomeFx('Perca 5 de vida.', [{ kind: 'loseLife', amount: 5 }])],
    },
    noEscape: false,
  },
]

// ---------- zonas (20) ----------
const LOC = {
  n: 'Planaltos do Norte',
  c: 'Coração de Montressor',
  s: 'Pântanos do Sul',
  l: 'Costa do Leste',
  o: 'Marcas do Oeste',
}
const zone = (
  slug,
  title,
  zoneType,
  location,
  arrows,
  actions = [],
  extra = {},
) => ({
  id: id(slug),
  title,
  zoneType,
  location,
  connectionArrows: arrows,
  arrowLayout: arrows === 2 ? (extra.layout ?? 'straight') : null,
  zoneActions: ['startEvent', ...actions],
  effects: extra.effects ?? [],
  ...(extra.blacksmith ? { blacksmith: extra.blacksmith } : {}),
  ...(extra.market ? { market: extra.market } : {}),
})
const urban = ['useVault', 'saveRespawnPoint']
const zoneEffect = (text, changes, polarity) => ({
  text,
  trigger: null,
  cost: [],
  activation: [{ kind: 'modifierFlat', changes }],
  duration: { kind: 'whileInThisZone' },
  polarity,
})
const zoneCards = [
  zone(
    'crown-city',
    'Cidade da Coroa',
    'urban',
    LOC.c,
    4,
    [...urban, 'visitMarket', 'visitBlacksmith', 'scavenge'],
    {
      market: {
        stock: [
          id('red-potion'),
          id('blue-tonic'),
          id('troll-blood-draught'),
          id('dwarven-pickaxe'),
        ],
        singles: true,
        mounts: [],
      },
      blacksmith: {
        enchantments: [
          {
            id: 'crown-flame',
            name: 'Chama da Coroa',
            kind: 'element',
            element: 'fire',
            bonusPercent: 10,
            materials: [{ cardId: id('moonpetal'), quantity: 1 }],
          },
        ],
      },
    },
  ),
  zone(
    'saltmere-port',
    'Porto de Salmar',
    'urban',
    LOC.l,
    4,
    [...urban, 'visitMarket'],
    {
      market: {
        stock: [id('red-potion'), id('blue-tonic')],
        singles: false,
        mounts: [],
      },
    },
  ),
  zone(
    'ironhold',
    'Forte de Ferro',
    'fortified',
    LOC.n,
    3,
    ['visitBlacksmith'],
    {
      blacksmith: { enchantments: [] },
    },
  ),
  zone(
    'greyfield-farms',
    'Fazendas de Campocinza',
    'rural',
    LOC.o,
    3,
    ['visitMarket'],
    {
      market: { stock: [], singles: false, mounts: [id('highland-pony')] },
    },
  ),
  zone('whispering-woods', 'Bosque dos Sussurros', 'forest', LOC.c, 2, [], {
    layout: 'corner',
  }),
  zone(
    'elderoak-grove',
    'Clareira do Carvalho Ancião',
    'forest',
    LOC.o,
    2,
    [],
    {
      effects: [
        zoneEffect(
          'A calma da clareira: +1 de Evasão nesta zona.',
          [{ modifier: 'evasion', amount: 1 }],
          'positive',
        ),
      ],
    },
  ),
  zone('frostpeak', 'Pico Gélido', 'mountainous', LOC.n, 2, ['scavenge'], {
    layout: 'corner',
    effects: [
      zoneEffect(
        'O frio cortante: -1 de Celeridade nesta zona.',
        [{ modifier: 'celerity', amount: -1 }],
        'negative',
      ),
    ],
  }),
  zone('dwarven-deeps', 'Profundezas Anãs', 'underground', LOC.n, 1, [
    'scavenge',
  ]),
  zone('sunken-crypt', 'Cripta Submersa', 'underground', LOC.s, 1),
  zone('mirewater-bog', 'Lodaçal de Águaturva', 'swamp', LOC.s, 2, [], {
    effects: [
      zoneEffect(
        'A lama prende os pés: -1 de Evasão nesta zona.',
        [{ modifier: 'evasion', amount: -1 }],
        'negative',
      ),
    ],
  }),
  zone('golden-steppe', 'Estepe Dourada', 'grassland', LOC.o, 3),
  zone('ashen-caldera', 'Caldeira de Cinzas', 'volcanic', LOC.n, 1),
  zone('glassmere-lake', 'Lago Vítreo', 'lacustrine', LOC.c, 2, [], {
    layout: 'corner',
  }),
  zone('silver-river', 'Rio de Prata', 'fluvial', LOC.c, 2),
  zone(
    'stormbreak-cliffs',
    'Penhascos Quebra-Tormenta',
    'coastal',
    LOC.l,
    2,
    [],
    { layout: 'corner' },
  ),
  zone('dune-sea', 'Mar de Dunas', 'desert', LOC.s, 1),
  zone('aurelian-abbey', 'Abadia Aureliana', 'religious', LOC.c, 3, [], {
    effects: [
      zoneEffect(
        'Solo sagrado: +1 de Defesa nesta zona.',
        [{ modifier: 'defense', amount: 1 }],
        'positive',
      ),
    ],
  }),
  zone('foundry-ward', 'Distrito das Fundições', 'industrial', LOC.l, 2),
  zone('hollowmere-village', 'Vila de Vale-Oco', 'inhabited', LOC.o, 3),
  zone('watchtower-ruins', 'Ruínas da Torre de Vigia', 'fortified', LOC.s, 1),
]

// ---------- dimensão (1) ----------
const zoneTypes = [...new Set(zoneCards.map((z) => z.zoneType))]
const eventPool = [...randomEvent, ...combatEvent].map((e) => ({
  cardId: e.id,
  copies: 1,
}))
const rewardPool = [
  [id('red-potion'), 3],
  [id('blue-tonic'), 2],
  [id('montressor-iron'), 2],
  [id('moonpetal'), 1],
  [id('gilded-die'), 1],
  [id('squire-longsword'), 1],
  [id('chainmail'), 1],
  [id('wanderer-boots'), 1],
  [id('owl-hood'), 1],
].map(([cardId, copies]) => ({ cardId, copies }))
const dimension = [
  {
    id: id('montressor'),
    name: 'Montressor',
    releaseOrder: 1,
    flavorText:
      'Um reino partido entre coroas caídas, dragões adormecidos e estradas esquecidas.',
    arrivalZoneTitle: 'Cidade da Coroa',
    effects: [],
    eventDecks: zoneTypes.map((zoneType) => ({ zoneType, cards: eventPool })),
    rewardDecks: zoneTypes.map((zoneType) => ({ zoneType, cards: rewardPool })),
  },
]

// ---------- classes (todas) ----------
const CLASSES = [
  ['warrior', 'Guerreiro', ['strength', 'endurance'], [6, 5, 45, 15, 8, 0, 0]],
  ['mage', 'Mago', ['intelligence'], [4, 2, 50, 18, 10, 1, 0]],
  ['rogue', 'Ladino', ['dexterity'], [5, 2, 46, 22, 12, 0, 0]],
  ['cleric', 'Clérigo', ['wisdom', 'spirit'], [4, 4, 46, 16, 9, 0, 1]],
  ['ranger', 'Patrulheiro', ['dexterity', 'wisdom'], [5, 3, 52, 20, 11, 1, 0]],
  ['druid', 'Druida', ['wisdom'], [4, 3, 48, 18, 10, 0, 0]],
  ['monk', 'Monge', ['dexterity', 'spirit'], [5, 3, 48, 24, 13, 0, 0]],
  ['bard', 'Bardo', ['charisma'], [4, 3, 50, 22, 11, 0, 0]],
  [
    'alchemist',
    'Alquimista',
    ['intelligence', 'wisdom'],
    [4, 3, 50, 20, 10, 1, 0],
  ],
  [
    'artificer',
    'Artífice',
    ['intelligence', 'dexterity'],
    [5, 4, 44, 18, 9, 1, 0],
  ],
  ['warlock', 'Bruxo', ['charisma', 'sanity'], [5, 2, 48, 18, 10, 0, 1]],
  ['sorcerer', 'Feiticeiro', ['charisma', 'luck'], [4, 2, 50, 20, 11, 1, 0]],
]
const MODS = [
  'attack',
  'defense',
  'accuracy',
  'evasion',
  'celerity',
  'piercing',
  'reflection',
]
const classes = CLASSES.map(([playerClass, name, essentials, mods]) => {
  // 60 cartas: 16 de cada atributo essencial com 1 essencial (18 se só um),
  // o resto distribuído entre os demais.
  const per = essentials.length === 1 ? 20 : 12
  const others = ATTR.map(([a]) => a).filter((a) => !essentials.includes(a))
  const left = 60 - per * essentials.length
  const base = Math.floor(left / others.length)
  let extra = left - base * others.length
  const deck = [
    ...essentials.map((a) => ({ cardId: id(`${a}-basic`), copies: per })),
    ...others.map((a) => ({
      cardId: id(`${a}-basic`),
      copies: base + (extra-- > 0 ? 1 : 0),
    })),
  ].sort((a, b) => a.cardId.localeCompare(b.cardId))
  return {
    playerClass,
    name,
    essentialAttributes: essentials,
    baseModifiers: Object.fromEntries(MODS.map((m, i) => [m, mods[i]])),
    starterDeck: deck,
  }
})

// ---------- saída ----------
const byType = {
  zone: zoneCards,
  dimension,
  attribute,
  equipment,
  item,
  mount,
  randomEvent,
  combatEvent,
}
const total = Object.values(byType).reduce((n, l) => n + l.length, 0)
const collection = {
  id: C,
  name: 'Montressor',
  description:
    'Coleção de teste: fantasia clássica no reino de Montressor (60 cartas, todas as classes).',
}

const dir = path.join(out, 'content', C)
fs.rmSync(path.join(out, 'content'), { recursive: true, force: true })
fs.mkdirSync(dir, { recursive: true })
const w = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n')
w(path.join(dir, 'collection.json'), {
  name: collection.name,
  description: collection.description,
})
for (const [t, list] of Object.entries(byType))
  w(path.join(dir, `${t}.json`), list)
w(path.join(dir, 'class.json'), classes)

w(path.join(out, 'montressor.collection.json'), {
  formatVersion: 1,
  collection,
  cards: Object.entries(byType).flatMap(([type, list]) =>
    list.map((card) => ({
      status: 'published',
      card: { type, ...card, collectionId: C },
    })),
  ),
  classes: classes.map((c) => ({
    status: 'published',
    classDefinition: { ...c, collectionId: C },
  })),
})

// composição (README 3.5), conferida aqui porque o validate:content não roda o validate-dimension
const arrows = zoneCards.reduce((n, z) => n + z.connectionArrows, 0)
console.log(
  `cartas: ${total}; zonas: ${zoneCards.length}; setas: ${arrows} (mínimo ${2 * (zoneCards.length - 1)}); classes: ${classes.length}`,
)
for (const c of classes) {
  const n = c.starterDeck.reduce((s, e) => s + e.copies, 0)
  if (n !== 60) console.log('deck != 60', c.playerClass, n)
}
