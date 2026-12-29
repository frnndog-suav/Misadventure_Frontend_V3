import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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
import { actionCatalog } from '../../ui/terms'
import {
  resetTradeScenarios,
  tradeParty,
  tradeSession,
} from '../../mocks/tradeFixtures'

/** Texto inteiro de um aviso (REQ-348): os destaques o dividem em partes. */
const findToast = (text: string | RegExp) =>
  screen.findByText((_, element) => {
    const content = element?.textContent ?? ''
    return (
      element?.className === 'toast__text' &&
      (typeof text === 'string' ? content === text : text.test(content))
    )
  })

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

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(): Promise<HTMLElement> {
  const map = await screen.findByRole('region', { name: 'Mapa' })
  fireEvent.click(within(map).getByRole('button', { current: 'location' }))
  const dialogs = await screen.findAllByRole('dialog')
  return dialogs[dialogs.length - 1]
}

/** "Nesta zona": abre o menu do primeiro membro (REQ-352). */
async function openMember(): Promise<void> {
  const here = await openHere()
  const list = within(here).getByRole('list', { name: 'Nesta zona' })
  fireEvent.click(within(list).getAllByRole('button')[0])
}

async function compose() {
  await openMember()
  fireEvent.click(await screen.findByRole('button', { name: 'Negociar' }))
  // REQ-352: já abre com o membro escolhido no mapa.
  expect(
    screen.getByLabelText<HTMLSelectElement>('Destinatário'),
  ).not.toHaveValue('')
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

it('REQ-150: o foco em "Negociar" mostra a descrição do catálogo', async () => {
  open('accept')
  await openMember()
  const button = await screen.findByRole('button', { name: 'Ajuda: Negociar' })
  fireEvent.focus(button)
  expect(screen.getByRole('tooltip')).toHaveTextContent(actionCatalog.negotiate)
})

it.each(['combat', 'choice', 'ai-turn', 'blocked-zone', 'no-target'])(
  'REQ-120: esconde Negociar em %s',
  async (scenario) => {
    open(scenario)
    await screen.findByRole('list', { name: 'Membros', hidden: true })
    // REQ-352: "Negociar" fica no menu de cada membro da zona.
    const map = screen.queryByRole('region', { name: 'Mapa' })
    const zone =
      map && within(map).queryByRole('button', { current: 'location' })
    if (zone) {
      fireEvent.click(zone)
      const list = screen.queryByRole('list', { name: 'Nesta zona' })
      if (list) fireEvent.click(within(list).getAllByRole('button')[0])
    }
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
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Membros' })).getByRole(
        'button',
        { name: 'Lia' },
      ),
    )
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
    await findToast(/Ajudante 1: a bolsa não comporta o ouro/i),
  ).toBeVisible()
})

it('REQ-123/124: apresenta as ofertas consecutivas e retoma após cada resposta', async () => {
  const id = open('pauses')
  fireEvent.click(await screen.findByRole('button', { name: 'Encerrar a vez' }))
  expect(
    await screen.findByText('Ajudante 1 abriu uma oferta para Lia.'),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }))
  const first = screen.getByRole('region', { name: 'Oferta de negociação' })
  expect(first).toHaveTextContent('Ajudante 1 oferece a Lia')
  expect(first).toHaveTextContent('2 × Ouro')
  expect(first).toHaveTextContent('1 × Ouro')
  expect(
    within(first)
      .getAllByRole('button')
      .map(({ textContent }) => textContent),
  ).toEqual(['Aceitar', 'Recusar'])
  expect(screen.queryByRole('button', { name: 'Retomar sessão' })).toBeNull()
  expect(
    screen
      .queryByRole('button', { name: 'Encerrar a vez' })
      ?.hasAttribute('disabled') ?? true,
  ).toBe(true)
  const round = tradeParty(id)!.turn.round
  fireEvent.click(within(first).getByRole('button', { name: 'Aceitar' }))
  expect(
    await screen.findByText('Lia aceitou a oferta de Ajudante 1.'),
  ).toBeVisible()
  expect(
    screen.getByRole('heading', { name: 'Ajudante 1 · Rodada ' + round }),
  ).toBeVisible()
  expect(
    await screen.findByText(
      'Ajudante 2 abriu uma oferta para Lia.',
      {},
      { timeout: 3000 },
    ),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }))
  const second = screen.getByRole('region', { name: 'Oferta de negociação' })
  expect(second).toHaveTextContent('Ajudante 2 oferece a Lia')
  expect(screen.getByRole('status')).toHaveTextContent(
    'Oferta de Ajudante 1 aceita por Lia.',
  )
  fireEvent.click(within(second).getByRole('button', { name: 'Recusar' }))
  expect(
    await screen.findByText('Lia recusou a oferta de Ajudante 2.'),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }))
  expect(
    screen.queryByRole('region', { name: 'Oferta de negociação' }),
  ).toBeNull()
  expect(screen.getByRole('button', { name: 'Encerrar a vez' })).toBeEnabled()
})

