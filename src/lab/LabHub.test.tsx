import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Routes } from 'react-router-dom'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { labRoute } from './labRoute'

const server = setupServer()
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

function openHub(assets = () => HttpResponse.error(), url = '/lab') {
  server.use(
    http.get('*/health', () =>
      HttpResponse.json({ status: 'ok', contractVersion: '1.51' }),
    ),
    http.get('*/lab/content/collections', () =>
      HttpResponse.json([
        {
          id: 'a',
          name: 'A',
          description: '',
          publishedCount: 2,
          draftCount: 5,
        },
        {
          id: 'b',
          name: 'B',
          description: '',
          publishedCount: 3,
          draftCount: 1,
        },
      ]),
    ),
    http.get('*/lab/content/assets', assets),
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>{labRoute}</Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('REQ-179: soma as coleções inteiras e distingue erro de um total zero', async () => {
  openHub()
  expect(screen.getByText('Carregando imagens…')).toBeVisible()
  expect(await screen.findByText('1.51')).toBeVisible()
  const indicators = screen.getByRole('region', { name: 'Biblioteca' })
  expect(await within(indicators).findByText('11')).toBeVisible()
  expect(within(indicators).getByText('5')).toBeVisible()
  expect(within(indicators).getByText('6')).toBeVisible()
  expect(within(indicators).getByText('2')).toBeVisible()
  expect(
    await within(indicators).findByText(
      'Não foi possível consultar as imagens.',
    ),
  ).toBeVisible()
  expect(within(indicators).queryByText('0')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Linha do tempo' })).toBeVisible()
  expect(screen.getByText('Modais de efeitos e habilidades')).toBeVisible()
})

it('REQ-179: menu modal isola a página, devolve o foco e oferece os destinos', () => {
  openHub()
  const trigger = screen.getByRole('button', { name: 'Menu do laboratório' })
  trigger.focus()
  fireEvent.click(trigger)
  const dialog = screen.getByRole('dialog', { name: 'Menu do laboratório' })
  const close = within(dialog).getByRole('button', { name: 'Fechar' })
  expect(close).toHaveFocus()
  expect(trigger.closest('[inert]')).not.toBeNull()
  for (const [name, path] of [
    ['Configurações', '/lab/configuracoes'],
    ['Editor de conteúdo', '/lab/editor'],
    ['Doação', '/lab/ferramentas/doacao'],
  ] as const) {
    expect(within(dialog).getByRole('link', { name })).toHaveAttribute(
      'href',
      path,
    )
  }
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(dialog).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
})

it('REQ-179: mostra zero quando a lista de imagens chega vazia e agrupa a linha do tempo por tópico', async () => {
  openHub(() => HttpResponse.json([]), '/lab?aba=componentes')
  const indicators = screen.getByRole('region', { name: 'Biblioteca' })
  expect(await within(indicators).findByText('0')).toBeVisible()
  const timeline = screen.getByRole('region', { name: 'Linha do tempo' })
  const dates = Array.from(
    timeline.querySelectorAll('time'),
    (date) => date.dateTime,
  )
  expect(dates).toEqual([...dates].sort())
  const totalEntries = within(timeline).getAllByRole('article').length
  fireEvent.change(within(timeline).getByLabelText('Tópico'), {
    target: { value: 'FEAT-37' },
  })
  const topicEntries = within(timeline).getAllByRole('article')
  expect(topicEntries.length).toBeLessThan(totalEntries)
  for (const article of topicEntries)
    expect(article).toHaveTextContent('FEAT-37')
  expect(
    within(timeline).getByText('Modais de efeitos e habilidades'),
  ).toBeVisible()
})
