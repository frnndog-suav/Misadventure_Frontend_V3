import { LabLayout } from '../LabLayout'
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
import {
  bosqueExportFixture,
  corruptedAssetBase64,
  importAssetInvalidFixture,
  importTooLargeFixture,
  fixtureExportFixture,
  editorCollectionsFixture,
  importIdTakenFixture,
  importInvalidFixture,
  importResultFixture,
} from '../../mocks/editorFixtures'
import { handlers } from '../../mocks/handlers'
import { collectionExportSchema } from '../../api/editor'
import { circulationDimension } from '../../mocks/collectionCirculationFixtures'
import { EditorPage } from './EditorPage'
import { chooseCollection, waitCollections } from './collectionPickerTesting'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  vi.restoreAllMocks()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

beforeEach(() => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(
    [
      {
        element: <LabLayout />,
        children: [{ path: '/lab/editor/*', element: <EditorPage /> }],
      },
      { path: '/lab', element: <h1>Laboratório</h1> },
    ],
    { initialEntries: ['/lab', '/lab/editor'], initialIndex: 1 },
  )
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
})

const validateUrl = '*/lab/content/collections/:collectionId/validate-dimension'
const exportUrl = '*/lab/content/collections/:collectionId/export'
const importUrl = '*/lab/content/import'

/** Aba "Coleções" ou página da coleção escolhida (REQ-164). */
const section = () => screen.getByRole('region', { name: /^Coleç/ })
const notifications = () =>
  screen.getByRole('region', { name: 'Notificações do laboratório' })
const status = () => within(section()).getByRole('status')

async function chooseFixture(): Promise<void> {
  await chooseCollection(/Coleção de Teste/)
  fireEvent.click(await screen.findByRole('link', { name: 'Editar coleção' }))
  await screen.findByRole('button', { name: 'Validar como dimensão' })
}

function jsonFile(text: string, name = 'bosque.json'): File {
  return new File([text], name, { type: 'application/json' })
}

function openImport(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Importar coleção' }))
}

function chooseFile(file: File): void {
  if (!screen.queryByRole('dialog', { name: 'Importar coleção' })) openImport()
  fireEvent.change(screen.getByLabelText('Arquivo da coleção'), {
    target: { files: [file] },
  })
}

