import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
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
import { handlers } from '../mocks/handlers'
import {
  coverBackgroundFixture,
  mapBackgroundsFixture,
  preferencesDefaultFixture,
  preferencesUploadedFixture,
  uploadedMapBackgroundFixture,
} from '../mocks/preferencesFixtures'
import { ApiError } from './http'
import {
  useMapBackgrounds,
  usePlayerPreferences,
  useSetMapBackground,
  useUploadMapBackground,
} from './preferences'

const server = setupServer(...handlers)

beforeAll(async () => {
  // Como em newGame.test: o `fetch` do Node precisa do `FormData`/`File` dele.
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
function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('REQ-209: preferências e fundos do mapa (FEAT-39)', () => {
  it('REQ-209: sem escolha, a preferência traz a URL da capa mais recente', async () => {
    const { result } = renderHook(() => usePlayerPreferences(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(preferencesDefaultFixture)
  })

  it('REQ-209: sem capas, mapBackgroundUrl null é aceito (o frontend usa o próprio)', async () => {
    server.use(
      http.get('*/player/preferences', () =>
        HttpResponse.json({ mapBackgroundId: null, mapBackgroundUrl: null }),
      ),
    )
    const { result } = renderHook(() => usePlayerPreferences(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.mapBackgroundUrl).toBeNull()
  })

  it('REQ-209: a lista traz as capas na ordem recebida', async () => {
    const { result } = renderHook(() => useMapBackgrounds(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(mapBackgroundsFixture)
  })

  it('REQ-209: resposta fora do contrato vira erro, não exceção para a tela', async () => {
    server.use(
      http.get('*/player/preferences', () =>
        HttpResponse.json({ mapBackgroundId: 3 }),
      ),
    )
    const { result } = renderHook(() => usePlayerPreferences(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('REQ-209: escolher uma imagem envia o id e guarda a resposta no cache', async () => {
    queryClient.setQueryData(
      ['player', 'preferences'],
      preferencesDefaultFixture,
    )
    const { result } = renderHook(() => useSetMapBackground(), { wrapper })
    await act(() => result.current.mutateAsync(uploadedMapBackgroundFixture.id))
    expect(queryClient.getQueryData(['player', 'preferences'])).toEqual(
      preferencesUploadedFixture,
    )
  })

  it('REQ-209: voltar ao padrão envia null', async () => {
    queryClient.setQueryData(
      ['player', 'preferences'],
      preferencesUploadedFixture,
    )
    const { result } = renderHook(() => useSetMapBackground(), { wrapper })
    await act(() => result.current.mutateAsync(null))
    expect(queryClient.getQueryData(['player', 'preferences'])).toEqual(
      preferencesDefaultFixture,
    )
  })

  it('REQ-209: PREFERENCES_INVALID chega como ApiError com a message', async () => {
    const { result } = renderHook(() => useSetMapBackground(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync('nope').catch(() => undefined)
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiError)
    expect(result.current.error?.message).toBe('Preferências inválidas.')
  })

  it('REQ-209: o envio entra no fim da lista em cache', async () => {
    queryClient.setQueryData(
      ['player', 'map-backgrounds'],
      [coverBackgroundFixture],
    )
    const { result } = renderHook(() => useUploadMapBackground(), { wrapper })
    await act(() =>
      result.current.mutateAsync(
        new File(['x'], 'fundo.png', { type: 'image/png' }),
      ),
    )
    expect(queryClient.getQueryData(['player', 'map-backgrounds'])).toEqual([
      coverBackgroundFixture,
      uploadedMapBackgroundFixture,
    ])
  })

  it('REQ-209: arquivo inválido e arquivo grande chegam com a mensagem do backend', async () => {
    const { result } = renderHook(() => useUploadMapBackground(), { wrapper })
    await act(async () => {
      await result.current
        .mutateAsync(new File(['x'], 'fake.png'))
        .catch(() => undefined)
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe(
      'Envie uma imagem PNG, JPEG ou WebP.',
    )
    await act(async () => {
      await result.current
        .mutateAsync(new File(['x'], 'big.png'))
        .catch(() => undefined)
    })
    await waitFor(() =>
      expect(result.current.error?.message).toBe('A imagem passa de 2 MB.'),
    )
  })
})