it('REQ-352: "Nesta zona" traz os outros membros, com "Ver ficha" e "Negociar"', async () => {
  open('accept')
  await openMember()
  const menu = screen.getByRole('group', { name: /^Ações com / })
  expect(within(menu).getByRole('button', { name: 'Negociar' })).toBeEnabled()
  fireEvent.click(within(menu).getByRole('button', { name: 'Ver ficha' }))
  expect(await screen.findByText(/^Zona atual:/)).toBeInTheDocument()
})

it('REQ-356: a oferta recebida só sai com Aceitar ou Recusar', async () => {
  open('revalidation')
  const offer = await screen.findByRole('region', {
    name: 'Oferta de negociação',
  })
  const dialog = offer.closest<HTMLElement>('[role="dialog"]')!
  fireEvent.keyDown(offer, { key: 'Escape' })
  expect(offer).toBeVisible()
  expect(within(dialog).queryByRole('button', { name: 'Fechar' })).toBeNull()
})

it('REQ-123: recupera a decisão na abertura e preserva a oferta após aceite recusado', async () => {
  open('revalidation')
  const first = await screen.findByRole('region', {
    name: 'Oferta de negociação',
  })
  fireEvent.click(within(first).getByRole('button', { name: 'Aceitar' }))
  expect(await findToast(/Lia: a bolsa não comporta o ouro/)).toBeVisible()
  fireEvent.click(within(first).getByRole('button', { name: 'Recusar' }))
  expect(
    await screen.findByText('Lia recusou a oferta de Ajudante 1.'),
  ).toBeVisible()
})

it('REQ-124: reenvia o recibo recuperado sem reapresentar os acontecimentos ou trocar a decisão atual', async () => {
  const submissions: unknown[] = []
  server.use(
    http.post('*/parties/:id/actions', async ({ request }) => {
      submissions.push([
        request.headers.get('Idempotency-Key'),
        await request.clone().json(),
      ])
      return undefined
    }),
  )
  open('recovery')
  fireEvent.click(await screen.findByRole('button', { name: 'Aceitar' }))
  await screen.findByRole('button', { name: 'Reenviar ação' })
  fireEvent.click(screen.getByRole('button', { name: 'Retomar sessão' }))
  expect(
    await screen.findByText('Lia aceitou a oferta de Ajudante 1.'),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Reenviar ação' }))
  const decline = await screen.findByRole('button', { name: 'Recusar' })
  await waitFor(() => expect(decline).toBeEnabled())
  expect(submissions).toHaveLength(2)
  expect(submissions[0]).toEqual(submissions[1])
  expect(
    screen.queryByRole('heading', { name: 'Vezes dos ajudantes' }),
  ).toBeNull()
  expect(
    screen.getByRole('region', { name: 'Oferta de negociação' }),
  ).toHaveTextContent('Ajudante 2 oferece a Lia')
  expect(await findToast('Oferta de Ajudante 1 aceita por Lia.')).toBeVisible()
})

it.each([
  ['ai-accept', 'aceitou'],
  ['ai-decline', 'recusou'],
])(
  'REQ-124: apresenta abertura e resolução entre IAs em ordem em %s',
  async (scenario, outcome) => {
    open(scenario)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Encerrar a vez' }),
    )
    expect(
      await screen.findByText('Ajudante 1 abriu uma oferta para Ajudante 2.'),
    ).toBeVisible()
    expect(
      await screen.findByText(
        `Ajudante 2 ${outcome} a oferta de Ajudante 1.`,
        {},
        { timeout: 3000 },
      ),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { name: 'Ajudante 1 · Rodada 1' }),
    ).toBeVisible()
  },
)

