import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import {
  createMemoryRouter,
  createRoutesFromElements,
  RouterProvider,
} from 'react-router-dom'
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
  editorCollectionsFixture,
  fixtureCollectionFixture,
  fixtureEditorListFixture,
} from '../../mocks/editorFixtures'
import { internalErrorFixture } from '../../mocks/fixtures'
import { cardTypeLabels } from '../../ui/labels'
import { handlers } from '../../mocks/handlers'
import {
  chooseCollection,
  collectionPicker,
  waitCollections,
} from './collectionPickerTesting'
import { EditorPage } from './EditorPage'
import { labRoute } from '../labRoute'
import { LabLayout } from '../LabLayout'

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

function renderEditor(path = '/lab/editor', fullLab = false) {
  const router = createMemoryRouter(
    fullLab
      ? createRoutesFromElements(labRoute)
      : [
          {
            element: <LabLayout />,
            children: [{ path: '/lab/editor/*', element: <EditorPage /> }],
          },
          { path: '/lab', element: <h1>Laboratório</h1> },
        ],
    { initialEntries: ['/lab', path], initialIndex: 1 },
  )
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

it.each([
  ['/lab/editor/colecoes/nova', 'Criar coleção'],
  ['/lab/editor/colecoes/fixture', 'Salvar coleção'],
])(
  'REQ-240: pesquisa a capa e seleciona o upload em %s',
  async (path, action) => {
    const uploaded = {
      id: 'new-cover.png',
      url: 'https://example.com/new-cover.png',
      contentType: 'image/png',
      bytes: 100,
      width: 10,
      height: 10,
      nickname: 'Capa enviada',
    }
    const save = vi.fn()
    const rejected = 'Envie uma imagem PNG, JPEG ou WebP.'
    let uploadCount = 0
    server.use(
      http.get('*/lab/content/assets', () =>
        HttpResponse.json([
          {
            ...uploaded,
            id: 'old-cover.png',
            nickname: 'Capa antiga',
          },
        ]),
      ),
      http.post('*/lab/content/assets', () => {
        uploadCount += 1
        return uploadCount === 1
          ? HttpResponse.json(uploaded, { status: 201 })
          : HttpResponse.json(
              { error: { code: 'ASSET_INVALID', message: rejected } },
              { status: 400 },
            )
      }),
      http.post('*/lab/content/collections', async ({ request }) => {
        save(await request.json())
        return HttpResponse.json(fixtureCollectionFixture, { status: 201 })
      }),
      http.patch('*/lab/content/collections/fixture', async ({ request }) => {
        save(await request.json())
        return HttpResponse.json(fixtureCollectionFixture)
      }),
    )
    renderEditor(path, true)
    const cover = await screen.findByRole('combobox', { name: 'Capa' })
    fireEvent.change(cover, { target: { value: 'antiga' } })
    fireEvent.click(await screen.findByRole('option', { name: /Capa antiga/ }))
    expect(cover).toHaveValue('Capa antiga')
    fireEvent.change(screen.getByLabelText('Enviar capa'), {
      target: {
        files: [new File(['image'], 'cover.png', { type: 'image/png' })],
      },
    })
    await waitFor(() => expect(cover).toHaveValue('Capa enviada'))
    const toasts = screen.getByRole('region', {
      name: 'Notificações do laboratório',
    })
    expect(within(toasts).getByText('Imagem enviada.')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Enviar capa'), {
      target: {
        files: [new File(['invalid'], 'invalid.png', { type: 'image/png' })],
      },
    })
    expect(await within(toasts).findByText(rejected)).toBeVisible()
    expect(cover).toHaveValue('Capa enviada')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: action })).toBeEnabled(),
    )
    fireEvent.click(screen.getByRole('button', { name: action }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          coverAssetId: uploaded.id,
        }),
      ),
    )
    const saved =
      action === 'Criar coleção' ? 'Coleção criada.' : 'Coleção salva.'
    expect(await within(toasts).findByText(saved)).toBeVisible()
    expect(screen.getAllByText(saved)).toHaveLength(1)
  },
)

const collectionsUrl = '*/lab/content/collections'
const collectionUrl = '*/lab/content/collections/:collectionId'
const unavailable = 'Servidor indisponível. Tente novamente.'

/** Aba "Coleções" ou a página de edição aberta (REQ-164). */
const section = () =>
  screen.getByRole('region', { name: /^(Coleç|Nova coleção)/ })
const notifications = () =>
  screen.getByRole('region', { name: 'Notificações do laboratório' })
const status = () => within(section()).getByRole('status')
async function chooseFixture(): Promise<void> {
  await chooseCollection(/Coleção de Teste/)
  await screen.findByRole('link', { name: 'Editar coleção' })
}

/** Abre a página da coleção "fixture" pelo link do painel (REQ-164). */
async function openFixturePage(): Promise<void> {
  await chooseFixture()
  fireEvent.click(screen.getByRole('link', { name: 'Editar coleção' }))
  await screen.findByRole('button', { name: 'Salvar coleção' })
}

describe('REQ-18: tela do editor', () => {
  it('REQ-18: título "Editor de conteúdo" e link "Voltar ao laboratório"', async () => {
    const router = renderEditor()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Editor de conteúdo' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/lab'))
  })
})

it('REQ-175: apresenta como alerta o resultado de uma validação explícita sem sucesso', async () => {
  server.use(
    http.post(`${collectionUrl}/validate-dimension`, () =>
      HttpResponse.json({ valid: false, problems: ['Falta zona Urbana.'] }),
    ),
  )
  renderEditor('/lab/editor', true)
  await openFixturePage()
  fireEvent.click(screen.getByRole('button', { name: 'Validar como dimensão' }))
  const notifications = await screen.findByRole('region', {
    name: 'Notificações do laboratório',
  })
  const toast = within(notifications).getByRole('listitem')
  expect(toast).toHaveAttribute('data-variant', 'warning')
  expect(toast).toHaveTextContent('A coleção não forma uma dimensão válida.')
})

