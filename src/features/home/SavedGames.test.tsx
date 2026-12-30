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
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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
import App from '../../App'
import { internalErrorFixture } from '../../mocks/fixtures'
import { handlers } from '../../mocks/handlers'
import {
  partiesFixture,
  partyNotFoundFixture,
  partyPageFixture,
  partyQueryInvalidFixture,
} from '../../mocks/partyFixtures'
import type { PartyPage, PartySummary } from '../../api/parties'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  // fuso fixo: 21:30Z → 18:30 em São Paulo (exemplo do REQ-14)
  vi.stubEnv('TZ', 'America/Sao_Paulo')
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

function renderHome(url = '/'): void {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <App />
        <LocationProbe />
        <Routes>
          <Route path="*" element={null} />
          <Route path="/novo" element={<p>tela novo</p>} />
          <Route path="/grupo/:partyId" element={<GroupProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  // T-420: sem consulta na URL, a lista só abre a pedido.
  if (url === '/')
    fireEvent.click(screen.getByRole('button', { name: 'Carregar jogo' }))
}

/** Mostra a URL atual (REQ-283). */
function LocationProbe() {
  const { pathname, search } = useLocation()
  return <output aria-label="URL atual">{pathname + search}</output>
}

const currentUrl = () => screen.getByLabelText('URL atual').textContent

/** Sonda do destino (as telas de grupo são da T-19). */
function GroupProbe() {
  return <p>tela grupo</p>
}

const section = () => screen.getByRole('region', { name: 'Seus jogos' })
const gamesStatus = () => within(section()).getByRole('status')

/** Linhas do corpo da tabela (sem o cabeçalho). */
const currentBodyRows = () =>
  within(section())
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('columnheader').length === 0)
const bodyRows = async () => {
  await within(section()).findByRole('table')
  return currentBodyRows()
}

const twoParties: PartySummary[] = [
  {
    id: 'party-b',
    name: 'Bando B',
    status: 'inSession',
    characterNames: ['Rui', 'Ana'],
    createdAt: '2026-11-10T10:00:00.000Z',
    savedAt: '2026-11-13T12:05:00.000Z',
    currentDimension: null,
    completedDimensionCount: 0,
  },
  partiesFixture[0]!,
]