it('REQ-124: recupera o recibo legado e mantém as opções da projeção atual', async () => {
  sessionStorage.setItem(
    'party-action:http://localhost:3000:fixture.trade-historical',
    JSON.stringify({
      type: 'endTurn',
      idempotencyKey: '00000000-0000-4000-8000-000000000001',
    }),
  )
  open('historical')
  fireEvent.click(await screen.findByRole('button', { name: 'Reenviar ação' }))
  await openMember()
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Negociar' })).toBeEnabled(),
  )
  expect(screen.queryByRole('button', { name: 'Reenviar ação' })).toBeNull()
  expect(
    screen.queryByRole('region', { name: 'Oferta de negociação' }),
  ).toBeNull()
})
it('REQ-120: habilita Negociar a 0 PA com ações projetadas no jogador', async () => {
  server.use(
    http.post(
      'http://localhost:3000/parties/:id/session',
      async ({ params }) => {
        const party = await tradeSession(params.id, null)?.json()
        return HttpResponse.json({ ...party, availableActions: undefined })
      },
    ),
  )
  open('accept')
  await openMember()
  expect(await screen.findByRole('button', { name: 'Negociar' })).toBeEnabled()
})

it.each([
  ['accept', 'accepted'],
  ['decline', 'declined'],
] as const)(
  'REQ-134: apresenta o resultado %s com marcação própria',
  async (scenario, outcome) => {
    open(scenario)
    const { offered } = await compose()
    gold(offered, '1')
    review()
    confirm()
    expect(await findToast(/Oferta (aceita|recusada) por/)).toHaveAttribute(
      'data-trade-outcome',
      outcome,
    )
  },
)

it('REQ-134: abre o detalhe da carta de um bem na composição e na revisão', async () => {
  open('accept')
  const { requested } = await compose()
  const item = requested.getByText(/^Espada Curta · Inventário da montaria/, {
    selector: '[tabindex]',
  })
  // No navegador, o clique direito foca o item; o fireEvent não foca.
  item.focus()
  fireEvent.contextMenu(item)
  const dialog = screen.getByRole('dialog', { name: 'Detalhe: Espada Curta' })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
  expect(item).toHaveFocus()
  fireEvent.change(
    requested.getByRole('spinbutton', { name: /Inventário da montaria/ }),
    { target: { value: '1' } },
  )
  review()
  const reviewed = within(
    screen.getByRole('group', { name: 'Você pede' }),
  ).getByText(/Espada Curta/, { selector: '[tabindex]' })
  fireEvent.keyDown(reviewed, { key: 'ContextMenu' })
  expect(
    screen.getByRole('dialog', { name: 'Detalhe: Espada Curta' }),
  ).toBeVisible()
})

it('REQ-134: a recusa mantém a oferta revisada visível', async () => {
  open('capacity')
  const { offered } = await compose()
  gold(offered, '5')
  review()
  confirm()
  await findToast(/Ajudante 1: a bolsa não comporta o ouro/i)
  expect(
    screen.getByRole('heading', { name: 'Revisão da oferta' }),
  ).toBeVisible()
  expect(screen.getByRole('group', { name: 'Você oferece' })).toHaveTextContent(
    '5 × Ouro',
  )
  expect(screen.getByRole('button', { name: 'Confirmar oferta' })).toBeEnabled()
})
