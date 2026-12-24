import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  cardSchema,
  useCards,
  useCatalogCard,
  useCollections,
  type CardType,
} from './catalog'
import { combatStateSchema, combatUpdateSchema } from './combat'
import { combatScenario } from '../mocks/combatFixtures'
import { ApiError } from './http'
import {
  catalogQueryInvalidFixture,
  collectionsFixture,
  fixtureCardsByTypeFixture,
  fixtureCardsFixture,
  bladeOfDuskFixture,
  howlingWolvesFixture,
  oldMineFixture,
  strengthBasicFixture,
  whisperingGroveFixture,
  woundedTravelerFixture,
  testDimensionFixture,
} from '../mocks/catalogFixtures'
import { partyEncounterFixture } from '../mocks/randomEventFixtures'
import { handlers } from '../mocks/handlers'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

it('REQ-120: preserves forbidTrade in a zone card returned by the catalog', async () => {
  const effects = [
    {
      text: 'Negociação proibida nesta zona.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'forbidTrade' }],
      duration: { kind: 'whileInThisZone' },
      polarity: 'negative',
    },
  ]
  server.use(
    http.get('http://localhost:3000/catalog/cards/fixture.old-mine', () =>
      HttpResponse.json({ ...oldMineFixture, effects }),
    ),
  )

  const { result } = renderHook(() => useCatalogCard('fixture.old-mine'), {
    wrapper,
  })
  await waitFor(() => expect(result.current.data).toMatchObject({ effects }))
})

it('REQ-60: GET retains an executable combat card alongside legacy content', async () => {
  const { result } = renderHook(
    () => ({
      legacy: useCatalogCard('fixture.howling-wolves'),
      executable: useCatalogCard('fixture.executable-wolves'),
    }),
    { wrapper },
  )
  await waitFor(() => expect(result.current.executable.isSuccess).toBe(true))
  expect(result.current.legacy.data).toEqual(howlingWolvesFixture)
  expect(result.current.executable.data).toMatchObject({
    escapeThreshold: 0,
    goodOutcome: { steps: [] },
    enemies: [{ abilities: [{ id: 'bite', form: 'targeted', cooldown: 1 }] }],
  })
})

describe('REQ-08: schema de Card (CONTRATO §3 FEAT-04)', () => {
  it('REQ-97: defaults legacy lists and preserves configured IDs in author order', () => {
    const legacy = Object.fromEntries(
      Object.entries(testDimensionFixture).filter(
        ([key]) =>
          key !== 'extendedCollectionIds' && key !== 'reprintCollectionIds',
      ),
    )
    expect(cardSchema.parse(legacy)).toMatchObject({
      extendedCollectionIds: [],
      reprintCollectionIds: [],
    })
    expect(
      cardSchema.parse({
        ...legacy,
        extendedCollectionIds: ['second', 'first'],
        reprintCollectionIds: ['older'],
      }),
    ).toMatchObject({
      extendedCollectionIds: ['second', 'first'],
      reprintCollectionIds: ['older'],
    })
  })

  it('REQ-08: aceita as 6 cartas da coleção fixture', () => {
    for (const card of fixtureCardsFixture) {
      expect(cardSchema.safeParse(card).success).toBe(true)
    }
  })

  it('REQ-08: rejeita type desconhecido', () => {
    expect(
      cardSchema.safeParse({ ...strengthBasicFixture, type: 'monster' })
        .success,
    ).toBe(false)
  })

  it('REQ-08: rejeita campo obrigatório ausente', () => {
    const card: Record<string, unknown> = { ...strengthBasicFixture }
    delete card.rarity
    expect(cardSchema.safeParse(card).success).toBe(false)
  })

  it('REQ-08: rejeita identificador fora do glossário (§2.7)', () => {
    expect(
      cardSchema.safeParse({ ...whisperingGroveFixture, zoneType: 'ocean' })
        .success,
    ).toBe(false)
  })

  it('REQ-312: um bloco é um inimigo, sem count (o de resposta antiga é descartado)', () => {
    const [wolf] =
      howlingWolvesFixture.type === 'combatEvent'
        ? howlingWolvesFixture.enemies
        : []
    const old = cardSchema.parse({
      ...howlingWolvesFixture,
      enemies: [{ ...wolf, count: 2 }],
    })
    expect(old).not.toHaveProperty('enemies.0.count')
    // Cenário 1 do aditivo: dois blocos iguais.
    const fixture = cardSchema.parse(howlingWolvesFixture)
    if (fixture.type !== 'combatEvent') throw new Error('fixture')
    expect(fixture.enemies).toHaveLength(2)
    expect(fixture.enemies[1]).toEqual(fixture.enemies[0])
    expect(
      cardSchema.safeParse({ ...howlingWolvesFixture, enemies: [] }).success,
    ).toBe(false)
  })

  it('REQ-08: rejeita faixas fora do contrato (preço, refino, listas mínimas, vida, modificador)', () => {
    const wolf =
      howlingWolvesFixture.type === 'combatEvent'
        ? howlingWolvesFixture.enemies[0]
        : undefined
    const invalid: unknown[] = [
      { ...bladeOfDuskFixture, priceMultiplier: 2 },
      {
        ...bladeOfDuskFixture,
        refinement: { maxLevel: 11, materials: { text: 'x' } },
      },
      { ...woundedTravelerFixture, requirements: [] },
      { ...strengthBasicFixture, attributes: [] },
      { ...howlingWolvesFixture, enemies: [{ ...wolf, health: 0 }] },
      {
        ...howlingWolvesFixture,
        enemies: [{ ...wolf, modifiers: { ...wolf?.modifiers, attack: -1 } }],
      },
    ]
    for (const card of invalid) {
      expect(cardSchema.safeParse(card).success).toBe(false)
    }
  })

  it('REQ-08: rejeita connectionArrows fora de 1 a 4', () => {
    expect(
      cardSchema.safeParse({ ...whisperingGroveFixture, connectionArrows: 5 })
        .success,
    ).toBe(false)
  })

  it('REQ-193: arrowSides é obrigatório e só aceita lados conhecidos', () => {
    const zone: Record<string, unknown> = { ...whisperingGroveFixture }
    delete zone.arrowSides
    expect(cardSchema.safeParse(zone).success).toBe(false)
    expect(
      cardSchema.safeParse({ ...whisperingGroveFixture, arrowSides: ['up'] })
        .success,
    ).toBe(false)
    expect(
      cardSchema.safeParse({
        ...whisperingGroveFixture,
        arrowSides: ['north', 'south'],
      }).success,
    ).toBe(true)
  })
})

