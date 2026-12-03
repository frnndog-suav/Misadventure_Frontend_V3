import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { EditorCollection } from '../../api/editor'
import { fixtureEditorListFixture } from '../../mocks/editorFixtures'
import { CardViewer } from './CardViewer'

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

const collection: EditorCollection = {
  id: 'fixture',
  name: 'Coleção de teste',
  description: 'Uma descrição.',
  publishedCount: 3,
  draftCount: 2,
  tags: [],
  cardCounts: {
    zone: 1,
    attribute: 2,
    equipment: 0,
    item: 0,
    randomEvent: 0,
    combatEvent: 0,
    zoneQuest: 0,
    dimension: 0,
    mount: 0,
  },
  rarityCounts: { common: 4, uncommon: 1, rare: 0, epic: 0, legendary: 0 },
}

const entry = fixtureEditorListFixture[0]!

describe('CardViewer', () => {
  it('REQ-167: sem carta, mostra a coleção: nome, identificador, descrição, publicadas/rascunhos, contagens e "Editar coleção"', () => {
    render(<CardViewer collection={collection} card={null} />, { wrapper })
    expect(
      screen.getByRole('heading', { name: 'Coleção de teste' }),
    ).toBeVisible()
    expect(screen.getByText('fixture')).toBeVisible()
    expect(screen.getByText('Uma descrição.')).toBeVisible()
    expect(screen.getByText('3 publicadas · 2 rascunhos')).toBeVisible()
    expect(
      within(screen.getByRole('list', { name: 'Por tipo' })).getByText(
        'Atributo: 2',
      ),
    ).toBeVisible()
    expect(
      within(screen.getByRole('list', { name: 'Por raridade' })).getByText(
        'Comum: 4',
      ),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Editar coleção' }),
    ).toHaveAttribute('href', '/lab/editor/colecoes/fixture')
  })

  it('REQ-167: sem coleção, "Escolha uma coleção."', () => {
    render(<CardViewer collection={null} card={null} />, { wrapper })
    expect(screen.getByText('Escolha uma coleção.')).toBeVisible()
  })

  it('REQ-167: com carta, mostra a carta do catálogo, a situação, o identificador e "Editar carta"', () => {
    render(<CardViewer collection={collection} card={entry} />, { wrapper })
    expect(document.querySelector('article.game-card')).not.toBeNull()
    expect(
      screen.getByText(entry.status === 'draft' ? 'Rascunho' : 'Publicada'),
    ).toBeVisible()
    expect(screen.getByText(entry.card.id)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Editar carta' })).toHaveAttribute(
      'href',
      `/lab/editor/colecoes/fixture/cartas/${encodeURIComponent(entry.card.id)}`,
    )
    expect(screen.queryByRole('link', { name: 'Editar coleção' })).toBeNull()
  })
})
