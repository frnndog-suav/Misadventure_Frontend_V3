import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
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
import { internalErrorFixture } from '../mocks/fixtures'
import { handlers } from '../mocks/handlers'
import { AiSimulationSection } from './AiSimulationSection'

const server = setupServer(...handlers)
const url = '*/lab/ai-simulations'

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

function renderSection(): void {
  render(
    <QueryClientProvider client={queryClient}>
      <AiSimulationSection />
    </QueryClientProvider>,
  )
}

async function fill(
  values: { aiCount?: string; runs?: string; seed?: string } = {},
): Promise<void> {
  const dimension = screen.getByRole('combobox', { name: 'Dimensão' })
  await screen.findByRole('option', { name: 'Dimensão de Teste' })
  fireEvent.change(dimension, { target: { value: 'fixture.test-dimension' } })
  const set = (name: string, value: string) =>
    fireEvent.change(screen.getByRole('spinbutton', { name }), {
      target: { value },
    })
  set('Ajudantes de IA', values.aiCount ?? '2')
  set('Execuções', values.runs ?? '3')
  set('Semente', values.seed ?? '42')
}

const simulate = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Simular' }))

describe('AiSimulationSection', () => {
  it('REQ-126: mostra os campos, as faixas como dica e o botão', async () => {
    renderSection()
    expect(
      await screen.findByRole('option', { name: 'Dimensão de Teste' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('De 1 a 6.')).toBeInTheDocument()
    expect(screen.getByText('De 1 a 20.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Simular' })).toBeDisabled()
  })

  it('REQ-126: envia os quatro campos, desabilita e mostra "Simulando…"', async () => {
    let body: unknown
    server.use(
      http.post(url, async ({ request }) => {
        body = await request.json()
        await delay(50)
        return HttpResponse.json(
          (await import('../mocks/aiSimulationFixtures'))
            .aiSimulationReportFixture,
        )
      }),
    )
    renderSection()
    await fill({ runs: '50' })
    simulate()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Simulando…'),
    )
    expect(screen.getByRole('button', { name: 'Simular' })).toBeDisabled()
    await screen.findByRole('table')
    expect(body).toEqual({
      dimensionCardId: 'fixture.test-dimension',
      aiCount: 2,
      runs: 50,
      seed: 42,
    })
  })

  it('REQ-127: mostra pedido, resumo, metas e execuções', async () => {
    renderSection()
    await fill()
    simulate()
    const table = await screen.findByRole('table')
    expect(screen.getByText('Limite de rodadas: 200')).toBeInTheDocument()
    expect(screen.getByText('Taxa de conclusão: 67%')).toBeInTheDocument()
    expect(
      screen.getByText('Rodadas até concluir (média): 51,5'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Nocautes por 100 rodadas: 6,44'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Meta de nocautes por 100 rodadas: até 10 · medido 6,44 · Atingida',
      ),
    ).toBeInTheDocument()
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(4)
    expect(rows[1]).toHaveTextContent('42Sim4833,13')
    expect(rows[3]).toHaveTextContent('44Não200307,5')
  })

  it('REQ-127: null mostra "Nenhuma execução concluída" e "Não atingida"', async () => {
    renderSection()
    await fill({ seed: '1' })
    simulate()
    await screen.findByRole('table')
    expect(
      screen.getByText(
        'Rodadas até concluir (média): Nenhuma execução concluída',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Meta de rodadas até concluir: até 60 · medido Nenhuma execução concluída · Não atingida',
      ),
    ).toBeInTheDocument()
  })

  it('REQ-126: AI_SIMULATION_INVALID mostra a message e o motivo por campo, sem apagar o relatório', async () => {
    renderSection()
    await fill()
    simulate()
    await screen.findByRole('table')
    await fill({ aiCount: '0', runs: '21', seed: '1.5' })
    simulate()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Simulação do laboratório inválida.',
      ),
    )
    expect(screen.getByText('Use um valor entre 1 e 6.')).toBeInTheDocument()
    expect(screen.getByText('Use um valor entre 1 e 20.')).toBeInTheDocument()
    expect(screen.getByText('Use um número inteiro.')).toBeInTheDocument()
    expect(screen.getByText('Campo desconhecido: foo.')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('REQ-126: CARD_NOT_FOUND mostra a message; erro sem formato usa o texto do REQ-01', async () => {
    renderSection()
    await fill()
    fireEvent.change(screen.getByRole('combobox', { name: 'Dimensão' }), {
      target: { value: '' },
    })
    server.use(
      http.post(url, () =>
        HttpResponse.json(
          {
            error: { code: 'CARD_NOT_FOUND', message: 'Carta não encontrada.' },
          },
          { status: 404 },
        ),
      ),
    )
    fireEvent.change(screen.getByRole('combobox', { name: 'Dimensão' }), {
      target: { value: 'fixture.test-dimension' },
    })
    simulate()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Carta não encontrada.',
      ),
    )
    server.use(
      http.post(url, () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    simulate()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        internalErrorFixture.error.message,
      ),
    )
    server.use(http.post(url, () => HttpResponse.json({ nope: true })))
    simulate()
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})
