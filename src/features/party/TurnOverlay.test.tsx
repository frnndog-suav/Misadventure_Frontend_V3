import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router-dom'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import App from '../../App'
import { helperPresentation } from '../../mocks/helperPresentationFixtures'
import { handlers } from '../../mocks/handlers'
import {
  partyInSessionFixture,
  partyWithHelpersFixture,
} from '../../mocks/partyFixtures'

const server = setupServer(...handlers)
beforeAll(() => server.listen())
afterEach(() => {
  vi.useRealTimers()
  server.resetHandlers()
  sessionStorage.clear()
})
afterAll(() => server.close())

function renderParty(id: string, state?: unknown) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: `/grupo/${id}`, state }]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const overlay = () => screen.queryByTestId('turn-overlay')
const announcement = () => screen.getByTestId('turn-announcement')
const findEndTurn = () =>
  screen.findByRole('button', { name: 'Encerrar a vez' })
const group = partyWithHelpersFixture(1)
const [lia, helper] = group.members

/** Grupo cuja vez passa a `memberId` na rodada 2 ao encerrar a vez. */
function useEndTurnTo(memberId: string, asHuman = false) {
  const party = {
    ...group,
    members: asHuman
      ? [lia, { ...helper, kind: 'human' as const }]
      : group.members,
    status: 'inSession' as const,
    turn: { ...group.turn, memberId: lia.id, round: 1 },
  }
  server.use(
    http.post('*/parties/:id/session', () => HttpResponse.json(party)),
    http.post('*/parties/:id/actions', () =>
      HttpResponse.json({
        ...party,
        turn: { ...party.turn, memberId, round: 2 },
        combatUpdates: [],
      }),
    ),
  )
  return party
}

describe('REQ-320: overlay de início da vez', () => {
  it('REQ-320: retomar uma partida com a vez em andamento não mostra o overlay', async () => {
    renderParty(useEndTurnTo(lia.id).id)
    await findEndTurn()
    expect(overlay()).not.toBeInTheDocument()
    expect(announcement()).toBeEmptyDOMElement()
  })

  it('REQ-320: a vez do jogador mostra "Sua vez" e a rodada, sem foco, e sai em até 1,5 s', async () => {
    renderParty(useEndTurnTo(lia.id).id)
    const button = await findEndTurn()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    fireEvent.click(button)
    await vi.waitFor(() => expect(overlay()).toBeInTheDocument())
    expect(overlay()).toHaveTextContent('Sua vez')
    expect(overlay()).toHaveTextContent('Rodada 2')
    expect(overlay()).toHaveAttribute('aria-hidden', 'true')
    expect(overlay()!.querySelector('button, a, [tabindex]')).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(overlay()).not.toBeInTheDocument()
  })

  it('REQ-320: a área de status já anuncia o fim da vez; o overlay não repete', async () => {
    renderParty(useEndTurnTo(lia.id).id)
    fireEvent.click(await findEndTurn())
    await screen.findByTestId('turn-overlay')
    expect(screen.getByRole('status').textContent).toBe('Rodada 2: vez de Lia.')
    expect(announcement()).toBeEmptyDOMElement()
  })

  it('REQ-320: a vez de outro membro humano mostra "Vez de {personagem}"', async () => {
    renderParty(useEndTurnTo(helper.id, true).id)
    fireEvent.click(await findEndTurn())
    expect(await screen.findByTestId('turn-overlay')).toHaveTextContent(
      `Vez de ${helper.characterName}`,
    )
  })

  it('REQ-320: num grupo de 1 o overlay nunca aparece', async () => {
    renderParty(partyInSessionFixture.id, { newParty: true })
    fireEvent.click(await findEndTurn())
    await screen.findByText('Rodada 2', { exact: true })
    expect(overlay()).not.toBeInTheDocument()
  })

  it('REQ-320: a primeira vez de um grupo recém-criado mostra o overlay e o anuncia', async () => {
    renderParty(useEndTurnTo(lia.id).id, { newParty: true })
    expect(await screen.findByTestId('turn-overlay')).toHaveTextContent(
      'Sua vez',
    )
    expect(announcement()).toHaveTextContent('Sua vez. Rodada 1')
  })

  it('REQ-320: a vez do ajudante aparece no passo turnStarted e a do jogador depois da apresentação', async () => {
    const { party } = helperPresentation(1)
    renderParty(party.id)
    const shown = await screen.findByTestId('turn-overlay')
    expect(shown).toHaveTextContent(`Vez de ${helper.characterName}`)
    expect(shown).toHaveTextContent('Rodada 1')
    expect(shown).toHaveAttribute('aria-hidden', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }))
    await findEndTurn()
    expect(overlay()).toHaveTextContent('Sua vez')
  })

  it('REQ-320: numa dimensão nova, o overlay espera o painel de conclusão fechar', async () => {
    const party = useEndTurnTo(lia.id)
    server.use(
      http.post('*/parties/:id/actions', () =>
        HttpResponse.json({
          ...party,
          dimension: {
            ...party.dimension,
            dimensionCardId: 'fixture.next-dimension',
          },
          lastDimensionCompletion: {
            completedDimensionCardId: party.dimension.dimensionCardId,
            completedDimensionName: 'Dimensão de Teste',
            completedByMemberId: lia.id,
            finalBossDefeated: false,
            members: [],
            completedAt: party.savedAt,
            playTimeSeconds: null,
            next: {
              type: 'nextDimension',
              dimensionCardId: 'fixture.next-dimension',
              name: 'Segunda Dimensão',
            },
          },
          combatUpdates: [],
        }),
      ),
    )
    HTMLDialogElement.prototype.showModal ??= function () {
      this.open = true
    }
    renderParty(party.id)
    fireEvent.click(await findEndTurn())
    const proceed = await screen.findByRole('button', { name: 'Continuar' })
    expect(overlay()).not.toBeInTheDocument()
    fireEvent.click(proceed)
    expect(await screen.findByTestId('turn-overlay')).toHaveTextContent(
      'Sua vez',
    )
  })
})