describe('REQ-08: useCollections (GET /catalog/collections)', () => {
  it('REQ-08: entrega CollectionSummary[] validado', async () => {
    const { result } = renderHook(() => useCollections(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(collectionsFixture)
  })

  it('REQ-08: cardCounts sem um tipo é resposta fora do contrato', async () => {
    server.use(
      http.get('*/catalog/collections', () =>
        HttpResponse.json([
          { id: 'fixture', name: 'Coleção de Teste', cardCounts: { zone: 1 } },
        ]),
      ),
    )
    const { result } = renderHook(() => useCollections(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })

  it('REQ-08: falha de rede vira erro que não é ApiError', async () => {
    server.use(http.get('*/catalog/collections', () => HttpResponse.error()))
    const { result } = renderHook(() => useCollections(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })
})

describe('REQ-08: useCards (GET /catalog/collections/:collectionId/cards)', () => {
  it('REQ-08: sem type, pede sem query e entrega as 32 cartas na ordem recebida', async () => {
    let search = 'x'
    server.use(
      http.get('*/catalog/collections/:collectionId/cards', ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json(fixtureCardsFixture)
      }),
    )
    const { result } = renderHook(() => useCards('fixture'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(search).toBe('')
    expect(result.current.data?.map((card) => card.id)).toEqual([
      'fixture.arcane-wand',
      'fixture.arrows',
      'fixture.blade-of-dusk',
      'fixture.booster',
      'fixture.dexterity-basic',
      'fixture.ember-shard',
      'fixture.endurance-basic',
      'fixture.event-cart-test',
      'fixture.fishing-rod',
      'fixture.focus-amulet',
      'fixture.gray-harbor',
      'fixture.guardian-armor',
      'fixture.healing-potion',
      'fixture.howling-wolves',
      'fixture.iron-helm',
      'fixture.iron-ore',
      'fixture.lucky-coin',
      'fixture.oak-shield',
      'fixture.old-mine',
      'fixture.pickaxe',
      'fixture.plow-horse',
      'fixture.shard',
      'fixture.short-sword',
      'fixture.silver-fish',
      'fixture.stone-bend',
      'fixture.strength-basic',
      'fixture.strength-tonic',
      'fixture.sword-blueprint',
      'fixture.test-dimension',
      'fixture.war-pony',
      'fixture.whispering-grove',
      'fixture.wounded-traveler',
    ])
  })

  it('REQ-08: com type=attribute, pede ?type=attribute e entrega a carta do cenário', async () => {
    let search = ''
    server.use(
      http.get('*/catalog/collections/:collectionId/cards', ({ request }) => {
        search = new URL(request.url).search
        return HttpResponse.json([strengthBasicFixture])
      }),
    )
    const { result } = renderHook(() => useCards('fixture', 'attribute'), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(search).toBe('?type=attribute')
    expect(result.current.data).toEqual([strengthBasicFixture])
  })

  it('REQ-08: o handler padrão responde as 6 cartas sem type', async () => {
    const { result } = renderHook(() => useCards('fixture'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(fixtureCardsFixture)
  })

  it('REQ-08: o handler padrão responde a lista pronta de cada tipo', async () => {
    const types = Object.keys(fixtureCardsByTypeFixture) as CardType[]
    for (const type of types) {
      const { result } = renderHook(() => useCards('fixture', type), {
        wrapper,
      })
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(result.current.data).toEqual(fixtureCardsByTypeFixture[type])
    }
  })

  it('REQ-08: 404 COLLECTION_NOT_FOUND vira ApiError com a message', async () => {
    const { result } = renderHook(() => useCards('nope'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiError)
    expect((result.current.error as ApiError).code).toBe('COLLECTION_NOT_FOUND')
    expect(result.current.error?.message).toBe('Coleção não encontrada.')
  })

  it('REQ-08: 400 CATALOG_QUERY_INVALID vira ApiError com a message', async () => {
    server.use(
      http.get('*/catalog/collections/:collectionId/cards', () =>
        HttpResponse.json(catalogQueryInvalidFixture, { status: 400 }),
      ),
    )
    const { result } = renderHook(() => useCards('fixture', 'attribute'), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as ApiError).code).toBe(
      'CATALOG_QUERY_INVALID',
    )
    expect(result.current.error?.message).toBe('Filtro do catálogo inválido.')
  })

  it('REQ-08: carta com type desconhecido na lista é resposta fora do contrato', async () => {
    server.use(
      http.get('*/catalog/collections/:collectionId/cards', () =>
        HttpResponse.json([{ ...strengthBasicFixture, type: 'monster' }]),
      ),
    )
    const { result } = renderHook(() => useCards('fixture'), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })

  it('REQ-08: o handler padrão responde 400 do contrato para type desconhecido', async () => {
    const response = await fetch(
      'http://localhost:3000/catalog/collections/fixture/cards?type=monster',
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual(catalogQueryInvalidFixture)
  })
})
it('REQ-56: preserves legacy text, executable rules and mixed decks by zone', () => {
  expect(cardSchema.parse(woundedTravelerFixture)).toEqual(
    woundedTravelerFixture,
  )
  const executable = partyEncounterFixture.randomEventEncounter!.card!
  expect(cardSchema.parse(executable)).toEqual(executable)
  const eventDecks = [
    {
      zoneType: 'urban',
      cards: [
        { cardId: howlingWolvesFixture.id, copies: 1 },
        { cardId: executable.id, copies: 2 },
      ],
    },
  ]
  expect(
    cardSchema.parse({ ...testDimensionFixture, eventDecks }),
  ).toMatchObject({ eventDecks })
})

describe('REQ-312: combate sem copyIndex', () => {
  const combatFixture = combatScenario('party-combat-active')!.party.combat!

  it('estado e participantes: aceita a resposta nova e descarta copyIndex de resposta antiga', () => {
    const [enemy] = combatFixture.enemies
    const old = { ...enemy, id: 'wolf-2', blockIndex: 1, copyIndex: 1 }
    const state = combatStateSchema.parse({
      ...combatFixture,
      enemies: [enemy, old],
    })
    expect(state.enemies.map((e) => e.blockIndex)).toEqual([0, 1])
    expect(state.enemies[1]).not.toHaveProperty('copyIndex')

    const participant = {
      type: 'enemy',
      id: 'wolf-1',
      name: 'Lobo Cinzento',
      blockIndex: 0,
    }
    const update = combatUpdateSchema.parse({
      type: 'combatStarted',
      combatId: combatFixture.id,
      cardId: 'fixture.howling-wolves',
      cardTitle: 'Lobos Uivantes',
      participants: [
        participant,
        { ...participant, id: 'wolf-2', copyIndex: 1 },
      ],
    })
    expect(update).not.toHaveProperty('participants.1.copyIndex')
  })
})
