import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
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
import { MapStage } from './MapStage'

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

let queryClient: QueryClient
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

function renderStage() {
  return render(
    <QueryClientProvider client={queryClient}>
      <MapStage>
        <p>peças</p>
      </MapStage>
    </QueryClientProvider>,
  )
}

const backdrop = () => document.querySelector('[data-map-backdrop]')
const stage = () => document.querySelector<HTMLElement>('[data-map-stage]')

function reduceMotion(reduced: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: reduced && query.includes('reduce'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList,
  )
}

describe('REQ-209: fundo do mapa', () => {
  it('REQ-209: o fundo usa a mapBackgroundUrl pronta do backend, decorativo, e as peças ficam à frente', async () => {
    renderStage()
    expect(screen.getByText('peças')).toBeVisible()
    await waitFor(() =>
      expect(backdrop()?.querySelector('img')).toHaveAttribute(
        'src',
        '/test-assets/cover-costa-velha.webp',
      ),
    )
    expect(backdrop()).toHaveAttribute('aria-hidden', 'true')
    expect(backdrop()?.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('REQ-209: sem mapBackgroundUrl, sem imagem remota: vale a imagem padrão do frontend', async () => {
    server.use(
      http.get('*/player/preferences', () =>
        HttpResponse.json({ mapBackgroundId: null, mapBackgroundUrl: null }),
      ),
    )
    renderStage()
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    expect(backdrop()).not.toBeNull()
    expect(backdrop()?.querySelector('img')).toBeNull()
  })

  it('REQ-209: preferências com erro: o mapa continua, com a imagem padrão', async () => {
    server.use(http.get('*/player/preferences', () => HttpResponse.error()))
    renderStage()
    await waitFor(() => expect(queryClient.isFetching()).toBe(0))
    expect(screen.getByText('peças')).toBeVisible()
    expect(backdrop()?.querySelector('img')).toBeNull()
  })

  it('REQ-209: imagem que não carrega volta à padrão', async () => {
    renderStage()
    const img = await waitFor(() => {
      const found = backdrop()?.querySelector('img')
      expect(found).toBeTruthy()
      return found as HTMLImageElement
    })
    fireEvent.error(img)
    expect(backdrop()?.querySelector('img')).toBeNull()
  })

  it('REQ-209: mover o cursor desloca o fundo (paralaxe) e sair do mapa volta ao centro', () => {
    reduceMotion(false)
    renderStage()
    const element = stage()!
    element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    fireEvent.pointerMove(element, { clientX: 200, clientY: 0 })
    expect(element.style.getPropertyValue('--parallax-x')).toBe('1')
    expect(element.style.getPropertyValue('--parallax-y')).toBe('-1')
    fireEvent.pointerLeave(element)
    expect(element.style.getPropertyValue('--parallax-x')).toBe('0')
    expect(element.style.getPropertyValue('--parallax-y')).toBe('0')
  })

  it('REQ-209: com movimento reduzido não há paralaxe', () => {
    reduceMotion(true)
    renderStage()
    const element = stage()!
    element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
    fireEvent.pointerMove(element, { clientX: 200, clientY: 0 })
    expect(element.style.getPropertyValue('--parallax-x')).toBe('')
  })
})