it('REQ-174: compartilha o cabeçalho e protege a edição na troca de aba', async () => {
  await chooseFixture()
  const header = screen.getByRole('banner')
  expect(
    within(header).getByRole('link', { name: 'Voltar ao laboratório' }),
  ).toHaveAttribute('href', '/lab')
  expect(within(header).getByRole('tab', { name: 'Coleções' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  fireEvent.change(screen.getByRole('textbox', { name: 'Nome' }), {
    target: { value: 'Nome alterado' },
  })
  fireEvent.click(within(header).getByRole('tab', { name: 'Imagens' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Descartar' }))
  expect(
    await screen.findByRole('tabpanel', { name: 'Imagens' }),
  ).toBeInTheDocument()
})

it.each([
  ['Validar como dimensão', /só cartas publicadas/i],
  ['Exportar', /JSON.*importar/i],
])('REQ-174: abre a ajuda de %s sem executar a ação', async (action, copy) => {
  await chooseFixture()
  const help = screen.getByRole('button', { name: `Ajuda de ${action}` })
  fireEvent.click(help)
  const dialog = screen.getByRole('dialog', { name: action })
  expect(dialog).toHaveTextContent(copy)
  expect(status()).toBeEmptyDOMElement()
  fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Fechar' }), {
    key: 'Escape',
  })
  expect(dialog).not.toBeInTheDocument()
  expect(help).toHaveFocus()
})

describe('REQ-234: id no cabeçalho da coleção', () => {
  it('REQ-234: a página da coleção mostra o id e "Copiar id"', async () => {
    await chooseCollection(/Coleção de Teste/)
    fireEvent.click(await screen.findByRole('link', { name: 'Editar coleção' }))
    const heading = await screen.findByRole('heading', {
      name: 'Coleção de Teste',
    })
    const header = heading.parentElement!
    expect(within(header).getByText('fixture')).toBeInTheDocument()
    expect(
      within(header).getByRole('button', { name: 'Copiar id' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-25: validar coleção como dimensão', () => {
  it('REQ-25: sem coleção escolhida não há "Validar como dimensão" nem "Exportar"', async () => {
    await waitCollections()
    expect(
      screen.queryByRole('button', { name: 'Validar como dimensão' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Exportar' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-25 e REQ-91: mostra a lista de problemas da dimensão e da conclusão na ordem recebida', async () => {
    server.use(
      http.post(validateUrl, async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
        return HttpResponse.json({
          valid: false,
          problems: [
            'Falta zona Urbana.',
            'A zona de conclusão não existe na coleção.',
          ],
        })
      }),
    )
    await chooseFixture()
    fireEvent.click(
      screen.getByRole('button', { name: 'Validar como dimensão' }),
    )
    expect(status()).toHaveTextContent('Validando…')
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'A coleção não forma uma dimensão válida.',
      ),
    )
    const list = within(section()).getByRole('list', { name: 'Problemas' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'Falta zona Urbana.',
      'A zona de conclusão não existe na coleção.',
    ])
  })

  it('REQ-25: resultado válido mostra "A coleção forma uma dimensão válida." e nenhuma lista', async () => {
    server.use(
      http.post(validateUrl, () =>
        HttpResponse.json({ valid: true, problems: [] }),
      ),
    )
    await chooseFixture()
    fireEvent.click(
      screen.getByRole('button', { name: 'Validar como dimensão' }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'A coleção forma uma dimensão válida.',
      ),
    )
    expect(
      within(section()).queryByRole('list', { name: 'Problemas' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-25: uma nova validação apaga a lista de problemas anterior', async () => {
    server.use(
      http.post(validateUrl, () =>
        HttpResponse.json({ valid: false, problems: ['Falta zona Urbana.'] }),
      ),
    )
    await chooseFixture()
    fireEvent.click(
      screen.getByRole('button', { name: 'Validar como dimensão' }),
    )
    await within(section()).findByRole('list', { name: 'Problemas' })
    server.use(
      http.post(validateUrl, () =>
        HttpResponse.json({ valid: true, problems: [] }),
      ),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Validar como dimensão' }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'A coleção forma uma dimensão válida.',
      ),
    )
    expect(
      within(section()).queryByRole('list', { name: 'Problemas' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-25: erro §1.4 mostra a message', async () => {
    server.use(
      http.post(validateUrl, () =>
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
    await chooseFixture()
    fireEvent.click(
      screen.getByRole('button', { name: 'Validar como dimensão' }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção não encontrada.'),
    )
  })
})

describe('REQ-26: exportar coleção', () => {
  function stubDownload() {
    const created: Blob[] = []
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: (blob: Blob) => {
        created.push(blob)
        return 'blob:test'
      },
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: () => undefined,
    })
    const downloads: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download)
    })
    return { created, downloads }
  }

  it('REQ-26: baixa {collectionId}.json com o conteúdo recebido e mostra "Coleção exportada."', async () => {
    const { created, downloads } = stubDownload()
    await chooseFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Exportar' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção exportada.'),
    )
    expect(downloads).toEqual(['fixture.json'])
    expect(created).toHaveLength(1)
    expect(JSON.parse(await created[0].text())).toEqual(fixtureExportFixture)
  })

  it('REQ-33: o arquivo exportado traz as classes recebidas', async () => {
    const { created } = stubDownload()
    await chooseFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Exportar' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção exportada.'),
    )
    const file: unknown = JSON.parse(await created[0].text())
    expect(file).toMatchObject({ classes: fixtureExportFixture.classes })
    expect(fixtureExportFixture.classes).toHaveLength(2)
  })

  it('REQ-26: erro §1.4 na exportação mostra a message e não baixa', async () => {
    const { downloads } = stubDownload()
    server.use(
      http.get(exportUrl, () =>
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
    await chooseFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Exportar' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção não encontrada.'),
    )
    expect(downloads).toEqual([])
  })
})

describe('REQ-26: importar coleção', () => {
  it('REQ-97: importa uma dimensão legada e abre as duas listas vazias', async () => {
    const legacyCard = Object.fromEntries(
      Object.entries({
        ...circulationDimension,
        id: 'fixture.test-dimension',
        collectionId: 'fixture',
      }).filter(
        ([key]) =>
          key !== 'extendedCollectionIds' && key !== 'reprintCollectionIds',
      ),
    )
    const content = {
      formatVersion: 1,
      collection: { id: 'fixture', name: 'Coleção de Teste', description: '' },
      cards: [{ status: 'published', card: legacyCard }],
      classes: [],
    }
    let received: unknown
    server.use(
      http.post(importUrl, async ({ request }) => {
        received = await request.json()
        if (!collectionExportSchema.safeParse(received).success)
          return new HttpResponse(null, { status: 400 })
        return HttpResponse.json(
          { ...importResultFixture, collectionId: 'fixture' },
          { status: 201 },
        )
      }),
      http.get('*/lab/content/cards/fixture.test-dimension', () =>
        HttpResponse.json(content.cards[0]),
      ),
    )
    await waitCollections()
    chooseFile(jsonFile(JSON.stringify(content)))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção importada'),
    )
    expect(received).toEqual(content)
    fireEvent.doubleClick(
      await screen.findByRole('button', {
        name: 'Dimensão de Teste · Dimensão · Publicada',
      }),
    )
    await screen.findByLabelText('Identificador')
    for (const name of ['Coleções estendidas', 'Reprints']) {
      const list = screen.getByRole('region', { name })
      expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
      expect(
        within(list).getByRole('button', {
          name:
            name === 'Reprints'
              ? 'Adicionar reprint'
              : 'Adicionar coleção estendida',
        }),
      ).toBeEnabled()
    }
  })

  it('REQ-26 e REQ-171: abre a importação sem coleção escolhida e explica a substituição', async () => {
    await waitCollections()
    const trigger = screen.getByRole('button', { name: 'Importar coleção' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('Arquivo da coleção')).toBeNull()
    openImport()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('dialog', { name: 'Importar coleção' })
    expect(panel).not.toHaveAttribute('aria-modal')
    expect(panel).toHaveTextContent(
      'Escolha um arquivo .json gerado por “Exportar” na página de uma coleção. O backend confere o arquivo; se houver problemas, eles aparecem em “Problemas” e nada é importado.',
    )
    const input = within(panel).getByLabelText('Arquivo da coleção')
    expect(input).toHaveAttribute('type', 'file')
    expect(input).toHaveAttribute('accept', expect.stringContaining('.json'))
    const replace = within(panel).getByRole('checkbox', {
      name: 'Substituir se já existir',
    })
    expect(replace).not.toBeChecked()
    expect(replace).toHaveAccessibleDescription(
      'Marcada: se já existir uma coleção com o mesmo identificador, ela é trocada pela do arquivo. Desmarcada: a importação é recusada nesse caso.',
    )
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(panel).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    openImport()
    fireEvent.pointerDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
  })

  it('REQ-33: envia o conteúdo como está, escolhe a coleção importada e mostra "Coleção importada: {cardCount} cartas e {classCount} classes."', async () => {
    let received: unknown
    let replace: string | null = 'não chamou'
    await waitCollections()
    let listCalls = 0
    server.use(
      http.get('*/lab/content/collections', () => {
        listCalls += 1
        return HttpResponse.json([])
      }),
      http.post(importUrl, async ({ request }) => {
        received = await request.json()
        replace = new URL(request.url).searchParams.get('replace')
        return HttpResponse.json(importResultFixture, { status: 201 })
      }),
    )
    // A lista inicial já foi pedida no `beforeEach`; só a nova consulta conta.
    await waitCollections()
    const before = listCalls
    const raw = { qualquer: 'coisa', formatVersion: 99 }
    chooseFile(jsonFile(JSON.stringify(raw)))
    expect(
      screen.queryByRole('dialog', { name: 'Importar coleção' }),
    ).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Importar coleção' }),
    ).toHaveFocus()
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Coleção importada: 1 cartas e 0 classes.',
      ),
    )
    expect(received).toEqual(raw)
    expect(replace).toBeNull()
    await waitFor(() => expect(listCalls).toBeGreaterThan(before))
    expect(
      await screen.findByRole('heading', { name: 'Bosque Antigo' }),
    ).toBeInTheDocument()
  })

  it('REQ-26: com "Substituir se já existir" marcada envia replace=true', async () => {
    let replace: string | null = null
    server.use(
      http.post(importUrl, ({ request }) => {
        replace = new URL(request.url).searchParams.get('replace')
        return HttpResponse.json(importResultFixture, { status: 201 })
      }),
    )
    await waitCollections()
    openImport()
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Substituir se já existir' }),
    )
    chooseFile(jsonFile(JSON.stringify(bosqueExportFixture)))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Coleção importada: 1 cartas e 0 classes.',
      ),
    )
    expect(replace).toBe('true')
  })

  it('REQ-26: CONTENT_ID_TAKEN sem substituir mostra a message e nada fica escolhido', async () => {
    await waitCollections()
    chooseFile(jsonFile(JSON.stringify(bosqueExportFixture)))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        importIdTakenFixture.error.message,
      ),
    )
    expect(
      screen.queryByRole('link', { name: 'Editar coleção' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-26: arquivo que não é JSON não envia nada e mostra "O arquivo não é um JSON válido."', async () => {
    let calls = 0
    server.use(
      http.post(importUrl, () => {
        calls += 1
        return HttpResponse.json(importResultFixture, { status: 201 })
      }),
    )
    await waitCollections()
    chooseFile(jsonFile('{isto não é json'))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'O arquivo não é um JSON válido.',
      ),
    )
    expect(calls).toBe(0)
  })

  it('REQ-26: CONTENT_INVALID mostra a message e a lista "Problemas" com campo e texto; nada é importado', async () => {
    await waitCollections()
    chooseFile(jsonFile('{}'))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        importInvalidFixture.error.message,
      ),
    )
    const list = within(await importProblems()).getByRole('list', {
      name: 'Problemas',
    })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['formatVersion: Versão do arquivo não suportada.'])
    expect(
      screen.queryByRole('link', { name: 'Editar coleção' }),
    ).not.toBeInTheDocument()
  })
})

