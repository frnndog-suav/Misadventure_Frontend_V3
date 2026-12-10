import { LabLayout } from '../LabLayout'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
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
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  assetNotFoundFixture,
  blueAssetFixture,
  redAssetFixture,
} from '../../mocks/editorFixtures'
import { handlers } from '../../mocks/handlers'
import { AssetsSection } from './AssetsSection'

const server = setupServer(...handlers)

beforeAll(async () => {
  // Como em src/api/editorAssets.test.tsx: o `fetch` do Node não serializa o
  // `FormData`/`File` do jsdom; o Node entrega os dele pelo `Response`.
  const received = await new Response(new URLSearchParams()).formData()
  vi.stubGlobal('FormData', received.constructor)
  const bufferModule = 'node:buffer'
  const { File: NodeFile } = (await import(
    /* @vite-ignore */ bufferModule
  )) as { File: typeof File }
  vi.stubGlobal('File', NodeFile)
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
  vi.unstubAllGlobals()
})

const assetsUrl = '*/lab/content/assets'

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Routes>
          <Route element={<LabLayout />}>
            <Route index element={<AssetsSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const section = () => screen.getByRole('region', { name: 'Imagens' })
const notifications = () =>
  screen.getByRole('region', { name: 'Notificações do laboratório' })
const status = () => within(section()).getByRole('status')
const list = () => within(section()).getByRole('list', { name: 'Imagens' })
const fileInput = () => within(section()).getByLabelText('Enviar imagem')

function choose(name: string): void {
  fireEvent.change(fileInput(), {
    target: {
      files: [
        new File([new Uint8Array([137, 80, 78, 71])], name, {
          type: 'image/png',
        }),
      ],
    },
  })
}

describe('REQ-156: lista de imagens', () => {
  it('REQ-156: mostra "Carregando imagens…" e depois as imagens na ordem recebida', async () => {
    renderSection()
    expect(status()).toHaveTextContent('Carregando imagens…')
    const items = await within(section()).findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByRole('img')).toHaveAttribute(
      'alt',
      redAssetFixture.id,
    )
    expect(within(items[0]).getByRole('img')).toHaveAttribute(
      'src',
      redAssetFixture.url,
    )
    expect(items[0]).toHaveTextContent('4×2 px')
    expect(items[0]).toHaveTextContent('1 KB') // 70 ÷ 1024 para cima
    expect(items[1]).toHaveTextContent(blueAssetFixture.id)
    expect(items[1]).toHaveTextContent('1×1 px')
    expect(items[1]).toHaveTextContent('1 KB')
    expect(status()).toHaveTextContent('')
  })

  it('REQ-156: lista vazia mostra "Nenhuma imagem ainda."', async () => {
    server.use(http.get(assetsUrl, () => HttpResponse.json([])))
    renderSection()
    expect(
      await within(section()).findByText('Nenhuma imagem ainda.'),
    ).toBeInTheDocument()
  })
})

describe('REQ-156: enviar imagem', () => {
  it('REQ-156: o campo sugere os formatos e o sucesso aparece em toast e consulta a lista de novo', async () => {
    let gets = 0
    server.use(
      http.get(assetsUrl, () => {
        gets += 1
        return HttpResponse.json([redAssetFixture, blueAssetFixture])
      }),
      http.post(assetsUrl, async () => {
        await delay(100)
        return HttpResponse.json(redAssetFixture, { status: 201 })
      }),
    )
    renderSection()
    await within(section()).findAllByRole('listitem')
    expect(fileInput()).toHaveAttribute('accept', '.png,.jpg,.jpeg,.webp')
    choose('red.png')
    await waitFor(() => expect(fileInput()).toBeDisabled())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Imagem enviada.'),
    )
    await waitFor(() => expect(fileInput()).toBeEnabled())
    await waitFor(() => expect(gets).toBe(2))
  })

  it.each([
    ['fake.png', 'Envie uma imagem PNG, JPEG ou WebP.'],
    ['big.png', 'A imagem passa de 2 MB.'],
  ])(
    'REQ-156: erro do envio (%s) mostra a message e a lista não muda',
    async (name, message) => {
      renderSection()
      await within(section()).findAllByRole('listitem')
      choose(name)
      await waitFor(() => expect(notifications()).toHaveTextContent(message))
      expect(within(list()).getAllByRole('listitem')).toHaveLength(2)
    },
  )
})

describe('REQ-156: excluir imagem', () => {
  async function openDelete(index: number) {
    renderSection()
    const items = await within(section()).findAllByRole('listitem')
    fireEvent.click(
      within(items[index]).getByRole('button', { name: 'Excluir imagem' }),
    )
    return screen.getByRole('dialog', { name: 'Excluir imagem?' })
  }

  it('REQ-156: o diálogo mostra o texto; "Cancelar" fecha sem excluir', async () => {
    const dialog = await openDelete(1)
    expect(dialog).toHaveTextContent(
      `A imagem ${blueAssetFixture.id} será apagada do servidor. Não dá para desfazer.`,
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(within(list()).getAllByRole('listitem')).toHaveLength(2)
  })

  it('REQ-156: confirmado com sucesso, mostra "Imagem excluída." e consulta a lista de novo', async () => {
    let gets = 0
    server.use(
      http.get(assetsUrl, () => {
        gets += 1
        return HttpResponse.json(
          gets === 1 ? [redAssetFixture, blueAssetFixture] : [redAssetFixture],
        )
      }),
    )
    const dialog = await openDelete(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Imagem excluída.'),
    )
    await waitFor(() =>
      expect(within(list()).getAllByRole('listitem')).toHaveLength(1),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('REQ-156: CONTENT_REFERENCED mostra a message e a imagem continua', async () => {
    const dialog = await openDelete(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.',
      ),
    )
    expect(within(list()).getAllByRole('listitem')).toHaveLength(2)
  })

  it('REQ-156: ASSET_NOT_FOUND mostra a message', async () => {
    server.use(
      http.delete(`${assetsUrl}/:assetId`, () =>
        HttpResponse.json(assetNotFoundFixture, { status: 404 }),
      ),
    )
    const dialog = await openDelete(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Imagem não encontrada.'),
    )
    expect(within(list()).getAllByRole('listitem')).toHaveLength(2)
  })
})

it('REQ-177: salva e limpa o apelido da imagem com PATCH', async () => {
  let nickname: string | null = null
  const bodies = vi.fn()
  server.use(
    http.get(assetsUrl, () =>
      HttpResponse.json([{ ...redAssetFixture, nickname }]),
    ),
    http.patch(`${assetsUrl}/:id`, async ({ request }) => {
      const body = (await request.json()) as { nickname: string | null }
      bodies(body)
      nickname = body.nickname
      return HttpResponse.json({ ...redAssetFixture, nickname })
    }),
  )
  renderSection()
  fireEvent.click(await screen.findByRole('button', { name: 'Editar apelido' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Apelido da imagem' }), {
    target: { value: ' Céu de verão ' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar apelido' }))
  expect(await screen.findByText('Céu de verão')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Editar apelido' }))
  fireEvent.click(screen.getByRole('button', { name: 'Limpar apelido' }))
  await waitFor(() => expect(screen.queryByText('Céu de verão')).toBeNull())
  expect(bodies.mock.calls).toEqual([
    [{ nickname: 'Céu de verão' }],
    [{ nickname: null }],
  ])
})