describe('REQ-14: menu inicial com os jogos salvos', () => {
  it('REQ-14: mostra o link "Jogar" para /jogar e a seção "Seus jogos" com status próprio', async () => {
    renderHome()
    expect(screen.getByRole('link', { name: 'Jogar' })).toHaveAttribute(
      'href',
      '/jogar',
    )
    expect(gamesStatus()).toBeInTheDocument()
    await screen.findByText('Os Teimosos')
  })

  it('REQ-14: com a consulta em andamento, mostra "Carregando jogos…"', async () => {
    renderHome()
    expect(gamesStatus()).toHaveTextContent('Carregando jogos…')
    await screen.findByText('Os Teimosos')
  })

  it('REQ-14: cada save mostra nome, personagens, situação, data e os botões, na ordem recebida', async () => {
    server.use(
      http.get('*/parties', () =>
        HttpResponse.json(partyPageFixture(twoParties, 1, 10)),
      ),
    )
    renderHome()
    const items = await bodyRows()
    expect(items).toHaveLength(2)

    const [b, a] = items as [HTMLElement, HTMLElement]
    expect(b).toHaveTextContent('Bando B')
    expect(b).toHaveTextContent('Rui, Ana')
    expect(b).toHaveTextContent('Em sessão')
    expect(b).toHaveTextContent('13/11/2026 09:05')
    expect(b).toHaveTextContent('10/11/2026 07:00')

    expect(a).toHaveTextContent('Os Teimosos')
    expect(a).toHaveTextContent('Lia')
    expect(a).toHaveTextContent('Pausado')
    expect(a).toHaveTextContent('14/11/2026 18:30')
    expect(
      within(a).getByRole('button', { name: 'Continuar' }),
    ).toBeInTheDocument()
    expect(
      within(a).getByRole('button', { name: 'Abandonar' }),
    ).toBeInTheDocument()
    expect(gamesStatus()).toHaveTextContent('')
  })

  it('REQ-14: com a lista vazia, mostra "Nenhum jogo salvo."', async () => {
    server.use(
      http.get('*/parties', () =>
        HttpResponse.json(partyPageFixture([], 1, 10)),
      ),
    )
    renderHome()
    expect(
      await within(section()).findByText('Nenhum jogo salvo.'),
    ).toBeVisible()
  })

  it('REQ-14: "Continuar" vai para /grupo/:partyId', async () => {
    renderHome()
    const item = (await bodyRows())[0]!
    fireEvent.click(within(item).getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('tela grupo')).toBeInTheDocument()
  })

  it('REQ-14: com erro §1.4, a área de status mostra a message', async () => {
    server.use(
      http.get('*/parties', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderHome()
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent(
        internalErrorFixture.error.message,
      ),
    )
  })

  it('REQ-14: com falha de rede, mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.get('*/parties', () => HttpResponse.error()))
    renderHome()
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-14: com resposta fora do contrato, mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.get('*/parties', () =>
        HttpResponse.json({
          items: [{ id: 1 }],
          total: 1,
          page: 1,
          pageSize: 10,
        }),
      ),
    )
    renderHome()
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

const abandonDialog = () => screen.queryByRole('dialog', { name: /^Abandonar/ })

async function openDialog(): Promise<HTMLElement> {
  const item = (await bodyRows())[0]!
  fireEvent.click(within(item).getByRole('button', { name: 'Abandonar' }))
  return abandonDialog()!
}

describe('REQ-14: a lista de saves abre a pedido (T-420)', () => {
  const games = () => screen.queryByRole('dialog', { name: 'Seus jogos' })
  function open(entry: string | { pathname: string; state: unknown }): void {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[entry]}>
          <App />
          <LocationProbe />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('REQ-14: sem consulta, a lista não aparece nem é pedida; "Carregar jogo" abre e "Fechar" devolve o foco', async () => {
    const searches = recordQueries()
    open('/')
    expect(games()).toBeNull()
    expect(searches).toEqual([])
    const button = screen.getByRole('button', { name: 'Carregar jogo' })
    fireEvent.click(button)
    await bodyRows()
    fireEvent.click(within(games()!).getByRole('button', { name: 'Fechar' }))
    expect(games()).toBeNull()
    expect(button).toHaveFocus()
  })

  it('REQ-283: um link com consulta abre a lista, e fechar limpa a consulta', async () => {
    recordQueries()
    open('/?sort=name&order=asc')
    await bodyRows()
    fireEvent.click(within(games()!).getByRole('button', { name: 'Fechar' }))
    expect(currentUrl()).toBe('/')
    expect(games()).toBeNull()
  })

  it('REQ-283: a volta da partida abre a lista com a mensagem', async () => {
    recordQueries()
    open({ pathname: '/', state: { message: 'Sessão encerrada.' } })
    expect(gamesStatus()).toHaveTextContent('Sessão encerrada.')
    await bodyRows()
  })
})

describe('REQ-17: abandonar a partida', () => {
  it('REQ-17: "Abandonar" abre o diálogo modal com título, texto e foco em "Cancelar"', async () => {
    renderHome()
    const dialog = await openDialog()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleName('Abandonar “Os Teimosos”?')
    expect(dialog).toHaveTextContent(
      'O save será apagado para sempre. Não dá para desfazer.',
    )
    expect(
      within(dialog).getByRole('button', { name: 'Abandonar' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    ).toHaveFocus()
  })

  it('REQ-17: "Cancelar" fecha sem enviar nada e devolve o foco ao "Abandonar" do save', async () => {
    const deleted = vi.fn()
    server.use(
      http.delete('*/parties/:partyId', () => {
        deleted()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderHome()
    const dialog = await openDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(abandonDialog()).not.toBeInTheDocument()
    expect(deleted).not.toHaveBeenCalled()
    const item = currentBodyRows()[0]!
    expect(
      within(item).getByRole('button', { name: 'Abandonar' }),
    ).toHaveFocus()
  })

  it('REQ-17: Esc fecha sem enviar nada e devolve o foco', async () => {
    const deleted = vi.fn()
    server.use(
      http.delete('*/parties/:partyId', () => {
        deleted()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderHome()
    await openDialog()
    fireEvent.keyDown(abandonDialog()!, { key: 'Escape' })
    expect(abandonDialog()).not.toBeInTheDocument()
    expect(deleted).not.toHaveBeenCalled()
    const item = currentBodyRows()[0]!
    expect(
      within(item).getByRole('button', { name: 'Abandonar' }),
    ).toHaveFocus()
  })

  it('REQ-17: confirmar envia DELETE; com 204 fecha, consulta a lista de novo e mostra "Grupo abandonado."', async () => {
    const deletedIds: unknown[] = []
    let listCalls = 0
    server.use(
      http.get('*/parties', () => {
        listCalls += 1
        return HttpResponse.json(partyPageFixture(partiesFixture, 1, 10))
      }),
      http.delete('*/parties/:partyId', ({ params }) => {
        deletedIds.push(params.partyId)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderHome()
    const dialog = await openDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Abandonar' }))
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent('Grupo abandonado.'),
    )
    expect(abandonDialog()).not.toBeInTheDocument()
    expect(deletedIds).toEqual(['party-os-teimosos'])
    await waitFor(() => expect(listCalls).toBe(2))
  })

  it('REQ-17: com 404 PARTY_NOT_FOUND, fecha, consulta de novo e mostra a message', async () => {
    let listCalls = 0
    server.use(
      http.get('*/parties', () => {
        listCalls += 1
        return HttpResponse.json(partyPageFixture(partiesFixture, 1, 10))
      }),
      http.delete('*/parties/:partyId', () =>
        HttpResponse.json(partyNotFoundFixture, { status: 404 }),
      ),
    )
    renderHome()
    const dialog = await openDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Abandonar' }))
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent('Grupo não encontrado.'),
    )
    expect(abandonDialog()).not.toBeInTheDocument()
    await waitFor(() => expect(listCalls).toBe(2))
  })

  it('REQ-17: com falha de rede, mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.delete('*/parties/:partyId', () => HttpResponse.error()))
    renderHome()
    const dialog = await openDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Abandonar' }))
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(abandonDialog()).not.toBeInTheDocument()
  })
})

/** Responde por consulta e anota o `search` de cada pedido. */
function recordQueries(
  respond: (search: string) => PartyPage = () =>
    partyPageFixture(twoParties, 1, 10),
): string[] {
  const searches: string[] = []
  server.use(
    http.get('*/parties', ({ request }) => {
      const { search } = new URL(request.url)
      searches.push(search)
      return HttpResponse.json(respond(search))
    }),
  )
  return searches
}

const columnHeader = (name: string) =>
  within(section()).getByRole('columnheader', { name })

/** Uma página qualquer de `size` itens, só para o rodapé. */
function manyParties(size: number): PartySummary[] {
  return Array.from({ length: size }, (_, index) => ({
    ...partiesFixture[0]!,
    id: `party-${index}`,
    name: `Grupo ${index + 1}`,
  }))
}

describe('REQ-281: saves em tabela', () => {
  it('REQ-281: mostra a tabela "Seus jogos" com as colunas na ordem da spec', async () => {
    renderHome()
    const table = await within(section()).findByRole('table')
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual([
      'Grupo',
      'Personagens',
      'Situação',
      'Salvo em',
      'Criado em',
      'Ações',
    ])
  })

  it('REQ-281: o nome do grupo é o cabeçalho da linha', async () => {
    renderHome()
    const [row] = await bodyRows()
    expect(within(row!).getByRole('rowheader')).toHaveTextContent('Os Teimosos')
  })

  it('REQ-96: save congelado mostra a situação do REQ-96, sem "Continuar" e com "Abandonar"', async () => {
    recordQueries(() =>
      partyPageFixture([{ ...twoParties[0]!, status: 'frozen' }], 1, 10),
    )
    renderHome()
    const [row] = await bodyRows()
    expect(row).toHaveTextContent('Congelado · aguardando a próxima dimensão')
    expect(
      within(row!).queryByRole('button', { name: 'Continuar' }),
    ).not.toBeInTheDocument()
    expect(
      within(row!).getByRole('button', { name: 'Abandonar' }),
    ).toBeInTheDocument()
  })

  it('REQ-281: o padrão é "Salvo em" decrescente, com aria-sort só nele', async () => {
    const searches = recordQueries()
    renderHome()
    await bodyRows()
    expect(searches).toEqual([''])
    expect(columnHeader('Salvo em')).toHaveAttribute('aria-sort', 'descending')
    for (const name of ['Grupo', 'Situação', 'Criado em']) {
      expect(columnHeader(name)).not.toHaveAttribute('aria-sort')
    }
    expect(
      within(columnHeader('Personagens')).queryByRole('button'),
    ).not.toBeInTheDocument()
    expect(
      within(columnHeader('Ações')).queryByRole('button'),
    ).not.toBeInTheDocument()
  })

  it('REQ-281 e REQ-283: "Grupo" ordena crescente e clicar de novo inverte; a consulta e a URL acompanham', async () => {
    const searches = recordQueries()
    renderHome()
    await bodyRows()

    fireEvent.click(
      within(columnHeader('Grupo')).getByRole('button', { name: 'Grupo' }),
    )
    await waitFor(() => expect(searches).toContain('?sort=name'))
    await waitFor(() =>
      expect(columnHeader('Grupo')).toHaveAttribute('aria-sort', 'ascending'),
    )
    expect(columnHeader('Salvo em')).not.toHaveAttribute('aria-sort')
    expect(currentUrl()).toBe('/?sort=name&order=asc')

    fireEvent.click(
      within(columnHeader('Grupo')).getByRole('button', { name: 'Grupo' }),
    )
    await waitFor(() => expect(searches).toContain('?sort=name&order=desc'))
    await waitFor(() =>
      expect(columnHeader('Grupo')).toHaveAttribute('aria-sort', 'descending'),
    )
    expect(currentUrl()).toBe('/?sort=name')
  })

  it('REQ-281: "Situação" começa crescente; "Criado em" começa decrescente', async () => {
    const searches = recordQueries()
    renderHome()
    await bodyRows()

    fireEvent.click(
      within(columnHeader('Situação')).getByRole('button', {
        name: 'Situação',
      }),
    )
    await waitFor(() =>
      expect(columnHeader('Situação')).toHaveAttribute(
        'aria-sort',
        'ascending',
      ),
    )
    expect(searches).toContain('?sort=status')

    fireEvent.click(
      within(columnHeader('Criado em')).getByRole('button', {
        name: 'Criado em',
      }),
    )
    await waitFor(() =>
      expect(columnHeader('Criado em')).toHaveAttribute(
        'aria-sort',
        'descending',
      ),
    )
    expect(searches).toContain('?sort=createdAt')
  })

  it('REQ-281: clicar em "Salvo em" (o atual) inverte para crescente', async () => {
    const searches = recordQueries()
    renderHome()
    await bodyRows()
    fireEvent.click(
      within(columnHeader('Salvo em')).getByRole('button', {
        name: 'Salvo em',
      }),
    )
    await waitFor(() =>
      expect(columnHeader('Salvo em')).toHaveAttribute(
        'aria-sort',
        'ascending',
      ),
    )
    expect(searches).toContain('?order=asc')
    expect(currentUrl()).toBe('/?order=asc')
  })

  it('REQ-281: mudar a ordem volta à página 1', async () => {
    const searches = recordQueries(() =>
      partyPageFixture(manyParties(10), 3, 10, 30),
    )
    renderHome('/?page=3')
    await bodyRows()
    expect(searches).toEqual(['?page=3'])
    fireEvent.click(
      within(columnHeader('Grupo')).getByRole('button', { name: 'Grupo' }),
    )
    await waitFor(() => expect(searches).toContain('?sort=name'))
    expect(currentUrl()).toBe('/?sort=name&order=asc')
  })

  it('REQ-281: o rodapé mostra "{primeiro}–{último} de {total}", "Anterior" e "Próxima" desabilitados com uma página só', async () => {
    recordQueries()
    renderHome()
    await bodyRows()
    expect(within(section()).getByText('1–2 de 2')).toBeVisible()
    expect(
      within(section()).getByRole('button', { name: 'Anterior' }),
    ).toBeDisabled()
    expect(
      within(section()).getByRole('button', { name: 'Próxima' }),
    ).toBeDisabled()
  })

  it('REQ-281: "Por página" oferece 10, 25 e 50, com 10 como padrão', async () => {
    renderHome()
    await bodyRows()
    const select = within(section()).getByRole('combobox', {
      name: 'Por página',
    })
    expect(select).toHaveValue('10')
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['10', '25', '50'])
  })

  it('REQ-281 e REQ-283: "Próxima" e "Anterior" mudam a página, o rodapé e a URL', async () => {
    const searches = recordQueries((search) =>
      search === '?page=2'
        ? partyPageFixture(manyParties(10), 2, 10, 25)
        : partyPageFixture(manyParties(10), 1, 10, 25),
    )
    renderHome()
    await bodyRows()
    expect(within(section()).getByText('1–10 de 25')).toBeVisible()
    expect(
      within(section()).getByRole('button', { name: 'Anterior' }),
    ).toBeDisabled()

    fireEvent.click(within(section()).getByRole('button', { name: 'Próxima' }))
    await within(section()).findByText('11–20 de 25')
    expect(searches).toContain('?page=2')
    expect(currentUrl()).toBe('/?page=2')

    fireEvent.click(within(section()).getByRole('button', { name: 'Anterior' }))
    await within(section()).findByText('1–10 de 25')
    expect(currentUrl()).toBe('/')
  })

  it('REQ-281: na última página, "Próxima" fica desabilitada e o rodapé mostra o fim', async () => {
    recordQueries(() => partyPageFixture(manyParties(5), 3, 10, 25))
    renderHome('/?page=3')
    expect(await within(section()).findByText('21–25 de 25')).toBeVisible()
    expect(
      within(section()).getByRole('button', { name: 'Próxima' }),
    ).toBeDisabled()
    expect(
      within(section()).getByRole('button', { name: 'Anterior' }),
    ).toBeEnabled()
  })

  it('REQ-281 e REQ-283: mudar "Por página" volta à página 1 e guarda o tamanho na URL', async () => {
    const searches = recordQueries((search) =>
      search.includes('pageSize=25')
        ? partyPageFixture(manyParties(10), 1, 25, 30)
        : partyPageFixture(manyParties(10), 2, 10, 30),
    )
    renderHome('/?page=2')
    await bodyRows()
    fireEvent.change(
      within(section()).getByRole('combobox', { name: 'Por página' }),
      { target: { value: '25' } },
    )
    await waitFor(() => expect(searches).toContain('?pageSize=25'))
    expect(currentUrl()).toBe('/?pageSize=25')
    await waitFor(() =>
      expect(
        within(section()).getByRole('combobox', { name: 'Por página' }),
      ).toHaveValue('25'),
    )
  })

  it('REQ-281: com a consulta nova em andamento, a página anterior continua e o status mostra "Carregando jogos…"', async () => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.get('*/parties', async ({ request }) => {
        if (new URL(request.url).search === '?sort=name') await gate
        return HttpResponse.json(partyPageFixture(twoParties, 1, 10))
      }),
    )
    renderHome()
    await bodyRows()
    fireEvent.click(
      within(columnHeader('Grupo')).getByRole('button', { name: 'Grupo' }),
    )
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent('Carregando jogos…'),
    )
    expect(currentBodyRows()).toHaveLength(2)
    release()
    await waitFor(() => expect(gamesStatus()).toHaveTextContent(''))
  })

  it('REQ-281: página além do fim (items vazio e total > 0) pede a última página com itens', async () => {
    const searches = recordQueries((search) =>
      search === '?page=5'
        ? partyPageFixture([], 5, 10, 25)
        : partyPageFixture(manyParties(5), 3, 10, 25),
    )
    renderHome('/?page=5')
    expect(await within(section()).findByText('21–25 de 25')).toBeVisible()
    expect(searches).toEqual(['?page=5', '?page=3'])
    expect(currentUrl()).toBe('/?page=3')
  })

  it('REQ-281: abandonar o único save da última página leva à última página que tem itens', async () => {
    let abandoned = false
    const searches = recordQueries((search) => {
      if (abandoned)
        return search === '?page=2'
          ? partyPageFixture([], 2, 10, 10)
          : partyPageFixture(manyParties(10), 1, 10, 10)
      return partyPageFixture(manyParties(1), 2, 10, 11)
    })
    server.use(
      http.delete('*/parties/:partyId', () => {
        abandoned = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderHome('/?page=2')
    const dialog = await openDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Abandonar' }))
    expect(await within(section()).findByText('1–10 de 10')).toBeVisible()
    expect(searches.at(-1)).toBe('')
    expect(currentUrl()).toBe('/')
  })

  it('REQ-281: com total 0 não aparecem a tabela nem o rodapé, só "Nenhum jogo salvo."', async () => {
    recordQueries(() => partyPageFixture([], 1, 10))
    renderHome()
    expect(
      await within(section()).findByText('Nenhum jogo salvo.'),
    ).toBeVisible()
    expect(within(section()).queryByRole('table')).not.toBeInTheDocument()
    expect(
      within(section()).queryByRole('button', { name: 'Próxima' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-281: a tabela mantém a ordem recebida, sem reordenar no cliente', async () => {
    recordQueries(() => partyPageFixture([...twoParties].reverse(), 1, 10))
    renderHome('/?sort=name&order=asc')
    const rows = await bodyRows()
    expect(rows[0]).toHaveTextContent('Os Teimosos')
    expect(rows[1]).toHaveTextContent('Bando B')
  })
})

describe('REQ-283: ordem e paginação na URL', () => {
  it('REQ-283: ao abrir, os cabeçalhos e a paginação refletem a URL', async () => {
    const searches = recordQueries(() =>
      partyPageFixture(manyParties(10), 2, 25, 60),
    )
    renderHome('/?sort=createdAt&order=asc&page=2&pageSize=25')
    await bodyRows()
    expect(searches).toEqual(['?sort=createdAt&order=asc&page=2&pageSize=25'])
    expect(columnHeader('Criado em')).toHaveAttribute('aria-sort', 'ascending')
    expect(
      within(section()).getByRole('combobox', { name: 'Por página' }),
    ).toHaveValue('25')
    expect(within(section()).getByText('26–35 de 60')).toBeVisible()
  })

  it('REQ-283: valores inválidos na URL são ignorados e valem os padrões', async () => {
    const searches = recordQueries()
    renderHome('/?sort=nome&order=up&page=0&pageSize=11')
    await bodyRows()
    expect(searches).toEqual([''])
    expect(columnHeader('Salvo em')).toHaveAttribute('aria-sort', 'descending')
    expect(
      within(section()).getByRole('combobox', { name: 'Por página' }),
    ).toHaveValue('10')
  })

  it('REQ-283: página com texto ou decimal na URL é ignorada', async () => {
    const searches = recordQueries()
    renderHome('/?page=abc')
    await bodyRows()
    expect(searches).toEqual([''])
  })

  it('REQ-283: valores padrão não aparecem na URL', async () => {
    recordQueries()
    renderHome('/?sort=savedAt&order=desc&page=1&pageSize=10')
    await bodyRows()
    // Só ao mudar algo a URL é reescrita sem os padrões.
    fireEvent.click(
      within(columnHeader('Grupo')).getByRole('button', { name: 'Grupo' }),
    )
    fireEvent.click(
      within(columnHeader('Salvo em')).getByRole('button', {
        name: 'Salvo em',
      }),
    )
    await waitFor(() => expect(currentUrl()).toBe('/'))
  })
})

const filters = () =>
  within(section()).getByRole('group', { name: 'Filtros de jogos' })
const field = (name: string) => within(filters()).getByLabelText(name)

describe('REQ-282: filtros dos saves', () => {
  it('REQ-282: o grupo "Filtros de jogos" tem os campos, a "Situação" e "Limpar filtros"', async () => {
    recordQueries()
    renderHome()
    await bodyRows()
    expect(
      within(filters()).getByRole('searchbox', { name: 'Grupo' }),
    ).toBeInTheDocument()
    expect(
      within(filters()).getByRole('searchbox', { name: 'Personagem' }),
    ).toBeInTheDocument()
    const status = within(filters()).getByRole('combobox', { name: 'Situação' })
    expect(status).toHaveValue('')
    expect(
      within(status)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todas', 'Em sessão', 'Pausado', 'Congelado'])
    expect(field('Salvo de')).toHaveAttribute('type', 'date')
    expect(field('Salvo até')).toHaveAttribute('type', 'date')
    expect(
      within(filters()).getByRole('button', { name: 'Limpar filtros' }),
    ).toBeInTheDocument()
  })

  it('REQ-282 e REQ-283: "Grupo" envia q sem os espaços das pontas 300 ms depois da última tecla', async () => {
    const searches = recordQueries()
    renderHome('/?page=2')
    await bodyRows()
    fireEvent.change(field('Grupo'), { target: { value: ' Teim' } })
    fireEvent.change(field('Grupo'), { target: { value: ' Teimosos ' } })
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(searches).toEqual(['?page=2'])
    await waitFor(() => expect(searches).toContain('?q=Teimosos'))
    expect(searches).toHaveLength(2)
    expect(currentUrl()).toBe('/?q=Teimosos')
  })

  it('REQ-282: "Personagem" envia character; campo esvaziado não envia o parâmetro', async () => {
    const searches = recordQueries()
    renderHome('/?character=Lia')
    await bodyRows()
    expect(searches).toEqual(['?character=Lia'])
    expect(field('Personagem')).toHaveValue('Lia')
    fireEvent.change(field('Personagem'), { target: { value: '  ' } })
    await waitFor(() => expect(currentUrl()).toBe('/'))
    await waitFor(() => expect(searches.at(-1)).toBe(''))
  })

  it('REQ-282: "Situação" diferente de "Todas" envia status e volta à página 1', async () => {
    const searches = recordQueries()
    renderHome('/?page=3')
    await bodyRows()
    fireEvent.change(
      within(filters()).getByRole('combobox', { name: 'Situação' }),
      {
        target: { value: 'frozen' },
      },
    )
    await waitFor(() => expect(searches).toContain('?status=frozen'))
    expect(currentUrl()).toBe('/?status=frozen')
  })

  it('REQ-282: "Salvo de" e "Salvo até" enviam o início do dia e o início do dia seguinte no fuso do jogador', async () => {
    const searches = recordQueries()
    renderHome()
    await bodyRows()
    fireEvent.change(field('Salvo de'), { target: { value: '2026-11-14' } })
    await waitFor(() =>
      expect(searches).toContain('?savedFrom=2026-11-14T03%3A00%3A00.000Z'),
    )
    fireEvent.change(field('Salvo até'), { target: { value: '2026-11-14' } })
    await waitFor(() =>
      expect(searches).toContain(
        '?savedFrom=2026-11-14T03%3A00%3A00.000Z&savedTo=2026-11-15T03%3A00%3A00.000Z',
      ),
    )
    expect(currentUrl()).toBe('/?from=2026-11-14&to=2026-11-14')
  })

  it('REQ-282: "Limpar filtros" zera os filtros, mantém ordem e "Por página" e volta à página 1', async () => {
    const searches = recordQueries()
    renderHome(
      '/?q=a&character=b&status=idle&from=2026-11-01&to=2026-11-02&sort=name&order=asc&page=2&pageSize=25',
    )
    await bodyRows()
    expect(field('Grupo')).toHaveValue('a')
    expect(field('Salvo de')).toHaveValue('2026-11-01')
    fireEvent.click(
      within(filters()).getByRole('button', { name: 'Limpar filtros' }),
    )
    await waitFor(() =>
      expect(currentUrl()).toBe('/?sort=name&order=asc&pageSize=25'),
    )
    expect(searches.at(-1)).toBe('?sort=name&pageSize=25')
    expect(field('Grupo')).toHaveValue('')
    expect(field('Personagem')).toHaveValue('')
    expect(field('Salvo de')).toHaveValue('')
  })

  it('REQ-281: total 0 com filtro ativo mostra "Nenhum jogo encontrado."', async () => {
    recordQueries(() => partyPageFixture([], 1, 10))
    renderHome('/?status=frozen')
    expect(
      await within(section()).findByText('Nenhum jogo encontrado.'),
    ).toBeVisible()
    expect(
      within(section()).queryByText('Nenhum jogo salvo.'),
    ).not.toBeInTheDocument()
    expect(within(section()).queryByRole('table')).not.toBeInTheDocument()
  })

  it('REQ-282: 400 PARTY_QUERY_INVALID mostra a message, esconde a tabela e mantém os filtros editáveis', async () => {
    server.use(
      http.get('*/parties', ({ request }) =>
        new URL(request.url).search === ''
          ? HttpResponse.json(partyPageFixture(twoParties, 1, 10))
          : HttpResponse.json(partyQueryInvalidFixture, { status: 400 }),
      ),
    )
    renderHome()
    await bodyRows()
    fireEvent.change(
      within(filters()).getByRole('combobox', { name: 'Situação' }),
      {
        target: { value: 'idle' },
      },
    )
    await waitFor(() =>
      expect(gamesStatus()).toHaveTextContent('Filtro de jogos inválido.'),
    )
    expect(within(section()).queryByRole('table')).not.toBeInTheDocument()
    expect(field('Grupo')).toBeEnabled()
    expect(
      within(filters()).getByRole('combobox', { name: 'Situação' }),
    ).toBeEnabled()
  })

  it('REQ-283: filtros inválidos na URL são ignorados', async () => {
    const searches = recordQueries()
    renderHome('/?status=x&from=2026-13-01&to=ontem')
    await bodyRows()
    expect(searches).toEqual([''])
    expect(
      within(filters()).getByRole('combobox', { name: 'Situação' }),
    ).toHaveValue('')
    expect(field('Salvo de')).toHaveValue('')
  })
})
