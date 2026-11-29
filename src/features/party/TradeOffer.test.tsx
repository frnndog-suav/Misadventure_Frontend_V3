import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router-dom'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest'
import App from '../../App'
import { handlers } from '../../mocks/handlers'
import { resetTradeScenarios, tradeParty } from '../../mocks/tradeFixtures'

const server = setupServer(...handlers)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen()
})
beforeEach(resetTradeScenarios)
afterEach(() => {
  server.resetHandlers()
  sessionStorage.clear()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

function open(scenario: string) {
  const id = 'fixture.trade-' + scenario
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/grupo/' + id]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return id
}

async function compose() {
  fireEvent.click(await screen.findByRole('button', { name: 'Negociar' }))
  const recipient = screen.getByLabelText<HTMLSelectElement>('Destinatário')
  fireEvent.change(recipient, { target: { value: recipient.options[1].value } })
  return {
    offered: within(screen.getByRole('group', { name: 'Você oferece' })),
    requested: within(screen.getByRole('group', { name: 'Você pede' })),
  }
}

function gold(side: ReturnType<typeof within>, value: string) {
  fireEvent.change(side.getByRole('spinbutton', { name: /Ouro/ }), {
    target: { value },
  })
}

function review() {
  fireEvent.click(screen.getByRole('button', { name: 'Revisar oferta' }))
}

function confirm() {
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar oferta' }))
}

it.each(['combat', 'choice', 'ai-turn', 'blocked-zone', 'no-target'])(
  'REQ-120: esconde Negociar em %s',
  async (scenario) => {
    open(scenario)
    await screen.findByRole('heading', { name: 'Membros' })
    expect(screen.queryByRole('button', { name: 'Negociar' })).toBeNull()
  },
)

it.each([
  ['accept', 'Oferta aceita', 4],
  ['decline', 'Oferta recusada', 5],
] as const)(
  'REQ-120/121/122: revisa e envia lote bilateral com 0 PA em %s',
  async (scenario, result, balance) => {
    let body: unknown
    server.use(
      http.post('*/parties/:id/actions', async ({ request }) => {
        body = await request.clone().json()
        return undefined
      }),
    )
    open(scenario)
    const { offered, requested } = await compose()
    expect(offered.getByText(/estado padrão/i)).toBeVisible()
    expect(offered.getByText(/refino \+2/i)).toBeVisible()
    const reviewButton = screen.getByRole('button', { name: 'Revisar oferta' })
    expect(reviewButton).toBeDisabled()
    gold(offered, '1.5')
    expect(reviewButton).toBeDisabled()
    gold(offered, '6')
    expect(reviewButton).toBeDisabled()
    gold(offered, '3')
    gold(requested, '2')
    fireEvent.change(
      requested.getByRole('spinbutton', { name: /Inventário da montaria/ }),
      { target: { value: '1' } },
    )
    fireEvent.change(
      offered.getByRole('spinbutton', { name: /Pasta de TCG da montaria/ }),
      { target: { value: '1' } },
    )
    review()
    expect(
      screen.getByRole('heading', { name: 'Revisão da oferta' }),
    ).toBeVisible()
    expect(body).toBeUndefined()
    confirm()
    expect(await screen.findByText(new RegExp(result))).toBeVisible()
    expect(body).toMatchObject({
      type: 'negotiate',
      expectedRevision: 1,
      inviteeMemberId: 'fixture.helper-1',
      offered: {
        gold: 3,
        items: [
          {
            space: 'mountTcgFolder',
            cardId: 'fixture.strength-basic',
            copies: 1,
          },
        ],
      },
      requested: {
        gold: 2,
        items: [
          {
            space: 'mountInventory',
            slotIndex: 0,
            cardId: 'fixture.short-sword',
            copies: 1,
          },
        ],
      },
    })
    expect(
      within(screen.getByRole('region', { name: 'Lia' })).getByText(
        `Ouro ${balance} (bolsa para 10)`,
      ),
    ).toBeVisible()
    expect(
      within(screen.getByRole('region', { name: 'A vez' }))
        .getByText('pontos de ação')
        .closest('p'),
    ).toHaveTextContent('0 pontos de ação')
  },
)

it('REQ-122: atualiza a revisão e exige outra conferência após recusa', async () => {
  const id = open('accept')
  const { offered } = await compose()
  const revisions: number[] = []
  server.use(
    http.post('*/parties/:id/actions', async ({ request }) => {
      const body = (await request.clone().json()) as {
        expectedRevision: number
      }
      revisions.push(body.expectedRevision)
      if (revisions.length > 1) return undefined
      tradeParty(id)!.revision = 2
      return HttpResponse.json(
        {
          error: {
            code: 'ACTION_NOT_ALLOWED',
            message: 'Revisão desatualizada',
            details: { reason: 'staleTradeRevision' },
          },
        },
        { status: 409 },
      )
    }),
  )
  gold(offered, '1')
  review()
  confirm()
  await screen.findByText(/Confira as opções atualizadas/)
  expect(screen.queryByRole('button', { name: 'Confirmar oferta' })).toBeNull()
  const updated = within(screen.getByRole('group', { name: 'Você oferece' }))
  gold(updated, '1')
  review()
  confirm()
  await screen.findByText(/Oferta aceita/)
  expect(revisions).toEqual([1, 2])
})

it('REQ-122: explica a recusa de capacidade e identifica o membro', async () => {
  open('capacity')
  const { offered } = await compose()
  gold(offered, '5')
  review()
  confirm()
  expect(
    await screen.findByText(/Ajudante 1: a bolsa não comporta o ouro/i),
  ).toBeVisible()
})
