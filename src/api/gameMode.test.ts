import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { handlers } from '../mocks/handlers'
import { completionPartySummaries } from '../mocks/dimensionCompletionFixtures'
import { partiesFixture, partyInSessionFixture } from '../mocks/partyFixtures'
import { getCatalogDimensions } from './catalog'
import { getJson } from './http'
import {
  acknowledgeDimensionCompletion,
  dimensionCompletionResultSchema,
  partyPageSchema,
  partySummarySchema,
  sendPlayTime,
} from './parties'

const server = setupServer(...handlers)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  vi.restoreAllMocks()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

const completion = {
  completedDimensionCardId: 'fixture.test-dimension',
  completedDimensionName: 'Dimensão de Teste',
  completedByMemberId: 'member-lia',
  finalBossDefeated: false,
  members: [],
  next: { type: 'frozen' },
  completedAt: '2026-11-14T21:30:00.000Z',
}

describe('FEAT-48: cliente e fixtures', () => {
  it('REQ-315: lê as dimensões lançadas na ordem recebida', async () => {
    const dimensions = await getCatalogDimensions()
    expect(dimensions).toMatchObject([
      {
        dimensionCardId: 'fixture.test-dimension',
        name: 'Dimensão de Teste',
        collectionId: 'fixture',
        collectionName: 'Coleção de Teste',
        releaseOrder: 1,
      },
      {
        dimensionCardId: 'fixture-next.next-dimension',
        name: 'Segunda Dimensão',
        releaseOrder: 2,
      },
    ])
  })

  it('REQ-315: recusa uma dimensão sem o nome da coleção', async () => {
    server.use(
      http.get('*/catalog/dimensions', () =>
        HttpResponse.json([
          {
            dimensionCardId: 'fixture.test-dimension',
            name: 'Dimensão de Teste',
            collectionId: 'fixture',
            releaseOrder: 1,
            imageUrl: null,
            thumbnailUrl: null,
          },
        ]),
      ),
    )
    await expect(getCatalogDimensions()).rejects.toThrow()
  })

  it('REQ-317: todo save da lista traz a dimensão atual e as concluídas', async () => {
    const page = partyPageSchema.parse(await getJson('/parties'))
    expect(page.items).toHaveLength(
      partiesFixture.length + completionPartySummaries.length,
    )
    const byId = new Map(page.items.map((item) => [item.id, item]))
    const created = byId.get('party-os-teimosos')
    expect(created?.completedDimensionCount).toBe(0)
    expect(created?.currentDimension).toEqual({
      dimensionCardId: 'fixture.test-dimension',
      name: 'Dimensão de Teste',
      collectionId: 'fixture',
      collectionName: 'Coleção de Teste',
      round: 1,
      playTimeSeconds: 0,
    })
    expect(byId.get('party-chefe-final')).toMatchObject({
      completedDimensionCount: 0,
      currentDimension: { dimensionCardId: 'fixture.boss-dimension' },
    })
    expect(byId.get('party-dimensao-concluida')).toMatchObject({
      completedDimensionCount: 1,
      currentDimension: { name: 'Segunda Dimensão', playTimeSeconds: 0 },
    })
    expect(byId.get('party-congelado')).toMatchObject({
      completedDimensionCount: 1,
      currentDimension: null,
    })
  })

  it.each(['currentDimension', 'completedDimensionCount'])(
    'REQ-317: recusa um save sem %s',
    (field) => {
      const summary: Record<string, unknown> = { ...partiesFixture[0] }
      delete summary[field]
      expect(partySummarySchema.safeParse(summary).success).toBe(false)
    },
  )

  it.each(['active', 'paused'] as const)(
    'REQ-318: envia o aviso %s com keepalive e aceita o 204',
    async (state) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
      await expect(
        sendPlayTime(partyInSessionFixture.id, state),
      ).resolves.toBeUndefined()
      const [url, init] = fetchSpy.mock.calls[0]
      expect(url).toBe(
        `http://localhost:3000/parties/${partyInSessionFixture.id}/play-time`,
      )
      expect(init).toMatchObject({
        method: 'POST',
        keepalive: true,
        body: JSON.stringify({ state }),
      })
    },
  )

  it.each([
    ['party-inexistente', 'PARTY_NOT_FOUND', 404],
    ['party-congelado', 'PARTY_SESSION_NOT_ACTIVE', 409],
  ])('REQ-318: o aviso em %s falha com %s', async (partyId, code, status) => {
    await expect(sendPlayTime(partyId, 'active')).rejects.toMatchObject({
      code,
      status,
    })
  })

  it('REQ-319: lê o tempo no resumo da conclusão', () => {
    expect(
      dimensionCompletionResultSchema.parse({
        ...completion,
        playTimeSeconds: 40,
      }).playTimeSeconds,
    ).toBe(40)
  })

  it('REQ-319: resumo sem o campo (backend ainda sem a FEAT-48) vale como null', () => {
    expect(
      dimensionCompletionResultSchema.parse(completion).playTimeSeconds,
    ).toBeNull()
  })

  it('REQ-319: avisa que o resumo foi visto e aceita o 204', async () => {
    await expect(
      acknowledgeDimensionCompletion('party-dimensao-concluida'),
    ).resolves.toBeUndefined()
  })

  it('REQ-319: resumo visto de um grupo inexistente → PARTY_NOT_FOUND', async () => {
    await expect(
      acknowledgeDimensionCompletion('party-inexistente'),
    ).rejects.toMatchObject({ code: 'PARTY_NOT_FOUND', status: 404 })
  })
})