describe('REQ-19: lista de coleções', () => {
  it('REQ-19 e REQ-165: mostra "Carregando coleções…" e depois cada coleção no campo "Coleção" com nome e contagens', async () => {
    renderEditor()
    expect(status()).toHaveTextContent('Carregando coleções…')
    await waitCollections()
    expect(collectionPicker()).toHaveValue('')
    fireEvent.click(collectionPicker())
    expect(
      screen.getByRole('option', {
        name: 'Coleção de Teste · 13 publicadas · 1 rascunhos fixture',
      }),
    ).toHaveAttribute('aria-selected', 'false')
    expect(status()).toHaveTextContent('')
  })

  it('REQ-19: lista vazia mostra "Nenhuma coleção ainda."', async () => {
    server.use(http.get(collectionsUrl, () => HttpResponse.json([])))
    renderEditor()
    expect(
      await screen.findByText('Nenhuma coleção ainda.'),
    ).toBeInTheDocument()
  })

  it('REQ-19: erro §1.4 mostra a message', async () => {
    server.use(
      http.get(collectionsUrl, () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderEditor()
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
  })

  it('REQ-19: resposta fora do contrato mostra o texto genérico', async () => {
    server.use(http.get(collectionsUrl, () => HttpResponse.json([{ id: 1 }])))
    renderEditor()
    await waitFor(() => expect(status()).toHaveTextContent(unavailable))
  })

  it('REQ-19: nenhuma coleção vem escolhida; ao escolher, o painel mostra contagens por tipo e por raridade', async () => {
    renderEditor()
    await waitCollections()
    expect(
      screen.queryByRole('link', { name: 'Editar coleção' }),
    ).not.toBeInTheDocument()
    await chooseCollection(/Coleção de Teste/)
    expect(collectionPicker()).toHaveValue('Coleção de Teste')
    const byType = await screen.findByRole('list', { name: 'Por tipo' })
    expect(within(byType).getByText('Zona: 4')).toBeInTheDocument()
    expect(within(byType).getByText('Evento de combate: 1')).toBeInTheDocument()
    const byRarity = screen.getByRole('list', { name: 'Por raridade' })
    expect(within(byRarity).getByText('Comum: 4')).toBeInTheDocument()
    expect(within(byRarity).getByText('Rara: 1')).toBeInTheDocument()
    expect(within(byRarity).getByText('Lendária: 0')).toBeInTheDocument()
  })
})

describe('REQ-19: criar coleção', () => {
  function openNew(): void {
    fireEvent.click(screen.getByRole('button', { name: 'Nova coleção' }))
  }

  function fill(id: string, name: string, description = ''): void {
    fireEvent.change(screen.getByLabelText('Identificador'), {
      target: { value: id },
    })
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: name },
    })
    fireEvent.change(screen.getByLabelText('Descrição'), {
      target: { value: description },
    })
  }

  it('REQ-175: mantém os erros de campo e empilha os resultados após navegar pelo laboratório', async () => {
    const router = renderEditor('/lab/editor', true)
    await waitCollections()
    expect(
      screen.queryByRole('region', { name: 'Notificações do laboratório' }),
    ).not.toBeInTheDocument()
    openNew()
    fill('Bosque X', '')
    fireEvent.click(screen.getByRole('button', { name: 'Criar coleção' }))
    const region = await screen.findByRole('region', {
      name: 'Notificações do laboratório',
    })
    expect(within(region).getByRole('alert')).toHaveTextContent(
      'Conteúdo inválido.',
    )
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription(
      'Informe o nome.',
    )

    fill('bosque', 'Bosque Sombrio')
    fireEvent.click(screen.getByRole('button', { name: 'Criar coleção' }))
    expect(await within(region).findByRole('status')).toHaveTextContent(
      'Coleção criada.',
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/lab/editor'),
    )
    await act(() => router.navigate('/lab'))
    expect(
      within(region).getAllByRole('button', { name: 'Fechar notificação' }),
    ).toHaveLength(2)
    fireEvent.click(
      within(region).getAllByRole('button', { name: 'Fechar notificação' })[0],
    )
    expect(within(region).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(region).getByRole('status')).toHaveTextContent(
      'Coleção criada.',
    )
  })

  it('REQ-19 e REQ-164: "Nova coleção" abre a página com os campos e botões; "Cancelar" volta às coleções', async () => {
    const router = renderEditor()
    await waitCollections()
    openNew()
    expect(screen.getByLabelText('Identificador')).not.toHaveAttribute(
      'readonly',
    )
    expect(screen.getByLabelText('Nome')).toBeInTheDocument()
    expect(screen.getByLabelText('Descrição')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Criar coleção' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/lab/editor/colecoes/nova')
    expect(
      screen.getByRole('link', { name: 'Voltar às coleções' }),
    ).toHaveAttribute('href', '/lab/editor')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(screen.queryByLabelText('Identificador')).not.toBeInTheDocument(),
    )
    expect(router.state.location.pathname).toBe('/lab/editor')
  })

  it('REQ-19 e REQ-164: com sucesso, volta às coleções com a nova escolhida e "Coleção criada."', async () => {
    let body: unknown
    server.use(
      http.post(collectionsUrl, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          {
            id: 'bosque',
            name: 'Bosque Sombrio',
            description: '',
            publishedCount: 0,
            draftCount: 0,
            cardCounts: {
              zone: 0,
              attribute: 0,
              equipment: 0,
              item: 0,
              randomEvent: 0,
              combatEvent: 0,
              dimension: 0,
            },
            rarityCounts: {
              common: 0,
              uncommon: 0,
              rare: 0,
              epic: 0,
              legendary: 0,
            },
            tags: [],
          },
          { status: 201 },
        )
      }),
    )
    const router = renderEditor()
    await waitCollections()
    openNew()
    fill('bosque', 'Bosque Sombrio', 'Um bosque.')
    fireEvent.click(screen.getByRole('button', { name: 'Criar coleção' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção criada.'),
    )
    expect(body).toEqual({
      id: 'bosque',
      name: 'Bosque Sombrio',
      description: 'Um bosque.',
      coverAssetId: null,
    })
    expect(screen.queryByLabelText('Identificador')).not.toBeInTheDocument()
    expect(router.state.location.search).toBe('?colecao=bosque')
    // O painel é o da coleção nova (o MSW devolve o "bosque" já renomeado).
    expect(
      await screen.findByRole('heading', { name: 'Bosque Antigo' }),
    ).toBeInTheDocument()
  })

  it('REQ-19: CONTENT_INVALID liga cada texto ao campo e mantém o digitado', async () => {
    renderEditor()
    await waitCollections()
    openNew()
    fill('Bosque X', '')
    fireEvent.click(screen.getByRole('button', { name: 'Criar coleção' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Conteúdo inválido.'),
    )
    expect(screen.getByLabelText('Identificador')).toHaveValue('Bosque X')
    expect(screen.getByLabelText('Identificador')).toHaveAccessibleDescription(
      'Use só letras minúsculas, números e hífens.',
    )
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription(
      'Informe o nome.',
    )
    expect(screen.getByLabelText('Descrição')).not.toHaveAttribute(
      'aria-describedby',
    )
  })

  it('REQ-19: CONTENT_ID_TAKEN mostra o texto no "Identificador"', async () => {
    renderEditor()
    await waitCollections()
    openNew()
    fill('fixture', 'Outra')
    fireEvent.click(screen.getByRole('button', { name: 'Criar coleção' }))
    await waitFor(() =>
      expect(
        screen.getByLabelText('Identificador'),
      ).toHaveAccessibleDescription(/.+/),
    )
    expect(notifications()).toHaveTextContent(
      'Este identificador já está em uso.',
    )
  })

  it('REQ-18: durante o envio, "Criar coleção" fica desabilitado', async () => {
    server.use(http.post(collectionsUrl, () => new Promise<never>(() => {})))
    renderEditor()
    await waitCollections()
    openNew()
    fill('bosque', 'Bosque')
    const create = screen.getByRole('button', { name: 'Criar coleção' })
    fireEvent.click(create)
    await waitFor(() => expect(create).toBeDisabled())
  })
})

