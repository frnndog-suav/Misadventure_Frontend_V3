import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { ApiError } from '../api/http'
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
