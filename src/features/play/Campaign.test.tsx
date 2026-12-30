import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, useLocation } from 'react-router-dom'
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
import type { PartySummary } from '../../api/parties'
import { handlers } from '../../mocks/handlers'
import {
  currentDimensionFixture,
  partiesFixture,
  partyPageFixture,
} from '../../mocks/partyFixtures'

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

function Location() {
  const { pathname, search } = useLocation()
  return <span data-testid="location">{pathname + search}</span>
}

function renderAt(path = '/jogar/campanha', openSaves = true): void {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <Location />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  if (openSaves)
    fireEvent.click(
      screen.getByRole('button', { name: /^(Continuar|Carregar) jogo$/ }),
    )
}

const section = () => screen.getByRole('region', { name: 'Continuar um jogo' })
const rows = async () => {
  await within(section()).findByRole('table')
  return within(section()).getAllByRole('row').slice(1)
}
function servePage(items: PartySummary[]): void {
  server.use(
    http.get('*/parties', () =>
      HttpResponse.json(partyPageFixture(items, 1, 10)),
    ),
  )
}

const running: PartySummary = {
  ...partiesFixture[0]!,
  id: 'party-b',
  name: 'Bando B',
  characterNames: ['Rui', 'Ana'],
  currentDimension: currentDimensionFixture(7, 7325),
  completedDimensionCount: 2,
}
const without: PartySummary = {
  ...partiesFixture[0]!,
  id: 'party-c',
  name: 'Bando C',
  status: 'frozen',
  currentDimension: null,
  completedDimensionCount: 1,
}

describe('REQ-316: tela da campanha', () => {
  it('REQ-316: cabeçalho, título, "Novo jogo", "Continuar jogo" e "Voltar"', async () => {
    renderAt('/jogar/campanha', false)
    expect(screen.getByRole('banner')).toHaveTextContent('Misadventures')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Campanha' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Novo jogo' })).toHaveAttribute(
      'href',
      '/novo',
    )
    expect(
      screen.queryByRole('region', { name: 'Continuar um jogo' }),
    ).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar jogo' }))
    await rows()
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute(
      'href',
      '/jogar',
    )
  })
})

describe('REQ-317: jogos da campanha', () => {
  it('REQ-323: abrir pede uma página só, com o tamanho já medido (T-425)', async () => {
    const height = vi
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockReturnValue(500)
    const searches: string[] = []
    server.use(
      http.get('*/parties', ({ request }) => {
        searches.push(new URL(request.url).search)
        return HttpResponse.json(partyPageFixture([running], 1, 5))
      }),
    )
    renderAt()
    await rows()
    // 500 px, linhas de 88 px e cabeçalho de 56 px.
    expect(searches).toEqual(['?pageSize=5'])
    height.mockRestore()
  })

  it('REQ-317: dez colunas na ordem; REQ-323 só Ações não ordena', async () => {
    renderAt()
    await rows()
    const headers = within(section()).getAllByRole('columnheader')
    expect(headers.map((header) => header.textContent)).toEqual([
      'Grupo',
      'Coleção e dimensão',
      'Membros',
      'Rodada',
      'Tempo na dimensão',
      'Dimensões concluídas',
      'Situação',
      'Salvo em',
      'Criado em',
      'Ações',
    ])
    const sortable = headers.filter((h) => within(h).queryByRole('button'))
    expect(sortable.map((h) => h.textContent)).toEqual(
      headers.slice(0, 9).map((h) => h.textContent),
    )
  })

  it('REQ-317: a linha mostra os valores recebidos', async () => {
    servePage([running])
    renderAt()
    const [row] = await rows()
    const cells = within(row!)
      .getAllByRole('cell')
      .map((cell) => cell.textContent)
    expect(cells.slice(0, 5)).toEqual([
      'Coleção de TesteDimensão de Teste',
      'Rui, Ana',
      '7',
      '2 h 2 min',
      '2',
    ])
  })

  it('REQ-317: sem dimensão em andamento, três células mostram "—" com nome acessível', async () => {
    servePage([without])
    renderAt()
    const [row] = await rows()
    const dashes = within(row!).getAllByRole('img', {
      name: 'Sem dimensão em andamento',
    })
    expect(dashes.map((dash) => dash.textContent)).toEqual(['—', '—', '—'])
    expect(within(row!).getAllByRole('cell')[4]).toHaveTextContent('1')
    expect(within(row!).queryByRole('button', { name: 'Continuar' })).toBeNull()
  })

  it('REQ-317: ordenar e filtrar mantêm a rota e guardam a consulta na URL', async () => {
    renderAt()
    await rows()
    fireEvent.click(within(section()).getByRole('button', { name: 'Grupo' }))
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/jogar/campanha?sort=name&order=asc',
    )
    fireEvent.change(
      within(section()).getByRole('combobox', { name: 'Situação' }),
      { target: { value: 'idle' } },
    )
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/jogar/campanha?status=idle&sort=name&order=asc',
    )
  })

  it('REQ-317: "Abandonar" abre a confirmação e "Grupo abandonado." aparece na seção', async () => {
    servePage([running])
    server.use(
      http.delete(
        '*/parties/:partyId',
        () => new HttpResponse(null, { status: 204 }),
      ),
    )
    renderAt()
    const [row] = await rows()
    fireEvent.click(within(row!).getByRole('button', { name: 'Abandonar' }))
    const dialog = screen.getByRole('dialog', { name: 'Abandonar “Bando B”?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Abandonar' }))
    expect(
      await within(section()).findByText('Grupo abandonado.'),
    ).toBeInTheDocument()
  })

  it('REQ-317: a tabela da inicial não muda', async () => {
    renderAt('/')
    const home = screen.getByRole('region', { name: 'Seus jogos' })
    await within(home).findByRole('table')
    expect(within(home).getAllByRole('columnheader')).toHaveLength(6)
  })
})