describe('REQ-19: editar coleção', () => {
  it('REQ-19: o formulário vem com os valores atuais, "Identificador" somente leitura, e salva', async () => {
    let body: unknown
    server.use(
      http.patch(collectionUrl, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          id: 'fixture',
          name: 'Coleção Nova',
          description: '',
          publishedCount: 12,
          draftCount: 0,
          cardCounts: {
            zone: 4,
            attribute: 3,
            equipment: 1,
            item: 1,
            randomEvent: 1,
            combatEvent: 1,
            dimension: 1,
          },
          rarityCounts: {
            common: 4,
            uncommon: 0,
            rare: 1,
            epic: 0,
            legendary: 0,
          },
          tags: [],
        })
      }),
    )
    const router = renderEditor()
    await openFixturePage()
    expect(router.state.location.pathname).toBe('/lab/editor/colecoes/fixture')
    const id = screen.getByLabelText('Identificador')
    expect(id).toHaveValue('fixture')
    expect(id).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Nome')).toHaveValue('Coleção de Teste')
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Coleção Nova' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar coleção' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção salva.'),
    )
    expect(body).toEqual({
      name: 'Coleção Nova',
      description: '',
      coverAssetId: null,
    })
    // REQ-164: salvar fica na própria página
    expect(router.state.location.pathname).toBe('/lab/editor/colecoes/fixture')
  })
})

