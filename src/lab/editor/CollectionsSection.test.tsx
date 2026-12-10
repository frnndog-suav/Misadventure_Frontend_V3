import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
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
import { handlers } from '../../mocks/handlers'
import {
  chooseCollection,
  collectionPicker,
  waitCollections,
} from './collectionPickerTesting'
import { layoutStorageKey } from './editorLayout'
import { EditorPage } from './EditorPage'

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
beforeEach(() => localStorage.clear())

function renderEditor() {
  const router = createMemoryRouter(
    [{ path: '/lab/editor/*', element: <EditorPage /> }],
    { initialEntries: ['/lab/editor'] },
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

const collectionsUrl = '*/lab/content/collections'
const twoCollections = [
  {
    id: 'fixture',
    name: 'Coleção de Teste',
    description: '',
    publishedCount: 13,
    draftCount: 1,
  },
  {
    id: 'bosque',
    name: 'Bosque Ácido',
    description: '',
    publishedCount: 2,
    draftCount: 0,
  },
]

const toolbar = () => screen.getByRole('toolbar', { name: 'Ações da coleção' })
const divider = () =>
  screen.getByRole('separator', { name: 'Largura do visualizador' })
const optionTexts = () =>
  screen.queryAllByRole('option').map((option) => option.textContent)

it.each([
  ['Ampliar visualização', true],
  ['Visualizar arte', false],
] as const)(
  'REQ-238: %s abre pela grade e Esc devolve o foco',
  async (action, startsWithCard) => {
    renderEditor()
    await waitCollections()
    await chooseCollection(/Coleção de Teste/)
    const grid = await screen.findByRole('list', { name: 'Cartas' })
    const card = within(grid).getAllByRole('button')[0]!
    fireEvent.contextMenu(card)
    fireEvent.click(screen.getByRole('menuitem', { name: action }))
    expect(screen.queryByRole('menu')).toBeNull()

    const dialog = within(
      screen.getByRole('region', { name: 'Mesa de cartas' }),
    ).getByRole('dialog')
    expect(dialog).toHaveFocus()
    const content = within(dialog)
    const toggle = content.getByRole('button', {
      name: 'Mostrar somente a arte',
    })
    expect(toggle).toHaveAttribute('aria-pressed', String(!startsWithCard))
    expect(Boolean(content.queryByRole('article'))).toBe(startsWithCard)
    if (!startsWithCard) expect(dialog.querySelector('img')).toBeVisible()

    toggle.focus()
    fireEvent.click(toggle)
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-pressed', String(startsWithCard))
    expect(Boolean(content.queryByRole('article'))).toBe(!startsWithCard)
    fireEvent.click(toggle)
    expect(Boolean(content.queryByRole('article'))).toBe(startsWithCard)

    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card).toHaveFocus()
  },
)

describe('REQ-234: id no seletor', () => {
  it('REQ-234: cada opção mostra o id ao lado do nome, em <code>', async () => {
    server.use(
      http.get(collectionsUrl, () => HttpResponse.json(twoCollections)),
    )
    renderEditor()
    await waitCollections()
    fireEvent.click(collectionPicker())
    const options = screen.getAllByRole('option')
    expect(
      options.map((option) => option.querySelector('code')?.textContent),
    ).toEqual(['fixture', 'bosque'])
  })
})

describe('REQ-165: barra da tela de coleções', () => {
  it('REQ-165 e REQ-170: a barra compacta tem os controles na ordem especificada', async () => {
    renderEditor()
    await waitCollections()
    const bar = within(toolbar())
    const organize = bar.getByRole('button', { name: 'Organizar' })
    expect(organize).toBeDisabled()
    const controls = [
      bar.getByRole('combobox', { name: 'Coleção' }),
      bar.getByRole('button', { name: 'Filtros' }),
      organize,
      bar.getByRole('button', { name: 'Nova carta' }),
      bar.getByRole('button', { name: 'Nova coleção' }),
      bar.getByRole('button', { name: 'Importar coleção' }),
      bar.getByRole('button', { name: 'Ajuda da mesa' }),
    ]
    for (let i = 1; i < controls.length; i++) {
      expect(
        controls[i - 1]!.compareDocumentPosition(controls[i]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }
  })

  it('REQ-165: digitar filtra pelo nome sem diferenciar maiúsculas nem acentos; sem nenhuma, "Nenhuma coleção encontrada."', async () => {
    server.use(
      http.get(collectionsUrl, () => HttpResponse.json(twoCollections)),
    )
    renderEditor()
    await waitCollections()
    fireEvent.change(collectionPicker(), { target: { value: 'ACIDO' } })
    expect(collectionPicker()).toHaveAttribute('aria-expanded', 'true')
    expect(optionTexts()).toEqual([
      'Bosque Ácido · 2 publicadas · 0 rascunhos bosque',
    ])
    fireEvent.change(collectionPicker(), { target: { value: 'colecao' } })
    expect(optionTexts()).toEqual([
      'Coleção de Teste · 13 publicadas · 1 rascunhos fixture',
    ])
    fireEvent.change(collectionPicker(), { target: { value: 'xyz' } })
    expect(optionTexts()).toEqual([])
    expect(screen.getByText('Nenhuma coleção encontrada.')).toBeInTheDocument()
  })

  it('REQ-165: setas movem a opção ativa, Enter escolhe e troca ?colecao=, Esc fecha', async () => {
    server.use(
      http.get(collectionsUrl, () => HttpResponse.json(twoCollections)),
    )
    const router = renderEditor()
    await waitCollections()
    const input = collectionPicker()
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('option')[0]).toHaveAttribute(
      'aria-selected',
      'true',
    )
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    const second = screen.getAllByRole('option')[1]!
    expect(second).toHaveAttribute('aria-selected', 'true')
    expect(input).toHaveAttribute('aria-activedescendant', second.id)
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() =>
      expect(router.state.location.search).toBe('?colecao=bosque'),
    )
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveValue('Bosque Ácido')
  })

  it('REQ-165: com a lista vazia no backend, o campo diz "Nenhuma coleção ainda."', async () => {
    server.use(http.get(collectionsUrl, () => HttpResponse.json([])))
    renderEditor()
    await waitCollections()
    fireEvent.click(collectionPicker())
    expect(
      within(screen.getByRole('listbox', { name: 'Coleções' })).getByText(
        'Nenhuma coleção ainda.',
      ),
    ).toBeInTheDocument()
  })

  it('REQ-165: sem coleção, "Filtros" e "Nova carta" ficam desabilitados; com coleção, "Nova carta" abre a página de carta nova', async () => {
    const router = renderEditor()
    await waitCollections()
    const bar = within(toolbar())
    const filters = bar.getByRole('button', { name: 'Filtros' })
    const newCard = bar.getByRole('button', { name: 'Nova carta' })
    expect(filters).toBeDisabled()
    expect(newCard).toBeDisabled()
    await chooseCollection(/Coleção de Teste/)
    await waitFor(() => expect(newCard).toBeEnabled())
    expect(filters).toBeEnabled()
    fireEvent.click(newCard)
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        '/lab/editor/colecoes/fixture/cartas/nova',
      ),
    )
  })

  it('REQ-165: "Nova coleção" abre a página de coleção nova', async () => {
    const router = renderEditor()
    await waitCollections()
    fireEvent.click(
      within(toolbar()).getByRole('button', { name: 'Nova coleção' }),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/lab/editor/colecoes/nova'),
    )
  })

  it('REQ-171 e REQ-176: abre os comandos da mesa por clique e devolve o foco ao fechar', async () => {
    renderEditor()
    await waitCollections()
    const help = screen.getByRole('button', { name: 'Ajuda da mesa' })
    const dialog = () =>
      screen.queryByRole('dialog', { name: 'Comandos da mesa' })
    help.focus()
    fireEvent.mouseEnter(help)
    expect(dialog()).toBeNull()
    fireEvent.click(help)
    const panel = dialog()!
    expect(panel).not.toHaveAttribute('aria-modal')
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Arrastar a carta: move a carta.',
      'Arrastar o fundo: move a mesa.',
      'Roda sobre o fundo: muda o zoom da mesa.',
      'Roda sobre uma carta: mostra a carta e rola o visualizador.',
      'Clique: fixa a carta no visualizador.',
      'Duplo clique ou Enter: abre a edição.',
      'Botão direito na carta: ações rápidas.',
      'Botão direito na carta do visualizador: amplia a carta.',
      'Organizar: arruma as cartas em grade ou pilhas.',
    ])
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(dialog()).toBeNull()
    expect(help).toHaveFocus()
    fireEvent.click(help)
    fireEvent.pointerDown(document.body)
    expect(dialog()).toBeNull()
    expect(help).toHaveFocus()
  })

  it('REQ-165: "Problemas" permanece abaixo da barra após fechar o modal (REQ-191)', async () => {
    server.use(
      http.post('*/lab/content/import', () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: { fields: [{ path: 'cards.0', message: 'Ruim.' }] },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await waitCollections()
    fireEvent.click(screen.getByRole('button', { name: 'Importar coleção' }))
    fireEvent.change(screen.getByLabelText('Arquivo da coleção'), {
      target: {
        files: [new File(['{}'], 'x.json', { type: 'application/json' })],
      },
    })
    const dialog = await screen.findByRole('dialog', {
      name: 'Problemas na importação',
    })
    fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Fechar' }), {
      key: 'Escape',
    })
    const heading = screen.getByRole('heading', { name: 'Problemas' })
    expect(toolbar().nextElementSibling).toContainElement(heading)
  })
})

