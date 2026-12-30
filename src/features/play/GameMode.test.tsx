import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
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
import { catalogDimensionsFixture } from '../../mocks/catalogFixtures'
import { internalErrorFixture } from '../../mocks/fixtures'
import { handlers } from '../../mocks/handlers'
import defaultCardArt from '../../ui/cards/default-card-art.webp'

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

const campaignText = 'Jogue sozinho ou com ajudantes de IA.'
const soonText = 'Este modo ainda não está disponível.'

function Location() {
  return <span data-testid="location">{useLocation().pathname}</span>
}

function renderAt(path: string): void {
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
}

const location = () => screen.getByTestId('location')
const campaign = () => screen.getByRole('button', { name: 'Campanha' })
const soon = () => screen.getAllByRole('button', { name: 'Em breve' })
const order = () =>
  screen.findByRole('list', { name: 'Ordem atual da campanha' })

describe('REQ-314: modo de jogo', () => {
  it('REQ-314: "Jogar" na inicial leva a /jogar e "Carregar jogo" continua', () => {
    renderAt('/')
    expect(screen.queryByRole('link', { name: 'Novo jogo' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Carregar jogo' }),
    ).toBeInTheDocument()
    const play = screen.getByRole('link', { name: 'Jogar' })
    expect(play).toHaveAttribute('href', '/jogar')
    fireEvent.click(play)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Modo de jogo' }),
    ).toBeInTheDocument()
  })

  it('REQ-314: cabeçalho, título e "Voltar"', () => {
    renderAt('/jogar')
    const header = screen.getByRole('banner')
    expect(header).toHaveTextContent('Misadventures')
    expect(
      within(header).getByRole('link', { name: 'Configurações' }),
    ).toHaveAttribute('href', '/configuracoes')
    expect(
      within(header).getByRole('link', { name: 'Regras' }),
    ).toHaveAttribute('href', '/regras')
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('REQ-314: quatro botões em ordem; os "Em breve" têm aria-disabled e não fazem nada', () => {
    renderAt('/jogar')
    const modes = screen.getByRole('list', { name: 'Modos de jogo' })
    const buttons = within(modes).getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Campanha',
      'Em breve',
      'Em breve',
      'Em breve',
    ])
    expect(campaign()).not.toHaveAttribute('aria-disabled')
    for (const button of soon()) {
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).toBeEnabled()
      fireEvent.click(button)
    }
    expect(location()).toHaveTextContent(/^\/jogar$/)
  })

  it('REQ-314: a abertura mostra a Campanha; ponteiro ou foco trocam a explicação, que fica', async () => {
    renderAt('/jogar')
    expect(screen.getByText(campaignText)).toBeInTheDocument()
    expect(document.getElementById('mode-explanation')).toHaveTextContent(
      'Jogue sozinho ou com ajudantes de IA.O grupo coopera para concluir cada dimensão, na ordem de lançamento, e leva tudo o que conquistou para a próxima.Uma dimensão concluída não pode ser jogada de novo pelo mesmo grupo.',
    )
    await order()

    fireEvent.mouseEnter(soon()[0])
    expect(screen.getByText(soonText)).toBeInTheDocument()
    expect(screen.queryByText(campaignText)).toBeNull()
    expect(screen.queryByText('Ordem atual da campanha')).toBeNull()
    fireEvent.mouseLeave(soon()[0])
    expect(screen.getByText(soonText)).toBeInTheDocument()

    fireEvent.focus(campaign())
    expect(screen.getByText(campaignText)).toBeInTheDocument()
    fireEvent.focus(soon()[2])
    expect(screen.getByText(soonText)).toBeInTheDocument()
  })

  it('REQ-314: "Campanha" leva a /jogar/campanha', () => {
    renderAt('/jogar')
    fireEvent.click(campaign())
    expect(location()).toHaveTextContent('/jogar/campanha')
  })
})

describe('REQ-315: ordem da campanha', () => {
  it('REQ-315: lista ordenada, na ordem recebida, com coleção, nome e seta decorativa em cada item', async () => {
    server.use(
      http.get('*/catalog/dimensions', () =>
        HttpResponse.json([...catalogDimensionsFixture].reverse()),
      ),
    )
    renderAt('/jogar')
    const list = await order()
    expect(list.tagName).toBe('OL')
    const items = within(list).getAllByRole('listitem')
    const expected = [...catalogDimensionsFixture].reverse()
    expect(items).toHaveLength(expected.length)
    items.forEach((item, index) => {
      expect(item).toHaveTextContent(expected[index].collectionName)
      expect(item).toHaveTextContent(expected[index].name)
      expect(within(item).getByText('→')).toHaveAttribute('aria-hidden', 'true')
    })
  })

  it('REQ-315: sem imagem, ou com imagem que não carrega, mostra o substituto de arte', async () => {
    const [first, second] = catalogDimensionsFixture
    server.use(
      http.get('*/catalog/dimensions', () =>
        HttpResponse.json([
          first,
          { ...second, imageUrl: 'http://localhost:3000/a.webp' },
        ]),
      ),
    )
    renderAt('/jogar')
    const items = within(await order()).getAllByRole('listitem')
    const art = (item: HTMLElement) => item.querySelector('img')
    expect(art(items[0])).toHaveAttribute('src', defaultCardArt)
    expect(art(items[1])).toHaveAttribute('src', 'http://localhost:3000/a.webp')
    fireEvent.error(art(items[1]) as HTMLImageElement)
    expect(art(items[1])).toHaveAttribute('src', defaultCardArt)
    expect(items[1]).toHaveTextContent(second.name)
  })

  it('REQ-315: durante a consulta mostra "Carregando a ordem da campanha…" e "Campanha" é acionável', async () => {
    server.use(
      http.get('*/catalog/dimensions', async () => {
        await delay('infinite')
        return HttpResponse.json([])
      }),
    )
    renderAt('/jogar')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Carregando a ordem da campanha…',
    )
    fireEvent.click(campaign())
    expect(location()).toHaveTextContent('/jogar/campanha')
  })

  it.each([
    ['lista vazia', () => HttpResponse.json([]), 'Nenhuma dimensão lançada.'],
    [
      'erro §1.4',
      () => HttpResponse.json(internalErrorFixture, { status: 500 }),
      internalErrorFixture.error.message,
    ],
    [
      'falha de rede',
      () => HttpResponse.error(),
      'Servidor indisponível. Tente novamente.',
    ],
  ])('REQ-315: %s', async (_case, respond, text) => {
    server.use(http.get('*/catalog/dimensions', respond))
    renderAt('/jogar')
    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(text)
    expect(
      screen.queryByRole('list', { name: 'Ordem atual da campanha' }),
    ).toBeNull()
    fireEvent.click(campaign())
    expect(location()).toHaveTextContent('/jogar/campanha')
  })
})
