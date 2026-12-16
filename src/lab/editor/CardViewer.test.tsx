import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { EditorCollection } from '../../api/editor'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { fixtureEditorListFixture } from '../../mocks/editorFixtures'
import { LabToastContext } from '../useLabToast'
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
  coverAssetId: null,
  coverImageUrl: null,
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
  it.each(['carta', 'inimigo'])(
    'REQ-254 / REQ-256: ao trocar de %s, remove todos os ícones do inimigo anterior',
    (troca) => {
      const card = howlingWolvesFixture
      const enemy = card.enemies[0]!
      const dragon: typeof enemy = {
        ...enemy,
        name: 'Dragão',
        enemyTypes: ['draconic', 'draconic', 'draconic'],
      }
      const enemies = troca === 'carta' ? [dragon] : [dragon, enemy]
      const viewer = (current: typeof card) => (
        <CardViewer
          collection={collection}
          card={{ ...entry, card: current }}
        />
      )
      const view = render(viewer({ ...card, enemies }), { wrapper })
      expect(screen.getAllByText('🐲')).toHaveLength(3)
      if (troca === 'carta') view.rerender(viewer(card))
      else
        fireEvent.click(screen.getByRole('button', { name: 'Próximo inimigo' }))

      const row = screen.getByLabelText(`Inimigo: ${enemy.name}`)
      expect(within(row).queryAllByText('🐲')).toHaveLength(0)
    },
  )

  it('REQ-254 / REQ-243: as setas trocam o inimigo e só a carta abre informações', () => {
    const onInfo = vi.fn()
    const enemy = howlingWolvesFixture.enemies[0]!
    const card = {
      ...howlingWolvesFixture,
      enemies: [enemy, { ...enemy, name: 'Segundo' }],
    }
    render(
      <CardViewer
        collection={collection}
        card={{ ...entry, card }}
        onInfo={onInfo}
      />,
      { wrapper },
    )
    fireEvent.click(screen.getByText('▶'))
    expect(screen.getByLabelText('Inimigo: Segundo')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Inimigo anterior' }))
    expect(screen.getByLabelText(`Inimigo: ${enemy.name}`)).toBeInTheDocument()
    expect(onInfo).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText(`Inimigo: ${enemy.name}`))
    expect(onInfo).toHaveBeenCalledTimes(1)
  })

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

  it('REQ-234: o painel da coleção tem "Copiar id", que copia o id', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const notify = vi.fn()
    render(
      <LabToastContext.Provider value={notify}>
        <CardViewer collection={collection} card={null} />
      </LabToastContext.Provider>,
      { wrapper },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Copiar id' }))
    expect(writeText).toHaveBeenCalledWith('fixture')
    await Promise.resolve()
    expect(notify).toHaveBeenCalledWith({
      variant: 'success',
      message: 'Id copiado.',
    })
    vi.unstubAllGlobals()
  })

  it('REQ-167: sem coleção, "Escolha uma coleção."', () => {
    render(<CardViewer collection={null} card={null} />, { wrapper })
    expect(screen.getByText('Escolha uma coleção.')).toBeVisible()
  })

  it('REQ-167 e REQ-176: mostra a carta, a situação e o identificador sem link de edição', () => {
    render(<CardViewer collection={collection} card={entry} />, { wrapper })
    expect(document.querySelector('article.ma-card-root')).not.toBeNull()
    expect(
      screen.getByText(entry.status === 'draft' ? 'Rascunho' : 'Publicada'),
    ).toBeVisible()
    expect(screen.getByText(entry.card.id)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Editar carta' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Editar coleção' })).toBeNull()
  })

  it('REQ-221: sem "Dados completos"; o id e a situação ficam logo abaixo do frame', () => {
    render(<CardViewer collection={collection} card={entry} />, { wrapper })
    expect(screen.queryByText('Dados completos')).toBeNull()
    expect(document.querySelector('article.game-card')).toBeNull()
    const frameGroup = document.querySelector('article.ma-card-root')
      ?.parentElement as HTMLElement
    const id = frameGroup.nextElementSibling
    expect(id).toHaveTextContent(entry.card.id)
    expect(id?.nextElementSibling).toHaveTextContent(
      entry.status === 'draft' ? 'Rascunho' : 'Publicada',
    )
  })
})
