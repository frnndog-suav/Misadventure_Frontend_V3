import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import {
  createMemoryRouter,
  MemoryRouter,
  Route,
  RouterProvider,
  Routes,
} from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
import { useUnsavedGuard } from './editor/useUnsavedGuard'
import { LabLayout } from './LabLayout'

it('REQ-175: expira cada notificação a partir da conclusão da sua operação', async () => {
  vi.useFakeTimers()
  const client = new QueryClient()
  const cache = client.getMutationCache()
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Routes>
          <Route element={<LabLayout />}>
            <Route index element={<h1>Laboratório</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  async function complete(message: string) {
    await act(async () => {
      await cache
        .build(client, {
          mutationFn: async () => undefined,
          meta: { labToast: { success: message } },
        })
        .execute(undefined)
    })
  }

  try {
    await complete('Configuração salva.')
    act(() => vi.advanceTimersByTime(1000))
    await complete('Padrões restaurados.')
    const region = screen.getByRole('region', {
      name: 'Notificações do laboratório',
    })
    expect(within(region).getAllByRole('status')).toHaveLength(2)
    act(() => vi.advanceTimersByTime(5000))
    expect(within(region).getByRole('status')).toHaveTextContent(
      'Padrões restaurados.',
    )
    act(() => vi.advanceTimersByTime(1000))
    expect(region).not.toBeInTheDocument()
  } finally {
    view.unmount()
    client.clear()
    vi.useRealTimers()
  }
})

it.each([
  [undefined, 'Operação recusada.'],
  ['Operação recusada.', 'Operação recusada.'],
  ['Detalhe do servidor.', 'Operação recusada.Detalhe do servidor.'],
])('REQ-186: apresenta detalhe distinto (%s)', async (detail, expected) => {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LabLayout />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const error = new ApiError('TEST_ERROR', 'Operação recusada.', detail)
  await act(async () => {
    await expect(
      client
        .getMutationCache()
        .build(client, {
          mutationFn: async () => {
            throw error
          },
          meta: { labToast: { success: 'Operação concluída.' } },
        })
        .execute(undefined),
    ).rejects.toBe(error)
  })
  expect(screen.getByRole('alert').textContent).toBe(expected)
  client.clear()
})

it('REQ-229: o detalhe do toast lista cada campo com o nome em pt-BR e a mensagem', async () => {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LabLayout />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const error = new ApiError('CONTENT_INVALID', 'Conteúdo inválido.', {
    fields: [
      { path: 'refinement.materials.0.cardId', message: 'Carta inexistente.' },
      { path: 'name', message: 'Informe o nome.' },
    ],
  })
  await act(async () => {
    await expect(
      client
        .getMutationCache()
        .build(client, {
          mutationFn: async () => {
            throw error
          },
          meta: { labToast: { success: 'Operação concluída.' } },
        })
        .execute(undefined),
    ).rejects.toBe(error)
  })
  const alert = screen.getByRole('alert')
  expect(alert).toHaveTextContent(
    'Refino › Material 1 › Carta: Carta inexistente.',
  )
  expect(alert).toHaveTextContent('Nome: Informe o nome.')
  expect(alert).not.toHaveTextContent('refinement.materials')
  client.clear()
})

function UnsavedPage() {
  const { dialog } = useUnsavedGuard(true, 'desta carta')
  return (
    <>
      <h1>Editando</h1>
      {dialog}
    </>
  )
}

function renderLabAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <h1>Tela inicial</h1> },
      {
        path: '/lab',
        element: <LabLayout />,
        children: [
          { index: true, element: <h1>Laboratório</h1> },
          { path: 'editando', element: <UnsavedPage /> },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

it('REQ-211: "Voltar ao início" no cabeçalho leva à tela inicial', async () => {
  renderLabAt('/lab')
  fireEvent.click(screen.getByRole('link', { name: 'Voltar ao início' }))
  expect(
    await screen.findByRole('heading', { name: 'Tela inicial' }),
  ).toBeVisible()
})

it('REQ-211: com alterações não salvas pede confirmação antes de voltar', async () => {
  renderLabAt('/lab/editando')
  fireEvent.click(screen.getByRole('link', { name: 'Voltar ao início' }))
  const dialog = await screen.findByRole('dialog', {
    name: 'Descartar alterações?',
  })
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Continuar editando' }),
  )
  expect(screen.getByRole('heading', { name: 'Editando' })).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'Voltar ao início' }))
  fireEvent.click(
    within(
      await screen.findByRole('dialog', { name: 'Descartar alterações?' }),
    ).getByRole('button', { name: 'Descartar' }),
  )
  expect(
    await screen.findByRole('heading', { name: 'Tela inicial' }),
  ).toBeVisible()
})