describe('REQ-159: exportar e importar com imagens', () => {
  it('REQ-159: o arquivo exportado traz formatVersion e assets como recebidos', async () => {
    const created: Blob[] = []
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: (blob: Blob) => {
        created.push(blob)
        return 'blob:test'
      },
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: () => undefined,
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      () => undefined,
    )
    await chooseFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Exportar' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção exportada.'),
    )
    expect(JSON.parse(await created[0].text())).toMatchObject({
      formatVersion: 2,
      assets: fixtureExportFixture.assets,
    })
  })

  it('REQ-159: importar com sucesso consulta de novo a lista "Imagens"', async () => {
    let assetCalls = 0
    server.events.on('request:start', ({ request }) => {
      if (
        request.method === 'GET' &&
        new URL(request.url).pathname === '/lab/content/assets'
      )
        assetCalls += 1
    })
    await waitCollections()
    fireEvent.click(screen.getByRole('tab', { name: 'Imagens' }))
    await waitFor(() => expect(assetCalls).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole('tab', { name: 'Coleções' }))
    const before = assetCalls
    chooseFile(
      jsonFile(JSON.stringify({ collection: { id: 'novo' }, cards: [] })),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Coleção importada'),
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Imagens' }))
    await waitFor(() => expect(assetCalls).toBeGreaterThan(before))
    server.events.removeAllListeners()
  })

  it('REQ-159: 413 IMPORT_TOO_LARGE mostra a message e nada muda', async () => {
    server.use(
      http.post(importUrl, () =>
        HttpResponse.json(importTooLargeFixture, { status: 413 }),
      ),
    )
    await waitCollections()
    chooseFile(jsonFile(JSON.stringify(bosqueExportFixture)))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        importTooLargeFixture.error.message,
      ),
    )
    expect(
      within(section()).queryByRole('list', { name: 'Problemas' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Editar coleção' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-159: CONTENT_INVALID com path assets.0 aparece na lista "Problemas"', async () => {
    await waitCollections()
    const asset = fixtureExportFixture.assets?.[0]
    chooseFile(
      jsonFile(
        JSON.stringify({
          ...fixtureExportFixture,
          assets: [{ ...asset, base64: corruptedAssetBase64 }],
        }),
      ),
    )
    const list = within(await importProblems()).getByRole('list', {
      name: 'Problemas',
    })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      `assets.0: ${importAssetInvalidFixture.error.details.fields[0].message}`,
    ])
    expect(notifications()).toHaveTextContent(
      importAssetInvalidFixture.error.message,
    )
  })
})

