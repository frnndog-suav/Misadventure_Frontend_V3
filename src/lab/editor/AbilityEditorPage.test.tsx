import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { handlers } from '../../mocks/handlers'
import { AbilityEditorPage } from './AbilityEditorPage'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

it('REQ-347: a lista de erros da página de habilidade usa os nomes em pt-BR', async () => {
  server.use(
    http.post('*/lab/content/abilities', () =>
      HttpResponse.json(
        {
          error: {
            code: 'CONTENT_INVALID',
            message: 'Conteúdo inválido.',
            details: {
              fields: [
                {
                  path: 'effects.0.activation.0.target',
                  message: 'Formato inválido.',
                },
              ],
            },
          },
        },
        { status: 400 },
      ),
    ),
  )
  const router = createMemoryRouter([
    { path: '/', element: <AbilityEditorPage id="nova" /> },
  ])
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  fireEvent.click(screen.getByRole('button', { name: /^Salvar/ }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Efeito 1 › Ativação 1 › Alvo — Formato inválido.',
  )
})
