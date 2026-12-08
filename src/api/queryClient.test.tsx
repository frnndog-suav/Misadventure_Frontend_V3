import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { handlers } from '../mocks/handlers'
import {
  partyCreatedFixture,
  partyGrantedCardFixture,
} from '../mocks/partyFixtures'
import { useCollections } from './catalog'
import { useEditorCollections, useUpdateCollection } from './editor'
import { useHealth } from './health'
import { useLabGrant } from './labGrant'
import { partiesKey, useParties, useParty } from './parties'
import { createQueryClient } from './queryClient'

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

function setup() {
  const client = createQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

describe('REQ-216: requisições sem excesso', () => {
  it('REQ-216: o cliente não refaz consulta ao focar a janela nem ao remontar um dado estável', () => {
    const defaults = createQueryClient().getDefaultOptions().queries
    expect(defaults?.refetchOnWindowFocus).toBe(false)
    expect(defaults?.staleTime).toBe(Infinity)
  })

  it('REQ-216: remontar o catálogo usa o cache, sem novo GET', async () => {
    let calls = 0
    server.use(
      http.get('*/catalog/collections', () => {
        calls++
        return HttpResponse.json([])
      }),
    )
    const { wrapper } = setup()
    const first = renderHook(() => useCollections(), { wrapper })
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    first.unmount()
    const second = renderHook(() => useCollections(), { wrapper })
    expect(second.result.current.isSuccess).toBe(true)
    expect(calls).toBe(1)
  })

  it('REQ-216: dados que mudam sozinhos (saúde, grupos, grupo) seguem frescos ao remontar', () => {
    const { client, wrapper } = setup()
    renderHook(() => useHealth(), { wrapper })
    renderHook(() => useParties(), { wrapper })
    renderHook(() => useParty('p1'), { wrapper })
    const staleTimes = client
      .getQueryCache()
      .getAll()
      .map((query) => query.observers[0]?.options.staleTime)
    expect(staleTimes).toEqual([0, 0, 0])
  })

  it('REQ-216: salvar no editor marca o catálogo como desatualizado', async () => {
    const { client, wrapper } = setup()
    const catalog = renderHook(() => useCollections(), { wrapper })
    await waitFor(() => expect(catalog.result.current.isSuccess).toBe(true))
    catalog.unmount()
    const editor = renderHook(
      () => ({
        list: useEditorCollections(),
        update: useUpdateCollection(),
      }),
      { wrapper },
    )
    await waitFor(() => expect(editor.result.current.list.isSuccess).toBe(true))
    const first = editor.result.current.list.data![0]!
    act(() =>
      editor.result.current.update.mutate({
        collectionId: first.id,
        patch: { name: first.name },
      }),
    )
    await waitFor(() =>
      expect(
        client.getQueryState(['catalog', 'collections'])?.isInvalidated,
      ).toBe(true),
    )
  })

  it('REQ-216: a doação grava o Party devolvido no cache, sem novo GET do grupo', async () => {
    let partyGets = 0
    server.use(
      http.get('*/parties/:partyId', () => {
        partyGets++
        return HttpResponse.json(partyCreatedFixture)
      }),
      http.post('*/lab/parties/:partyId/members/:memberId/grants', () =>
        HttpResponse.json(partyGrantedCardFixture),
      ),
    )
    const { client, wrapper } = setup()
    const view = renderHook(
      () => ({
        party: useParty(partyCreatedFixture.id),
        grant: useLabGrant(),
      }),
      { wrapper },
    )
    await waitFor(() => expect(view.result.current.party.isSuccess).toBe(true))
    expect(partyGets).toBe(1)
    client.setQueryData(partiesKey, [])
    act(() =>
      view.result.current.grant.mutate({
        partyId: partyCreatedFixture.id,
        memberId: partyCreatedFixture.members[0].id,
        grant: { type: 'card', cardId: 'fixture.healing-potion', quantity: 2 },
      }),
    )
    await waitFor(() => expect(view.result.current.grant.isSuccess).toBe(true))
    expect(view.result.current.party.data).toEqual(partyGrantedCardFixture)
    expect(partyGets).toBe(1)
    expect(client.getQueryState(partiesKey)?.isInvalidated).toBe(true)
  })
})