describe('REQ-165: divisão entre mesa e visualizador', () => {
  it('REQ-165: mesa à esquerda e visualizador à direita, com o divisor de 280 a 560 px que começa em 360 px', async () => {
    renderEditor()
    await waitCollections()
    const table = screen.getByRole('region', { name: 'Mesa de cartas' })
    const viewer = screen.getByRole('region', { name: 'Visualizador' })
    expect(table.nextElementSibling).toBe(divider())
    expect(divider().nextElementSibling).toBe(viewer)
    expect(divider()).toHaveAttribute('aria-orientation', 'vertical')
    expect(divider()).toHaveAttribute('aria-valuenow', '360')
    expect(divider()).toHaveAttribute('aria-valuemin', '280')
    expect(divider()).toHaveAttribute('aria-valuemax', '560')
  })

  it('REQ-165: setas mudam 16 px, Home e End vão ao máximo e ao mínimo, sem passar dos limites', async () => {
    renderEditor()
    await waitCollections()
    const value = () => divider().getAttribute('aria-valuenow')
    fireEvent.keyDown(divider(), { key: 'ArrowLeft' })
    expect(value()).toBe('376')
    fireEvent.keyDown(divider(), { key: 'ArrowRight' })
    fireEvent.keyDown(divider(), { key: 'ArrowRight' })
    expect(value()).toBe('344')
    fireEvent.keyDown(divider(), { key: 'Home' })
    expect(value()).toBe('560')
    fireEvent.keyDown(divider(), { key: 'ArrowLeft' })
    expect(value()).toBe('560')
    fireEvent.keyDown(divider(), { key: 'End' })
    expect(value()).toBe('280')
    fireEvent.keyDown(divider(), { key: 'ArrowRight' })
    expect(value()).toBe('280')
  })

  it('REQ-165: a largura fica guardada neste navegador e volta ao reabrir; valor inválido volta ao padrão', async () => {
    renderEditor()
    await waitCollections()
    fireEvent.keyDown(divider(), { key: 'Home' })
    expect(JSON.parse(localStorage.getItem(layoutStorageKey)!)).toEqual({
      viewerWidth: 560,
    })
    cleanup()
    renderEditor()
    await waitCollections()
    expect(divider()).toHaveAttribute('aria-valuenow', '560')
    cleanup()
    localStorage.setItem(layoutStorageKey, '{"viewerWidth":"largo"}')
    renderEditor()
    await waitCollections()
    expect(divider()).toHaveAttribute('aria-valuenow', '360')
  })
})