function importProblems() {
  return screen.findByRole('dialog', { name: 'Problemas na importação' })
}

async function closeImportProblems() {
  const dialog = await importProblems()
  fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
}

it.each([
  ['arquivo ilegível', '{', 'O arquivo não é um JSON válido.'],
  ['envelope inválido', '{}', 'formatVersion'],
])('REQ-180: informa %s antes de importar', async (_name, body, problem) => {
  fireEvent.click(screen.getByRole('button', { name: 'Importar lote' }))
  fireEvent.change(screen.getByLabelText('Arquivo do lote'), {
    target: { files: [jsonFile(body)] },
  })
  const errors =
    body === '{}'
      ? await importProblems()
      : await screen.findByRole('region', {
          name: 'Notificações do laboratório',
        })
  expect(await within(errors).findByText(new RegExp(problem))).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Confirmar importação' }),
  ).toBeNull()
})

it('REQ-180: mostra conflitos e reenvia todas as posições na confirmação', async () => {
  await chooseCollection(/Coleção de Teste/)
  const cards = [{ slug: 'blade-of-dusk' }, { slug: 'novo' }, null]
  const expected = {
    formatVersion: 1,
    mode: 'cards',
    collectionId: 'fixture',
    cards,
  }
  const conflict = (index: number, id: string) => ({
    index,
    id,
    status: 'rejected',
    error: { code: 'CONTENT_ID_TAKEN', message: 'ID ocupado.', fields: [] },
  })
  const invalid = {
    index: 2,
    id: null,
    status: 'rejected',
    error: {
      code: 'CONTENT_INVALID',
      message: 'Carta inválida.',
      fields: [{ path: 'cards.2', message: 'Informe uma carta.' }],
    },
  }
  const validate = vi.fn()
  const write = vi.fn()
  server.use(
    http.post('*/lab/content/import/batch/validate', async ({ request }) => {
      validate(await request.json())
      return HttpResponse.json({
        items: [
          conflict(0, 'fixture.blade-of-dusk'),
          { index: 1, id: 'fixture.novo', status: 'accepted' },
          invalid,
        ],
      })
    }),
    http.post('*/lab/content/import/batch', async ({ request }) => {
      write(await request.json())
      return HttpResponse.json({
        items: [
          conflict(0, 'fixture.blade-of-dusk'),
          conflict(1, 'fixture.novo'),
          invalid,
        ],
      })
    }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Importar lote' }))
  fireEvent.change(screen.getByLabelText('Arquivo do lote'), {
    target: {
      files: [jsonFile(JSON.stringify({ ...expected, collectionId: 'outra' }))],
    },
  })
  expect(await screen.findByText(/fixture\.novo.*Aceito/)).toBeVisible()
  expect(validate).toHaveBeenCalledExactlyOnceWith(expected)
  expect(write).not.toHaveBeenCalled()
  await closeImportProblems()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar importação' }))
  expect(await screen.findByText(/fixture\.novo.*Recusado/)).toBeVisible()
  expect(within(await importProblems()).getByText(/cards\.2/)).toBeVisible()
  expect(write).toHaveBeenCalledExactlyOnceWith(expected)
  expect(screen.getByRole('combobox', { name: 'Coleção' })).toHaveValue(
    'Coleção de Teste',
  )
})

it('REQ-180: importa a coleção válida do lote e preserva a coleção selecionada', async () => {
  let collectionsReads = 0
  server.use(
    http.get('*/lab/content/collections', () => {
      collectionsReads++
      return HttpResponse.json(editorCollectionsFixture)
    }),
  )
  await chooseCollection(/Coleção de Teste/)
  const initialReads = collectionsReads
  fireEvent.click(screen.getByRole('button', { name: 'Importar lote' }))
  fireEvent.change(screen.getByLabelText('Arquivo do lote'), {
    target: {
      files: [
        jsonFile(
          JSON.stringify({
            formatVersion: 1,
            mode: 'collections',
            collections: [
              fixtureExportFixture,
              {
                ...bosqueExportFixture,
                collection: {
                  ...bosqueExportFixture.collection,
                  id: 'bosque-novo',
                },
                cards: [],
              },
            ],
          }),
        ),
      ],
    },
  })
  expect(await screen.findByText(/fixture.*Recusado/)).toBeVisible()
  expect(screen.getByText(/bosque.*Aceito/)).toBeVisible()
  expect(collectionsReads).toBe(initialReads)
  await closeImportProblems()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar importação' }))
  expect(await screen.findByText(/bosque.*Importado/)).toBeVisible()
  expect(collectionsReads).toBeGreaterThan(initialReads)
  expect(screen.getByRole('combobox', { name: 'Coleção' })).toHaveValue(
    'Coleção de Teste',
  )
})

it('REQ-180: grava a carta válida do lote que contém um ID ocupado', async () => {
  const input = {
    type: 'attribute',
    name: 'Força',
    rarity: 'common',
    priceMultiplier: 1,
    attributeKind: 'basic',
    attributes: ['strength'],
    effects: [],
    flavorText: null,
  }
  await chooseCollection(/Coleção de Teste/)
  fireEvent.click(screen.getByRole('button', { name: 'Importar lote' }))
  fireEvent.change(screen.getByLabelText('Arquivo do lote'), {
    target: {
      files: [
        jsonFile(
          JSON.stringify({
            formatVersion: 1,
            mode: 'cards',
            cards: [
              { ...input, slug: 'blade-of-dusk' },
              { ...input, slug: 'carta-nova' },
            ],
          }),
        ),
      ],
    },
  })
  expect(
    await screen.findByText(/fixture\.blade-of-dusk.*Recusado/),
  ).toBeVisible()
  expect(screen.getByText(/fixture\.carta-nova.*Aceito/)).toBeVisible()
  await closeImportProblems()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar importação' }))
  expect(
    await screen.findByText(/fixture\.carta-nova.*Importado/),
  ).toBeVisible()
  expect(screen.getByText(/fixture\.blade-of-dusk.*Recusado/)).toBeVisible()
})

it('REQ-180: o limite soma 501 posições de cartas mesmo com coleções inválidas', async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Importar lote' }))
  fireEvent.change(screen.getByLabelText('Arquivo do lote'), {
    target: {
      files: [
        jsonFile(
          JSON.stringify({
            formatVersion: 1,
            mode: 'collections',
            collections: [{ cards: Array(500).fill(null) }, { cards: [null] }],
          }),
        ),
      ],
    },
  })
  expect(
    within(await importProblems()).getByText(/lote ultrapassa 500 cartas/),
  ).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Confirmar importação' }),
  ).toBeNull()
})
