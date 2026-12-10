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
import { http, HttpResponse } from 'msw'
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
  avatarNotFoundFixture,
  liaAvatarFixture,
  redAssetFixture,
} from '../../mocks/editorFixtures'
import { handlers } from '../../mocks/handlers'
import { AvatarsSection } from './AvatarsSection'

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

const avatarsUrl = '*/lab/content/avatars'

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Routes>
          <Route element={<LabLayout />}>
            <Route index element={<AvatarsSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const section = () => screen.getByRole('region', { name: 'Avatares' })
const notifications = () =>
  screen.getByRole('region', { name: 'Notificações do laboratório' })
const gallery = () => within(section()).getByRole('list', { name: 'Avatares' })
const field = (label: string) => within(section()).getByLabelText(label)
const button = (name: string) => within(section()).getByRole('button', { name })

function type(label: string, value: string): void {
  fireEvent.change(field(label), { target: { value } })
}

async function fillNew(id: string, name: string): Promise<void> {
  renderSection()
  fireEvent.click(
    await within(section()).findByRole('button', { name: 'Novo avatar' }),
  )
  await within(section()).findByRole('option', { name: redAssetFixture.id })
  type('Identificador', id)
  type('Nome', name)
  type('Imagem', redAssetFixture.id)
}

describe('REQ-158: galeria', () => {
  it('REQ-158: mostra os avatares na ordem recebida, com miniatura ou "Sem imagem"', async () => {
    server.use(
      http.get(avatarsUrl, () =>
        HttpResponse.json([
          liaAvatarFixture,
          {
            id: 'test-avatar-a',
            name: 'Avatar A',
            assetId: null,
            imageUrl: null,
          },
        ]),
      ),
    )
    renderSection()
    const items = await within(section()).findAllByRole('listitem')
    expect(items).toHaveLength(2)
    const lia = within(items[0]).getByRole('button', { name: 'Lia · lia' })
    expect(lia).toHaveAttribute('aria-pressed', 'false')
    const img = items[0].querySelector('img')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('src', liaAvatarFixture.imageUrl)
    expect(items[1]).toHaveTextContent('Avatar A · test-avatar-a')
    expect(items[1]).toHaveTextContent('Sem imagem')
  })

  it('REQ-158: galeria vazia mostra "Nenhum avatar ainda."', async () => {
    server.use(http.get(avatarsUrl, () => HttpResponse.json([])))
    renderSection()
    expect(
      await within(section()).findByText('Nenhum avatar ainda.'),
    ).toBeInTheDocument()
  })
})

describe('REQ-158: formulário', () => {
  it('REQ-158: "Novo avatar" abre o formulário vazio; "Criar avatar" só habilita com os três campos', async () => {
    renderSection()
    fireEvent.click(
      await within(section()).findByRole('button', { name: 'Novo avatar' }),
    )
    await within(section()).findByRole('option', { name: redAssetFixture.id })
    expect(button('Criar avatar')).toBeDisabled()
    expect(
      within(section()).queryByRole('button', { name: 'Excluir avatar' }),
    ).toBeNull()
    type('Identificador', 'lia')
    type('Nome', 'Lia')
    expect(button('Criar avatar')).toBeDisabled()
    type('Imagem', redAssetFixture.id)
    expect(
      within(section()).getByAltText(`Miniatura de ${redAssetFixture.id}`),
    ).toHaveAttribute('src', redAssetFixture.url)
    expect(button('Criar avatar')).toBeEnabled()
    type('Nome', '')
    expect(button('Criar avatar')).toBeDisabled()
  })

  it('REQ-158: criado com sucesso, consulta a galeria, escolhe o devolvido e mostra "Avatar criado."', async () => {
    let gets = 0
    server.use(
      http.get(avatarsUrl, () => {
        gets += 1
        return HttpResponse.json(gets === 1 ? [] : [liaAvatarFixture])
      }),
    )
    await fillNew('lia', 'Lia')
    fireEvent.click(button('Criar avatar'))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Avatar criado.'),
    )
    expect(
      await within(section()).findByRole('button', {
        name: 'Lia · lia',
        pressed: true,
      }),
    ).toBeInTheDocument()
    expect(button('Salvar avatar')).toBeInTheDocument()
    expect(button('Excluir avatar')).toBeInTheDocument()
  })

  it.each([
    [
      'test-avatar-a',
      'Identificador',
      'Já existe um avatar com este identificador.',
    ],
    ['lia-2', 'Nome', 'Informe o nome.'],
  ])(
    'REQ-158: erro de campos (%s) mostra o texto no campo e mantém o digitado',
    async (id, label, text) => {
      await fillNew(id, 'Lia')
      fireEvent.click(button('Criar avatar'))
      await waitFor(() => expect(section()).toHaveTextContent(text))
      expect(field(label)).toHaveAccessibleDescription(text)
      expect(field('Identificador')).toHaveValue(id)
      expect(field('Nome')).toHaveValue('Lia')
    },
  )

  it('REQ-158: salvar com outro identificador manda o PUT na rota antiga e mostra "Avatar salvo."', async () => {
    let path = ''
    server.use(
      http.put(`${avatarsUrl}/:avatarId`, ({ params }) => {
        path = String(params.avatarId)
        return HttpResponse.json(liaAvatarFixture)
      }),
    )
    renderSection()
    fireEvent.click(
      await within(section()).findByRole('button', {
        name: 'Avatar B · test-avatar-b',
      }),
    )
    expect(field('Identificador')).toHaveValue('test-avatar-b')
    expect(field('Nome')).toHaveValue('Avatar B')
    expect(button('Salvar avatar')).toBeDisabled() // sem imagem
    await within(section()).findByRole('option', { name: redAssetFixture.id })
    type('Imagem', redAssetFixture.id)
    type('Identificador', 'lia')
    fireEvent.click(button('Salvar avatar'))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Avatar salvo.'),
    )
    expect(path).toBe('test-avatar-b')
  })

  it('REQ-158: CONTENT_IN_USE ao renomear mostra a message', async () => {
    server.use(
      http.get(avatarsUrl, () =>
        HttpResponse.json([{ ...liaAvatarFixture, id: 'test-avatar-a' }]),
      ),
    )
    renderSection()
    fireEvent.click(
      await within(section()).findByRole('button', {
        name: 'Lia · test-avatar-a',
      }),
    )
    await within(section()).findByAltText(`Miniatura de ${redAssetFixture.id}`)
    type('Identificador', 'outro')
    fireEvent.click(button('Salvar avatar'))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'Este conteúdo é usado por algum save e não pode ser apagado.',
      ),
    )
    expect(field('Identificador')).toHaveValue('outro')
  })
})

