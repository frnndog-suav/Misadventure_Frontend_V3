import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router-dom'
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
import { handlers } from '../../mocks/handlers'
import { preferencesUploadedFixture } from '../../mocks/preferencesFixtures'

const server = setupServer(...handlers)

beforeAll(async () => {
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
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

function renderSettings(): void {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/configuracoes']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const group = () => screen.findByRole('radiogroup', { name: 'Fundo do mapa' })

describe('REQ-209: tela de configurações', () => {
  it('REQ-209: a rota /configuracoes lista o padrão e as capas, com o padrão marcado', async () => {
    renderSettings()
    expect(
      screen.getByRole('heading', { name: 'Configurações', level: 1 }),
    ).toBeVisible()
    await group()
    expect(await screen.findByRole('radio', { name: /^Padrão/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Costa Velha/ })).not.toBeChecked()
  })

  it('REQ-209: escolher uma capa envia ao backend e marca a opção', async () => {
    let sent: unknown
    server.use(
      http.put('*/player/preferences', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({
          mapBackgroundId: 'cover-costa-velha',
          mapBackgroundUrl: '/test-assets/cover-costa-velha.webp',
        })
      }),
    )
    renderSettings()
    fireEvent.click(await screen.findByRole('radio', { name: /Costa Velha/ }))
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Costa Velha/ })).toBeChecked(),
    )
    expect(sent).toEqual({ mapBackgroundId: 'cover-costa-velha' })
  })

  it('REQ-209: voltar ao "Padrão" envia null', async () => {
    let sent: unknown
    server.use(
      http.get('*/player/preferences', () =>
        HttpResponse.json(preferencesUploadedFixture),
      ),
      http.get('*/player/map-backgrounds', () => HttpResponse.json([])),
      http.put('*/player/preferences', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({
          mapBackgroundId: null,
          mapBackgroundUrl: '/test-assets/cover-costa-velha.webp',
        })
      }),
    )
    renderSettings()
    const standard = await screen.findByRole('radio', { name: /^Padrão/ })
    expect(standard).not.toBeChecked()
    fireEvent.click(standard)
    await waitFor(() => expect(standard).toBeChecked())
    expect(sent).toEqual({ mapBackgroundId: null })
  })

  it('REQ-209: enviar uma imagem a lista, marca e grava como escolha', async () => {
    renderSettings()
    await group()
    const file = new File(['x'], 'fundo.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Arquivo do fundo do mapa'), {
      target: { files: [file] },
    })
    const uploaded = await screen.findByRole('radio', {
      name: /Imagem enviada/,
    })
    await waitFor(() => expect(uploaded).toBeChecked())
  })

  it('REQ-209: a opção ativa diz "Em uso" e a prévia mostra o fundo atual (T-422)', async () => {
    renderSettings()
    const cover = await screen.findByRole('radio', { name: /Costa Velha/ })
    const preview = screen.getByRole('figure')
    expect(
      screen.getByRole('radio', { name: /^Padrão.*Em uso$/ }),
    ).toBeChecked()
    expect(preview).toHaveTextContent('Fundo atual: Padrão')
    fireEvent.click(cover)
    await waitFor(() => expect(cover).toHaveAccessibleName(/Em uso$/))
    expect(preview).toHaveTextContent('Fundo atual: Costa Velha')
    expect(screen.getByText('Fundo aplicado.')).toBeInTheDocument()
  })

  it('REQ-209: galeria vazia e imagem que não carrega têm texto próprio (T-422)', async () => {
    server.use(
      http.get('*/player/map-backgrounds', () => HttpResponse.json([])),
    )
    renderSettings()
    await group()
    expect(screen.getByText(/Ainda não há outras imagens/)).toBeVisible()
    fireEvent.error(screen.getByRole('figure').querySelector('img')!)
    expect(screen.getByRole('figure')).toHaveTextContent('Imagem indisponível')
  })

  it('REQ-209: arquivo recusado mostra a mensagem do backend e não muda a lista', async () => {
    renderSettings()
    await group()
    fireEvent.change(screen.getByLabelText('Arquivo do fundo do mapa'), {
      target: { files: [new File(['x'], 'fake.png')] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Envie uma imagem PNG, JPEG ou WebP.',
    )
    expect(screen.queryByRole('radio', { name: /Imagem enviada/ })).toBeNull()
    fireEvent.change(screen.getByLabelText('Arquivo do fundo do mapa'), {
      target: { files: [new File(['x'], 'big.png')] },
    })
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'A imagem passa de 2 MB.',
      ),
    )
  })

  it('REQ-209: PREFERENCES_INVALID aparece como alerta e a escolha não muda', async () => {
    server.use(
      http.put('*/player/preferences', () =>
        HttpResponse.json(
          {
            error: {
              code: 'PREFERENCES_INVALID',
              message: 'Preferências inválidas.',
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderSettings()
    fireEvent.click(await screen.findByRole('radio', { name: /Costa Velha/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Preferências inválidas.',
    )
    expect(screen.getByRole('radio', { name: /^Padrão/ })).toBeChecked()
  })

  it('REQ-209: backend fora do ar → mensagem genérica, sem exceção', async () => {
    server.use(http.get('*/player/map-backgrounds', () => HttpResponse.error()))
    renderSettings()
    expect(
      await screen.findByText('Servidor indisponível. Tente novamente.'),
    ).toBeVisible()
  })

  it('REQ-209: a tela inicial tem o link "Configurações" para /configuracoes', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(screen.getByRole('link', { name: 'Configurações' })).toHaveAttribute(
      'href',
      '/configuracoes',
    )
  })
})