describe('REQ-19: excluir coleção', () => {
  let lastRouter: ReturnType<typeof renderEditor>

  async function openDelete(): Promise<HTMLElement> {
    lastRouter = renderEditor()
    await openFixturePage()
    fireEvent.click(screen.getByRole('button', { name: 'Excluir coleção' }))
    return screen.getByRole('dialog', { name: 'Excluir “Coleção de Teste”?' })
  }

  it('REQ-19: diálogo com texto, foco em "Cancelar"; Esc fecha', async () => {
    const dialog = await openDelete()
    expect(dialog).toHaveAccessibleDescription(
      'A coleção e todas as cartas dela serão apagadas. Não dá para desfazer.',
    )
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    ).toHaveFocus()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('REQ-19 e REQ-164: confirmado com sucesso, volta às coleções sem coleção, consulta a lista de novo e mostra "Coleção excluída."', async () => {
    let listCalls = 0
    server.use(
      http.get(collectionsUrl, () => {
        listCalls += 1
        return HttpResponse.json([
          {
            id: 'fixture',
            name: 'Coleção de Teste',
            description: '',
            publishedCount: 6,
            draftCount: 0,
          },
        ])
      }),
    )
    const dialog = await openDelete()
    const before = listCalls
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção excluída.'),
    )
    await waitFor(() => expect(listCalls).toBeGreaterThan(before))
    expect(lastRouter.state.location.pathname).toBe('/lab/editor')
    expect(lastRouter.state.location.search).toBe('')
    expect(
      screen.queryByRole('link', { name: 'Editar coleção' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-19: 409 CONTENT_IN_USE mostra a message e a coleção continua escolhida', async () => {
    server.use(
      http.delete(collectionUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_IN_USE',
              message: 'A coleção é usada por um save.',
            },
          },
          { status: 409 },
        ),
      ),
    )
    const dialog = await openDelete()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'A coleção é usada por um save.',
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Excluir coleção' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-24: alterações não salvas na coleção', () => {
  async function dirtyEdit() {
    const router = renderEditor()
    await openFixturePage()
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'Mudou' },
    })
    return router
  }

  const discardDialog = () =>
    screen.getByRole('dialog', { name: 'Descartar alterações?' })

  it('REQ-24: sem alterações, sair não pergunta', async () => {
    const router = renderEditor()
    await openFixturePage()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/lab'))
  })

  it('REQ-24: "Voltar ao laboratório" abre o diálogo; "Continuar editando" (foco inicial) fica', async () => {
    const router = await dirtyEdit()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Descartar alterações?',
    })
    expect(dialog).toHaveAccessibleDescription(
      'As alterações desta coleção ainda não foram salvas.',
    )
    const keep = within(dialog).getByRole('button', {
      name: 'Continuar editando',
    })
    expect(keep).toHaveFocus()
    fireEvent.click(keep)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/lab/editor/colecoes/fixture')
    expect(screen.getByLabelText('Nome')).toHaveValue('Mudou')
  })

  it('REQ-24: "Descartar" sai para a rota pedida', async () => {
    const router = await dirtyEdit()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Descartar',
      }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/lab'))
  })

  it('REQ-24: o Voltar do navegador (outra rota) também pergunta; Esc fecha sem sair', async () => {
    const router = await dirtyEdit()
    await router.navigate(-1)
    const dialog = await screen.findByRole('dialog', {
      name: 'Descartar alterações?',
    })
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/lab/editor/colecoes/fixture')
  })

  it('REQ-24 e REQ-164: "Cancelar" e "Voltar à coleção" com alterações perguntam; "Descartar" volta com a coleção escolhida', async () => {
    const router = await dirtyEdit()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(
      within(discardDialog()).getByRole('button', {
        name: 'Continuar editando',
      }),
    )
    expect(screen.getByLabelText('Nome')).toHaveValue('Mudou')
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    fireEvent.click(
      within(discardDialog()).getByRole('button', { name: 'Descartar' }),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/lab/editor'),
    )
    expect(router.state.location.search).toBe('?colecao=fixture')
  })

  it('REQ-24: "Excluir coleção" com alterações pergunta', async () => {
    await dirtyEdit()
    fireEvent.click(screen.getByRole('button', { name: 'Excluir coleção' }))
    expect(discardDialog()).toBeInTheDocument()
  })

  it('REQ-24: com alterações, fechar ou recarregar a aba pede confirmação', async () => {
    await dirtyEdit()
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('REQ-24: sem alterações, fechar a aba não pede confirmação', async () => {
    renderEditor()
    await chooseFixture()
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })
})