describe('REQ-158: excluir', () => {
  async function openDelete() {
    renderSection()
    fireEvent.click(
      await within(section()).findByRole('button', {
        name: 'Avatar B · test-avatar-b',
      }),
    )
    fireEvent.click(button('Excluir avatar'))
    return screen.getByRole('dialog', { name: 'Excluir “Avatar B”?' })
  }

  it('REQ-158: o diálogo mostra o texto; "Cancelar" fecha sem excluir', async () => {
    const dialog = await openDelete()
    expect(dialog).toHaveTextContent(
      'O avatar sai da galeria do novo jogo. Não dá para desfazer.',
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(field('Nome')).toHaveValue('Avatar B')
  })

  it('REQ-158: confirmado, fecha o formulário, consulta a galeria e mostra "Avatar excluído."', async () => {
    let gets = 0
    server.use(
      http.get(avatarsUrl, () => {
        gets += 1
        return HttpResponse.json(
          gets === 1
            ? [
                {
                  id: 'test-avatar-b',
                  name: 'Avatar B',
                  assetId: null,
                  imageUrl: null,
                },
              ]
            : [],
        )
      }),
    )
    const dialog = await openDelete()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Avatar excluído.'),
    )
    expect(within(section()).queryByLabelText('Nome')).toBeNull()
    await waitFor(() => expect(gets).toBe(2))
  })

  it('REQ-158: AVATAR_NOT_FOUND mostra a message', async () => {
    server.use(
      http.delete(`${avatarsUrl}/:avatarId`, () =>
        HttpResponse.json(avatarNotFoundFixture, { status: 404 }),
      ),
    )
    const dialog = await openDelete()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Avatar não encontrado.'),
    )
    expect(gallery()).toBeInTheDocument()
  })
})
