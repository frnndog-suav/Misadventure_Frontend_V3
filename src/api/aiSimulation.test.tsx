import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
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
  AiSimulationInvalidError,
  aiSimulationReportSchema,
  useRunAiSimulation,
} from './aiSimulation'
import type { AiSimulationRequest } from './aiSimulation'
import { ApiError } from './http'
import {
  LabConfigInvalidError,
  labConfigSchema,
  useLabConfig,
  useUpdateLabConfig,
} from './labConfig'
import {
  aiSimulationInvalidFixture,
  aiSimulationNoCompletionReportFixture,
  aiSimulationReportFixture,
  aiSimulationRequiredFixture,
} from '../mocks/aiSimulationFixtures'
import { labConfigDefaultsFixture } from '../mocks/fixtures'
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

const validRequest: AiSimulationRequest = {
  dimensionCardId: 'fixture.test-dimension',
  aiCount: 2,
  runs: 3,
  seed: 42,
}

async function run(body: unknown) {
  const { result } = renderHook(() => useRunAiSimulation(), { wrapper })
  await act(async () => {
    result.current.mutate(body as AiSimulationRequest)
  })
  await waitFor(() => expect(result.current.isIdle).toBe(false))
  await waitFor(() => expect(result.current.isPending).toBe(false))
  return result
}

describe('REQ-125: chaves da simulação em LabConfig (CONTRATO FEAT-24)', () => {
  it('REQ-125: GET /lab/config traz padrões e faixas das quatro chaves', async () => {
    const { result } = renderHook(() => useLabConfig(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const config = result.current.data
    for (const source of [config?.values, config?.defaults]) {
      expect(source).toMatchObject({
        aiSimulationMaxRuns: 20,
        aiSimulationMaxRounds: 200,
        aiTargetMaxKnockoutsPer100Rounds: 10,
        aiTargetMaxRoundsToComplete: 60,
      })
    }
    expect(config?.limits).toMatchObject({
      aiSimulationMaxRuns: { min: 1, max: 100 },
      aiSimulationMaxRounds: { min: 1, max: 1000 },
      aiTargetMaxKnockoutsPer100Rounds: { min: 0, max: 100 },
      aiTargetMaxRoundsToComplete: { min: 1, max: 1000 },
    })
  })

  it('REQ-125: rejeita valor não inteiro numa chave nova', () => {
    expect(
      labConfigSchema.safeParse({
        ...labConfigDefaultsFixture,
        values: {
          ...labConfigDefaultsFixture.values,
          aiSimulationMaxRuns: 2.5,
        },
      }).success,
    ).toBe(false)
  })

  it('REQ-125: PATCH com aiSimulationMaxRuns 0 → LAB_CONFIG_INVALID outOfRange', async () => {
    const { result } = renderHook(() => useUpdateLabConfig(), { wrapper })
    await act(async () => {
      result.current.mutate({ aiSimulationMaxRuns: 0 })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    const error = result.current.error
    expect(error).toBeInstanceOf(LabConfigInvalidError)
    expect((error as LabConfigInvalidError).fields).toEqual([
      { field: 'aiSimulationMaxRuns', reason: 'outOfRange' },
    ])
  })
})

describe('REQ-126/REQ-127: useRunAiSimulation (POST /lab/ai-simulations)', () => {
  it('REQ-127: as fixtures de relatório passam no schema', () => {
    expect(
      aiSimulationReportSchema.safeParse(aiSimulationReportFixture).success,
    ).toBe(true)
    expect(
      aiSimulationReportSchema.safeParse(aiSimulationNoCompletionReportFixture)
        .success,
    ).toBe(true)
  })

  it('REQ-126: envia o pedido como digitado', async () => {
    let received: unknown
    server.use(
      http.post('*/lab/ai-simulations', async ({ request }) => {
        received = await request.json()
        return HttpResponse.json(aiSimulationReportFixture)
      }),
    )
    await run(validRequest)
    expect(received).toEqual(validRequest)
  })

  it('REQ-127: entrega o relatório validado, como veio', async () => {
    const result = await run(validRequest)
    expect(result.current.data).toEqual(aiSimulationReportFixture)
    expect(result.current.data?.runs.map((r) => r.seed)).toEqual([42, 43, 44])
  })

  it('REQ-127: relatório sem conclusão mantém os null', async () => {
    const result = await run({ ...validRequest, seed: 1 })
    expect(result.current.data).toEqual(aiSimulationNoCompletionReportFixture)
    expect(result.current.data?.summary.meanRoundsToComplete).toBeNull()
    expect(result.current.data?.targets.roundsToComplete).toEqual({
      target: 60,
      value: null,
      met: false,
    })
  })

  it('REQ-126: AI_SIMULATION_INVALID vira AiSimulationInvalidError com fields', async () => {
    const result = await run({
      dimensionCardId: 'fixture.test-dimension',
      aiCount: 0,
      runs: 21,
      seed: 1.5,
      foo: 1,
    })
    const error = result.current.error
    expect(error).toBeInstanceOf(AiSimulationInvalidError)
    expect(error?.message).toBe('Simulação do laboratório inválida.')
    expect((error as AiSimulationInvalidError).fields).toEqual(
      aiSimulationInvalidFixture.error.details.fields,
    )
  })

  it('REQ-126: corpo vazio → required na ordem do contrato', async () => {
    const result = await run({})
    expect((result.current.error as AiSimulationInvalidError).fields).toEqual(
      aiSimulationRequiredFixture.error.details.fields,
    )
  })

  it('REQ-126: CARD_NOT_FOUND chega como ApiError com a message', async () => {
    const result = await run({
      ...validRequest,
      dimensionCardId: 'fixture.nope',
    })
    const error = result.current.error
    expect(error).toBeInstanceOf(ApiError)
    expect(error).not.toBeInstanceOf(AiSimulationInvalidError)
    expect((error as ApiError).code).toBe('CARD_NOT_FOUND')
    expect(error?.message).toBe('Carta não encontrada.')
  })

  it('REQ-126: AI_SIMULATION_INVALID com details fora do contrato não vira ApiError', async () => {
    server.use(
      http.post('*/lab/ai-simulations', () =>
        HttpResponse.json(
          {
            error: {
              code: 'AI_SIMULATION_INVALID',
              message: 'x',
              details: { fields: [{ field: 'a', reason: 'nope' }] },
            },
          },
          { status: 400 },
        ),
      ),
    )
    const result = await run(validRequest)
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })

  it('REQ-127: relatório fora do contrato vira erro que não é ApiError', async () => {
    server.use(
      http.post('*/lab/ai-simulations', () =>
        HttpResponse.json({ ...aiSimulationReportFixture, maxRounds: 'x' }),
      ),
    )
    const result = await run(validRequest)
    expect(result.current.isError).toBe(true)
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })

  it('REQ-126: falha de rede vira erro que não é ApiError', async () => {
    server.use(http.post('*/lab/ai-simulations', () => HttpResponse.error()))
    const result = await run(validRequest)
    expect(result.current.error).not.toBeInstanceOf(ApiError)
  })
})