describe('REQ-20: cartas da coleção', () => {
  const cardsUrl = '*/lab/content/collections/:collectionId/cards'
  const cards = () => screen.getByRole('region', { name: 'Cartas' })
  const cardsStatus = () => within(cards()).getByRole('status')
  /** Abre o painel "Filtros da coleção" (REQ-169). */
  function filters(): HTMLElement {
    const button = screen.getByRole('button', { name: /^Filtros/ })
    if (button.getAttribute('aria-expanded') !== 'true') fireEvent.click(button)
    return screen.getByRole('dialog', { name: 'Filtros da coleção' })
  }
  const statusLabel = { draft: 'Rascunho', published: 'Publicada' } as const

  /** Guarda a query string de cada pedido da lista e responde a fixture. */
  function recordQueries(): string[] {
    const queries: string[] = []
    server.use(
      http.get(cardsUrl, ({ request }) => {
        queries.push(new URL(request.url).search)
        return HttpResponse.json(fixtureEditorListFixture)
      }),
    )
    return queries
  }

  it('REQ-20 e REQ-166: sem coleção escolhida não há seção "Cartas" e a mesa pede uma coleção', async () => {
    renderEditor()
    await waitCollections()
    expect(
      screen.queryByRole('region', { name: 'Cartas' }),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Mesa de cartas' })).getByText(
        'Escolha uma coleção para ver as cartas.',
      ),
    ).toBeInTheDocument()
  })

  it('REQ-20 e REQ-166: filtros, "Carregando cartas…" e cada carta na ordem recebida', async () => {
    renderEditor()
    await chooseFixture()
    expect(cardsStatus()).toHaveTextContent('Carregando cartas…')
    const typeGroup = within(filters()).getByRole('radiogroup', {
      name: 'Tipo de carta',
    })
    expect(
      within(typeGroup)
        .getAllByRole('radio')
        .map((r) => r.closest('label')?.textContent),
    ).toEqual([
      'Todos',
      'Zona',
      'Atributo',
      'Equipamento',
      'Item',
      'Evento aleatório',
      'Missão de zona',
      'Evento de combate',
      'Dimensão',
      'Montaria',
    ])
    const statusGroup = within(filters()).getByRole('radiogroup', {
      name: 'Situação',
    })
    expect(
      within(statusGroup)
        .getAllByRole('radio')
        .map((r) => r.closest('label')?.textContent),
    ).toEqual(['Todas', 'Rascunho', 'Publicada'])
    expect(
      within(filters()).getByRole('searchbox', { name: 'Buscar por nome' }),
    ).toBeInTheDocument()

    const list = await within(cards()).findByRole('list', { name: 'Cartas' })
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(
      fixtureEditorListFixture.map(
        ({ card, status }) =>
          `${'name' in card ? card.name : card.title} · ${cardTypeLabels[card.type]} · ${statusLabel[status]}`,
      ),
    )
    expect(cardsStatus()).toHaveTextContent('')
  })

  it('REQ-20: cada filtro consulta o backend com o valor escolhido', async () => {
    const queries = recordQueries()
    renderEditor()
    await chooseFixture()
    await waitFor(() => expect(queries).toEqual(['']))
    fireEvent.click(within(filters()).getByRole('radio', { name: 'Atributo' }))
    await waitFor(() => expect(queries.at(-1)).toBe('?type=attribute'))
    fireEvent.click(within(filters()).getByRole('radio', { name: 'Rascunho' }))
    await waitFor(() =>
      expect(queries.at(-1)).toBe('?type=attribute&status=draft'),
    )
    expect(
      within(filters()).getByRole('radio', { name: 'Rascunho' }),
    ).toBeChecked()
    // a combinação sem filtros já está no cache; nenhum pedido novo é exigido
    expect(queries[0]).toBe('')
  })

  it('REQ-20: a busca consulta ao parar de digitar', async () => {
    const queries = recordQueries()
    renderEditor()
    await chooseFixture()
    await waitFor(() => expect(queries).toEqual(['']))
    fireEvent.change(
      within(filters()).getByRole('searchbox', { name: 'Buscar por nome' }),
      { target: { value: 'bru' } },
    )
    expect(queries).toEqual([''])
    await waitFor(() => expect(queries.at(-1)).toBe('?q=bru'))
  })

  it('REQ-20: Enter na busca consulta na hora', async () => {
    const queries = recordQueries()
    renderEditor()
    await chooseFixture()
    await waitFor(() => expect(queries).toEqual(['']))
    const search = within(filters()).getByRole('searchbox', {
      name: 'Buscar por nome',
    })
    fireEvent.change(search, { target: { value: 'for' } })
    fireEvent.submit(search)
    await waitFor(() => expect(queries.at(-1)).toBe('?q=for'))
  })

  it('REQ-20 / REQ-191: lista vazia mostra "Nenhuma carta disponível"', async () => {
    server.use(http.get(cardsUrl, () => HttpResponse.json([])))
    renderEditor()
    await chooseFixture()
    expect(
      await within(cards()).findByText('Nenhuma carta disponível'),
    ).toBeInTheDocument()
  })

  it('REQ-20: erro §1.4 mostra a message', async () => {
    server.use(
      http.get(cardsUrl, () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderEditor()
    await chooseFixture()
    await waitFor(() =>
      expect(cardsStatus()).toHaveTextContent(
        internalErrorFixture.error.message,
      ),
    )
  })

  it('REQ-20, REQ-164 e REQ-166: duplo clique numa carta abre a página dela', async () => {
    const router = renderEditor()
    await chooseFixture()
    const list = await within(cards()).findByRole('list', { name: 'Cartas' })
    fireEvent.doubleClick(within(list).getAllByRole('button')[0])
    expect(router.state.location.pathname).toBe(
      `/lab/editor/colecoes/fixture/cartas/${fixtureEditorListFixture[0].card.id}`,
    )
    expect(
      screen.getByRole('link', { name: 'Voltar à coleção' }),
    ).toHaveAttribute('href', '/lab/editor?colecao=fixture')
  })

  it('REQ-20, REQ-31, REQ-70, REQ-83, REQ-164 e REQ-177: "Nova carta" mantém os 9 tipos com "Montaria" por último', async () => {
    const router = renderEditor()
    await chooseFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }))
    expect(router.state.location.pathname).toBe(
      '/lab/editor/colecoes/fixture/cartas/nova',
    )
    const picker = screen.getByRole('group', {
      name: 'Tipo da nova carta',
    })
    expect(
      within(picker)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([
      'Zona',
      'Atributo',
      'Equipamento',
      'Item',
      'Evento aleatório',
      'Missão de zona',
      'Evento de combate',
      'Dimensão',
      'Montaria',
    ])
    fireEvent.click(within(picker).getByRole('button', { name: 'Zona' }))
    expect(
      within(picker).getByRole('button', { name: 'Zona', pressed: true }),
    ).toBeVisible()
    expect(
      await screen.findByRole('region', { name: 'Carta' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-164: abas e páginas de edição', () => {
  const tabs = () => screen.getByRole('tablist', { name: 'Seções do editor' })
  const tab = (name: string) => within(tabs()).getByRole('tab', { name })

  it('REQ-164 e REQ-170: abas "Coleções", "Imagens" e "Avatares"; sem "aba" abre "Coleções"', async () => {
    renderEditor()
    const banner = within(screen.getByRole('banner'))
    expect(
      banner.getByRole('link', { name: 'Voltar ao laboratório' }),
    ).toHaveTextContent('←')
    expect(
      banner.getByRole('heading', { level: 1, name: 'Editor de conteúdo' }),
    ).toBeVisible()
    expect(banner.getByRole('tablist')).toBeVisible()
    expect(
      within(tabs())
        .getAllByRole('tab')
        .map((t) => t.textContent),
    ).toEqual(['Coleções', 'Habilidades', 'Imagens', 'Avatares'])
    expect(tab('Coleções')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toContainElement(section())
  })

  it('REQ-164: clicar numa aba troca a URL e o painel', async () => {
    const router = renderEditor()
    fireEvent.click(tab('Imagens'))
    expect(router.state.location.search).toBe('?aba=imagens')
    expect(tab('Imagens')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('region', { name: 'Imagens' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Coleções' })).toBeNull()
    fireEvent.click(tab('Avatares'))
    expect(router.state.location.search).toBe('?aba=avatares')
    expect(screen.getByRole('region', { name: 'Avatares' })).toBeVisible()
  })

  it('REQ-164: abrir com ?aba=avatares mostra a aba; valor desconhecido abre "Coleções"', async () => {
    renderEditor('/lab/editor?aba=avatares')
    expect(tab('Avatares')).toHaveAttribute('aria-selected', 'true')
    cleanup()
    renderEditor('/lab/editor?aba=xyz')
    expect(tab('Coleções')).toHaveAttribute('aria-selected', 'true')
  })

  it('REQ-164: setas, Home e End trocam de aba e levam o foco (REQ-161)', async () => {
    renderEditor()
    tab('Coleções').focus()
    fireEvent.keyDown(tab('Coleções'), { key: 'ArrowRight' })
    expect(tab('Habilidades')).toHaveFocus()
    fireEvent.keyDown(tab('Habilidades'), { key: 'ArrowRight' })
    expect(tab('Imagens')).toHaveFocus()
    expect(tab('Imagens')).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tab('Imagens'), { key: 'End' })
    expect(tab('Avatares')).toHaveFocus()
    fireEvent.keyDown(tab('Avatares'), { key: 'ArrowRight' })
    expect(tab('Coleções')).toHaveFocus()
    fireEvent.keyDown(tab('Coleções'), { key: 'ArrowLeft' })
    expect(tab('Avatares')).toHaveFocus()
    fireEvent.keyDown(tab('Avatares'), { key: 'Home' })
    expect(tab('Coleções')).toHaveAttribute('aria-selected', 'true')
  })

  it('REQ-164: escolher uma coleção põe ?colecao= na URL', async () => {
    const router = renderEditor()
    await chooseFixture()
    expect(router.state.location.search).toBe('?colecao=fixture')
  })

  it('REQ-164: abrir a URL com ?colecao= escolhe a coleção', async () => {
    renderEditor('/lab/editor?colecao=fixture')
    await waitCollections()
    await waitFor(() =>
      expect(collectionPicker()).toHaveValue('Coleção de Teste'),
    )
    expect(
      await screen.findByRole('link', { name: 'Editar coleção' }),
    ).toHaveAttribute('href', '/lab/editor/colecoes/fixture')
  })

  it('REQ-164: página de coleção com id que o backend não encontra mostra a message e o link de volta', async () => {
    server.use(
      http.get(collectionUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'COLLECTION_NOT_FOUND',
              message: 'Coleção não encontrada.',
            },
          },
          { status: 404 },
        ),
      ),
    )
    renderEditor('/lab/editor/colecoes/sumiu')
    await waitFor(() =>
      expect(status()).toHaveTextContent('Coleção não encontrada.'),
    )
    expect(
      screen.getByRole('link', { name: 'Voltar à coleção' }),
    ).toHaveAttribute('href', '/lab/editor?colecao=sumiu')
  })

  it('REQ-164: página de carta com id que o backend não encontra mostra a message e o link de volta', async () => {
    server.use(
      http.get('*/lab/content/cards/:cardId', () =>
        HttpResponse.json(
          {
            error: {
              code: 'CARD_NOT_FOUND',
              message: 'Carta não encontrada.',
            },
          },
          { status: 404 },
        ),
      ),
    )
    renderEditor('/lab/editor/colecoes/fixture/cartas/fixture.sumiu')
    const card = await screen.findByRole('region', { name: 'Carta' })
    await waitFor(() =>
      expect(within(card).getByRole('status')).toHaveTextContent(
        'Carta não encontrada.',
      ),
    )
    expect(
      screen.getByRole('link', { name: 'Voltar à coleção' }),
    ).toHaveAttribute('href', '/lab/editor?colecao=fixture')
  })

  it('REQ-164: "Duplicar" abre a página da cópia', async () => {
    const router = renderEditor(
      `/lab/editor/colecoes/fixture/cartas/${fixtureEditorListFixture[0].card.id}`,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar' }))
    await waitFor(() =>
      expect(router.state.location.pathname).not.toBe(
        `/lab/editor/colecoes/fixture/cartas/${fixtureEditorListFixture[0].card.id}`,
      ),
    )
    expect(router.state.historyAction).toBe('PUSH')
    expect(notifications()).toHaveTextContent('Cópia criada.')
  })
})

describe('REQ-169: filtros customizáveis', () => {
  const cardsUrl = '*/lab/content/collections/:collectionId/cards'
  const filtersButton = () =>
    within(screen.getByRole('toolbar', { name: 'Ações da coleção' })).getByRole(
      'button',
      { name: /^Filtros/ },
    )
  const panel = () => screen.getByRole('dialog', { name: 'Filtros da coleção' })

  function recordQueries(): string[] {
    const queries: string[] = []
    server.use(
      http.get(cardsUrl, ({ request }) => {
        queries.push(new URL(request.url).search)
        return HttpResponse.json(fixtureEditorListFixture)
      }),
    )
    return queries
  }

  async function openPanel(): Promise<HTMLElement> {
    renderEditor()
    await chooseFixture()
    fireEvent.click(filtersButton())
    return panel()
  }

  it('REQ-169: o painel tem os filtros na ordem e "Limpar filtros"', async () => {
    const p = await openPanel()
    expect(filtersButton()).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(p).getByRole('radiogroup', { name: 'Tipo de carta' }),
    ).toBeInTheDocument()
    expect(
      within(p).getByRole('radiogroup', { name: 'Situação' }),
    ).toBeInTheDocument()
    expect(
      within(p).getByRole('searchbox', { name: 'Buscar por nome' }),
    ).toBeInTheDocument()
    const rarity = within(p).getByRole('combobox', { name: 'Raridade' })
    expect(
      within(rarity)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Todas', 'Comum', 'Incomum', 'Rara', 'Épica', 'Lendária'])
    expect(
      within(p).getByRole('checkbox', { name: 'Só cartas sem arte' }),
    ).not.toBeChecked()
    const classes = within(p).getByRole('combobox', {
      name: 'Restrição de classe',
    })
    expect(within(classes).getAllByRole('option')).toHaveLength(13)
    expect(within(classes).getAllByRole('option')[1]).toHaveTextContent(
      'Guerreiro',
    )
    expect(
      within(p).getByRole('button', { name: 'Limpar filtros' }),
    ).toBeInTheDocument()
  })

  it('REQ-169: Esc e clique fora fecham o painel e o foco volta ao botão', async () => {
    const p = await openPanel()
    fireEvent.keyDown(within(p).getByRole('radio', { name: 'Zona' }), {
      key: 'Escape',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(filtersButton()).toHaveFocus()
    fireEvent.click(filtersButton())
    expect(panel()).toBeInTheDocument()
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(filtersButton()).toHaveFocus()
  })

  it('REQ-169: o subtipo só aparece com o tipo que o tem, e trocar o tipo o limpa', async () => {
    const queries = recordQueries()
    const p = await openPanel()
    const sub = [
      'Tipo de zona',
      'Slot',
      'Categoria',
      'Tipo de inimigo',
      'Categoria de inimigo',
    ]
    const shown = () =>
      sub.filter((name) => within(p).queryByRole('combobox', { name }))
    expect(shown()).toEqual([])
    fireEvent.click(within(p).getByRole('radio', { name: 'Atributo' }))
    expect(shown()).toEqual([])
    fireEvent.click(within(p).getByRole('radio', { name: 'Zona' }))
    expect(shown()).toEqual(['Tipo de zona'])
    fireEvent.click(within(p).getByRole('radio', { name: 'Equipamento' }))
    expect(shown()).toEqual(['Slot'])
    fireEvent.change(within(p).getByRole('combobox', { name: 'Slot' }), {
      target: { value: 'weapon' },
    })
    await waitFor(() =>
      expect(queries.at(-1)).toBe('?type=equipment&slot=weapon'),
    )
    fireEvent.click(within(p).getByRole('radio', { name: 'Item' }))
    expect(shown()).toEqual(['Categoria'])
    await waitFor(() => expect(queries.at(-1)).toBe('?type=item'))
    fireEvent.click(within(p).getByRole('radio', { name: 'Evento de combate' }))
    expect(shown()).toEqual(['Tipo de inimigo', 'Categoria de inimigo'])
  })

  it('REQ-169: cada filtro novo consulta o backend; o botão conta os ativos', async () => {
    const queries = recordQueries()
    const p = await openPanel()
    fireEvent.change(within(p).getByRole('combobox', { name: 'Raridade' }), {
      target: { value: 'rare' },
    })
    await waitFor(() => expect(queries.at(-1)).toBe('?rarity=rare'))
    fireEvent.click(
      within(p).getByRole('checkbox', { name: 'Só cartas sem arte' }),
    )
    await waitFor(() =>
      expect(queries.at(-1)).toBe('?rarity=rare&hasArt=false'),
    )
    fireEvent.change(
      within(p).getByRole('combobox', { name: 'Restrição de classe' }),
      { target: { value: 'mage' } },
    )
    await waitFor(() =>
      expect(queries.at(-1)).toBe(
        '?rarity=rare&hasArt=false&classRestriction=mage',
      ),
    )
    expect(filtersButton()).toHaveTextContent('Filtros (3)')
    expect(filtersButton()).toHaveAccessibleName('Filtros, 3 ativos')
  })

  it('REQ-169: "Limpar filtros" volta ao padrão e consulta sem filtros', async () => {
    const queries = recordQueries()
    const p = await openPanel()
    fireEvent.click(within(p).getByRole('radio', { name: 'Rascunho' }))
    fireEvent.change(
      within(p).getByRole('searchbox', { name: 'Buscar por nome' }),
      { target: { value: 'for' } },
    )
    fireEvent.submit(
      within(p).getByRole('searchbox', { name: 'Buscar por nome' }),
    )
    await waitFor(() => expect(queries.at(-1)).toBe('?status=draft&q=for'))
    expect(filtersButton()).toHaveAccessibleName('Filtros, 2 ativos')
    fireEvent.click(within(p).getByRole('button', { name: 'Limpar filtros' }))
    expect(filtersButton()).toHaveAccessibleName('Filtros')
    expect(
      within(p).getByRole('searchbox', { name: 'Buscar por nome' }),
    ).toHaveValue('')
    expect(within(p).getByRole('radio', { name: 'Todas' })).toBeChecked()
  })

  it('REQ-169: trocar de coleção volta os filtros ao padrão', async () => {
    server.use(
      http.get(collectionsUrl, () =>
        HttpResponse.json([
          ...editorCollectionsFixture,
          {
            ...editorCollectionsFixture[0],
            id: 'bosque',
            name: 'Bosque Sombrio',
          },
        ]),
      ),
    )
    const p = await openPanel()
    fireEvent.click(within(p).getByRole('radio', { name: 'Atributo' }))
    expect(filtersButton()).toHaveAccessibleName('Filtros, 1 ativos')
    fireEvent.keyDown(p, { key: 'Escape' })
    await chooseCollection(/Bosque Sombrio/)
    expect(filtersButton()).toHaveAccessibleName('Filtros')
  })

  it('REQ-169: abrir uma carta e voltar mantém os filtros', async () => {
    const queries = recordQueries()
    const router = renderEditor()
    await chooseFixture()
    fireEvent.click(filtersButton())
    fireEvent.click(within(panel()).getByRole('radio', { name: 'Atributo' }))
    await waitFor(() => expect(queries.at(-1)).toBe('?type=attribute'))
    const back = router.state.location.pathname + router.state.location.search
    await act(() => router.navigate('/lab/editor/colecoes/fixture/cartas/x'))
    await act(() => router.navigate(back))
    await waitFor(() =>
      expect(filtersButton()).toHaveAccessibleName('Filtros, 1 ativos'),
    )
    expect(queries.at(-1)).toBe('?type=attribute')
  })
})

it('REQ-191: avisa uma vez por falha da consulta e recupera a lista', async () => {
  const url = '*/lab/content/collections/fixture/cards'
  const failure = http.get(url, () =>
    HttpResponse.json(internalErrorFixture, { status: 500 }),
  )
  server.use(failure)
  renderEditor('/lab/editor?colecao=fixture', true)
  const notifications = () =>
    screen.queryByRole('region', { name: 'Notificações do laboratório' })
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('Não foi possível consultar as cartas.')
  expect(await screen.findByText('Nenhuma carta disponível')).toBeVisible()
  fireEvent.click(
    within(notifications()!).getByRole('button', {
      name: 'Fechar notificação',
    }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ajuda da mesa' }))
  expect(notifications()).toBeNull()

  server.use(http.get(url, () => HttpResponse.json(fixtureEditorListFixture)))
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  const { card } = fixtureEditorListFixture[0]
  const name = 'name' in card ? card.name : card.title
  expect(
    await screen.findByRole('button', {
      name: (label) => label.startsWith(name + ' ·'),
    }),
  ).toBeVisible()
  expect(screen.queryByText('Nenhuma carta disponível')).toBeNull()

  server.use(failure)
  await act(() =>
    queryClient.invalidateQueries({ queryKey: ['editor', 'cards'] }),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível consultar as cartas.',
  )
})

it.each([
  ['coleção', 'Arquivo da coleção', ''],
  ['lote', 'Arquivo do lote', '/batch/validate'],
])(
  'REQ-191: importação de %s abre problemas e restitui o foco',
  async (kind, label, route) => {
    server.use(
      http.post('*/lab/content/import' + route, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo recusado.',
              details: {
                fields: [
                  { path: 'cards.0.slug', message: 'Slug inválido.' },
                  { path: 'cards.1.title', message: 'Título obrigatório.' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor('/lab/editor', true)
    const trigger = screen.getByRole('button', { name: 'Importar ' + kind })
    fireEvent.click(trigger)
    const input = screen.getByLabelText(label)
    fireEvent.change(input, {
      target: { files: [new File(['{}'], 'cartas.json')] },
    })

    const dialog = await screen.findByRole('dialog', {
      name: 'Problemas na importação',
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Conteúdo recusado.',
    )
    const close = within(dialog).getByRole('button', { name: 'Fechar' })
    const scroll = within(dialog).getByRole('region', { name: 'Problemas' })
    expect(scroll).toHaveTextContent('cards.0.slug: Slug inválido.')
    expect(scroll).toHaveTextContent('cards.1.title: Título obrigatório.')
    expect(close).toHaveFocus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(scroll).toHaveFocus()
    fireEvent.keyDown(scroll, { key: 'Tab' })
    expect(close).toHaveFocus()
    if (kind === 'lote') fireEvent.click(close)
    else fireEvent.keyDown(close, { key: 'Escape' })
    expect(dialog).not.toBeInTheDocument()
    expect(kind === 'lote' ? input : trigger).toHaveFocus()
  },
)

it('REQ-273: pagina no servidor e volta à primeira página ao filtrar ou mudar o tamanho', async () => {
  const calls: URLSearchParams[] = []
  server.use(
    http.get('*/lab/content/abilities', ({ request }) => {
      const params = new URL(request.url).searchParams
      calls.push(params)
      const page = Number(params.get('page'))
      const pageSize = Number(params.get('pageSize'))
      const total = params.has('inUse') ? 0 : 26
      const items = Array.from(
        { length: Math.min(pageSize, total - (page - 1) * pageSize) },
        (_, i) => ({
          id: String(i),
          name: 'Teste ' + i,
          form: 'area',
          element: null,
          timing: 'combat',
          holder: 'both',
          status: 'draft',
          usedByCount: 0,
        }),
      )
      return HttpResponse.json({ items, total, page, pageSize })
    }),
  )
  renderEditor('/lab/editor?aba=habilidades')
  await screen.findByText('1–25 de 26')
  fireEvent.click(screen.getByText('Próxima'))
  await screen.findByText('26–26 de 26')
  fireEvent.change(screen.getByRole('combobox', { name: 'Por página' }), {
    target: { value: '50' },
  })
  await screen.findByText('1–26 de 26')
  expect(calls.at(-1)?.get('page')).toBe('1')
  fireEvent.change(screen.getByRole('combobox', { name: 'Por página' }), {
    target: { value: '25' },
  })
  fireEvent.click(await screen.findByText('Próxima'))
  await screen.findByText('26–26 de 26')
  fireEvent.click(screen.getByText('Filtros'))
  fireEvent.change(screen.getByRole('combobox', { name: 'Em uso' }), {
    target: { value: 'false' },
  })
  await screen.findByText('0–0 de 0')
  expect(Object.fromEntries(calls.at(-1)!)).toEqual({
    page: '1',
    pageSize: '25',
    inUse: 'false',
  })
})
