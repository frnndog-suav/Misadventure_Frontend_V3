import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fixtureCollectionFixture,
  fixtureEditorListFixture,
} from '../../mocks/editorFixtures'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CardEnlargement } from './CardEnlargement'
import { CardViewer } from './CardViewer'
import { CardTable } from './CardTable'
import { cardSize, readTableState, tableStorageKey } from './tableLayout'

afterEach(() => localStorage.clear())

// Alguns componentes do catálogo consultam nomes de outras cartas.
function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

// Força (atributo) primeiro, e mais duas da coleção.
const cards = [
  ...fixtureEditorListFixture.filter(
    ({ card }) => card.id === 'fixture.strength-basic',
  ),
  ...fixtureEditorListFixture
    .filter(({ card }) => card.id !== 'fixture.strength-basic')
    .slice(0, 2),
]
const [first, second] = cards.map(({ card }) => card.id)

function renderTable(
  props: Partial<Parameters<typeof CardTable>[0]> = {},
): ReturnType<typeof vi.fn> {
  const onOpen = vi.fn()
  render(
    <CardTable
      collectionId="fixture"
      cards={cards}
      complete
      onOpen={onOpen}
      {...props}
    />,
    { wrapper },
  )
  return onOpen
}

const slotOf = (name: RegExp) =>
  screen.getByRole('button', { name }).parentElement as HTMLElement

describe('CardTable', () => {
  it('REQ-166 e REQ-228: a carta usa o frame compacto, sem título, e mantém o nome acessível', () => {
    renderTable()
    const list = screen.getByRole('list', { name: 'Cartas' })
    expect(list.querySelectorAll('[data-card-id]')).toHaveLength(3)
    const card = screen.getByRole('button', {
      name: 'Força · Atributo · Publicada',
    })
    expect(card).toHaveAttribute('tabindex', '0')
    expect(within(card).queryByRole('heading')).toBeNull()
    expect(card.querySelector('.ma-psx-ornate-border')).not.toBeNull()
    expect(card.querySelector('.ma-header-sub')).toBeNull()
    expect(card.querySelector('.ma-lower-third')).toBeNull()
    expect(card.querySelector('.ma-attribute-icons')).toBeNull()
  })

  it('REQ-166: grade inicial na ordem recebida, e as posições ficam guardadas', () => {
    renderTable()
    const stored = readTableState('fixture')
    expect(stored.positions[first!]).toEqual({ x: 0, y: 0 })
    expect(stored.positions[second!]).toEqual({
      x: cardSize.width + cardSize.gap,
      y: 0,
    })
  })

  it('REQ-166: setas movem a carta focada 8 px (Shift, 40 px) e Enter abre', () => {
    const onOpen = renderTable()
    const card = screen.getByRole('button', { name: /^Força ·/ })
    card.focus()
    const start = readTableState('fixture').positions[card.dataset.cardId!]!
    fireEvent.keyDown(card, { key: 'ArrowRight' })
    fireEvent.keyDown(card, { key: 'ArrowDown' })
    fireEvent.keyDown(card, { key: 'ArrowLeft', shiftKey: true })
    expect(readTableState('fixture').positions[card.dataset.cardId!]).toEqual({
      x: start.x + 8 - 40,
      y: start.y + 8,
    })
    expect(slotOf(/^Força ·/).style.left).toBe(`${start.x - 32}px`)
    fireEvent.keyDown(card, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledWith(card.dataset.cardId)
  })

  it('REQ-166: duplo clique abre a carta', () => {
    const onOpen = renderTable()
    fireEvent.doubleClick(screen.getByRole('button', { name: /^Força ·/ }))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('REQ-176: roda no fundo muda o zoom em 10% mesmo com carta fixada', () => {
    renderTable({ pinnedId: first })
    const viewport = screen.getByTestId('card-table-viewport')
    expect(fireEvent.wheel(viewport, { deltaY: -100 })).toBe(false)
    expect(screen.getByRole('button', { name: '110%' })).toBeVisible()
    fireEvent.wheel(viewport, { deltaY: 100 })
    fireEvent.wheel(viewport, { deltaY: 100 })
    expect(screen.getByRole('button', { name: '90%' })).toBeVisible()
  })

  it('REQ-166: botões de zoom com limites de 25% e 200%, e "{n}%" volta a 100%', () => {
    renderTable()
    const less = screen.getByRole('button', { name: 'Diminuir zoom' })
    for (let i = 0; i < 10; i++) fireEvent.click(less)
    expect(screen.getByRole('button', { name: '25%' })).toBeVisible()
    expect(less).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '25%' }))
    const more = screen.getByRole('button', { name: 'Aumentar zoom' })
    for (let i = 0; i < 12; i++) fireEvent.click(more)
    expect(screen.getByRole('button', { name: '200%' })).toBeVisible()
    expect(more).toBeDisabled()
    expect(readTableState('fixture').zoom).toBe(200)
  })

  it('REQ-166, D-81: o arranjo guardado volta ao reabrir a coleção', () => {
    localStorage.setItem(
      tableStorageKey('fixture'),
      JSON.stringify({
        positions: { [first!]: { x: 300, y: 40 } },
        pan: { x: 5, y: 6 },
        zoom: 70,
      }),
    )
    renderTable()
    expect(slotOf(/^Força ·/).style.left).toBe('300px')
    expect(screen.getByRole('button', { name: '70%' })).toBeVisible()
    expect(screen.getByRole('list', { name: 'Cartas' }).style.transform).toBe(
      'translate(5px, 6px) scale(0.7)',
    )
  })

  it('REQ-166: carta fora do filtro guarda a posição; carta que não existe mais a perde', () => {
    localStorage.setItem(
      tableStorageKey('fixture'),
      JSON.stringify({
        positions: { 'fixture.gone': { x: 1, y: 1 } },
        pan: { x: 0, y: 0 },
        zoom: 100,
      }),
    )
    const { unmount } = render(
      <CardTable
        collectionId="fixture"
        cards={cards.slice(0, 1)}
        complete={false}
        onOpen={vi.fn()}
      />,
      { wrapper },
    )
    expect(readTableState('fixture').positions['fixture.gone']).toEqual({
      x: 1,
      y: 1,
    })
    unmount()
    renderTable()
    expect(readTableState('fixture').positions['fixture.gone']).toBeUndefined()
  })
})

describe('CardTable · visualizador', () => {
  // O jsdom não tem captura de ponteiro.
  beforeEach(() => {
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.hasPointerCapture = vi.fn(() => false)
    Element.prototype.releasePointerCapture = vi.fn()
  })

  it('REQ-167: clique sem arrastar fixa a carta (aria-pressed); fundo e Esc soltam', () => {
    const onPin = vi.fn()
    const { rerender } = render(
      <CardTable
        collectionId="fixture"
        cards={cards}
        complete
        onOpen={vi.fn()}
        pinnedId={null}
        onPin={onPin}
        onPreview={vi.fn()}
      />,
      { wrapper },
    )
    const card = document.querySelector(`[data-card-id="${first}"]`)!
    fireEvent.pointerDown(card, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerUp(card, { button: 0, clientX: 10, clientY: 10 })
    expect(onPin).toHaveBeenLastCalledWith(first)

    rerender(
      <CardTable
        collectionId="fixture"
        cards={cards}
        complete
        onOpen={vi.fn()}
        pinnedId={first!}
        onPin={onPin}
        onPreview={vi.fn()}
      />,
    )
    expect(card).toHaveAttribute('aria-pressed', 'true')
    expect(
      document.querySelector(`[data-card-id="${second}"]`),
    ).toHaveAttribute('aria-pressed', 'false')

    // Arrastar não fixa.
    onPin.mockClear()
    const other = document.querySelector(`[data-card-id="${second}"]`)!
    fireEvent.pointerDown(other, { button: 0, clientX: 10, clientY: 10 })
    fireEvent.pointerMove(other, { clientX: 60, clientY: 60 })
    fireEvent.pointerUp(other, { button: 0, clientX: 60, clientY: 60 })
    expect(onPin).not.toHaveBeenCalled()

    // Clique no fundo solta.
    const viewport = screen.getByTestId('card-table-viewport')
    fireEvent.pointerDown(viewport, { button: 0, clientX: 5, clientY: 5 })
    fireEvent.pointerUp(viewport, { button: 0, clientX: 5, clientY: 5 })
    expect(onPin).toHaveBeenLastCalledWith(null)

    // Esc com foco na mesa solta.
    onPin.mockClear()
    fireEvent.keyDown(card, { key: 'Escape' })
    expect(onPin).toHaveBeenLastCalledWith(null)
  })

  it('REQ-167: ponteiro ou foco na carta mostra a carta; ao sair, volta', () => {
    const onPreview = vi.fn()
    renderTable({ pinnedId: null, onPin: vi.fn(), onPreview })
    const card = document.querySelector(`[data-card-id="${first}"]`)!
    fireEvent.pointerMove(card)
    expect(onPreview).toHaveBeenLastCalledWith(first)
    fireEvent.pointerLeave(card)
    expect(onPreview).toHaveBeenLastCalledWith(null)
    fireEvent.focus(card)
    expect(onPreview).toHaveBeenLastCalledWith(first)
    fireEvent.blur(card)
    expect(onPreview).toHaveBeenLastCalledWith(null)
  })
})

describe('CardTable — ações rápidas', () => {
  it('REQ-238: botão direito abre o menu com as três ações', () => {
    const onOpen = renderTable()
    const card = screen.getByRole('button', { name: /^Força ·/ })
    expect(fireEvent.contextMenu(card)).toBe(false)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Editar carta Força', 'Visualizar arte', 'Ampliar visualização'])
    const action = screen.getByRole('menuitem', { name: 'Editar carta Força' })
    expect(action).toHaveFocus()
    expect(action.querySelector('strong')).toHaveTextContent('Força')
    fireEvent.click(action)
    expect(onOpen).toHaveBeenCalledWith(first)
  })

  it('REQ-197: "Visualizar arte" entrega a carta e o elemento de origem e fecha o menu', () => {
    const onViewArt = vi.fn()
    const onOpen = renderTable({ onViewArt })
    const card = screen.getByRole('button', { name: /^Força ·/ })
    fireEvent.contextMenu(card)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Visualizar arte' }))
    expect(onViewArt).toHaveBeenCalledTimes(1)
    expect(onViewArt.mock.calls[0]![0]).toMatchObject({ id: first })
    expect(onViewArt.mock.calls[0]![1]).toBe(card)
    expect(onOpen).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).toBeNull()
  })
})

describe('CardTable — roda do mouse', () => {
  it.each([null, first])(
    'REQ-243: aplica zoom sobre cartas mesmo com seleção (%s)',
    (pinnedId) => {
      renderTable({ pinnedId })
      const cards = within(screen.getByRole('list', { name: 'Cartas' }))
      const [one, two] = cards.getAllByRole('button')
      expect(fireEvent.wheel(one!, { deltaY: 2 })).toBe(false)
      expect(screen.queryByRole('button', { name: '100%' })).toBeNull()
      expect(fireEvent.wheel(two!, { deltaY: -20 })).toBe(false)
      expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument()
    },
  )
})

function renderViewer(
  card = cards[0]!,
  tableProps: Partial<Parameters<typeof CardTable>[0]> = {},
) {
  function Harness() {
    const [trigger, setTrigger] = useState<HTMLElement | null>(null)
    return (
      <>
        <CardTable
          collectionId="fixture"
          cards={cards}
          complete
          onOpen={vi.fn()}
          {...tableProps}
          overlay={
            trigger !== null && (
              <CardEnlargement
                card={card.card}
                onClose={() => {
                  setTrigger(null)
                  trigger.focus()
                }}
              />
            )
          }
        />
        <CardViewer
          collection={fixtureCollectionFixture}
          card={card}
          onEnlarge={(_, from) => setTrigger(from)}
        />
      </>
    )
  }
  render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>,
    { wrapper },
  )
}

const viewerCard = () =>
  screen.getByRole('group', { name: 'Força, ampliar com o botão direito' })

describe('Visualizador — ampliar a carta', () => {
  it('REQ-238 / REQ-254: troca o inimigo sem fechar a ampliação', () => {
    const enemy = howlingWolvesFixture.enemies[0]!
    const card = {
      ...howlingWolvesFixture,
      enemies: [enemy, { ...enemy, name: 'Dragão' }],
    }
    const onClose = vi.fn()
    render(<CardEnlargement card={card} onClose={onClose} />, { wrapper })
    fireEvent.click(screen.getByText('▶'))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Inimigo: Dragão')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Inimigo anterior' }))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText(`Inimigo: ${enemy.name}`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('article'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('REQ-238: botão direito no visualizador abre a carta completa', () => {
    renderViewer()
    const event = fireEvent.contextMenu(viewerCard())
    expect(event).toBe(false)
    const dialog = screen.getByRole('dialog', {
      name: 'Carta ampliada: Força',
    })
    expect(within(dialog).getByRole('article')).toHaveClass('ma-card-root')
    expect(
      within(dialog).getByRole('button', { name: 'Mostrar somente a arte' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(dialog).toHaveFocus()
  })

  it('REQ-168: Shift+F10 e a tecla de menu na carta focada abrem a ampliação', () => {
    renderViewer()
    const card = viewerCard()
    card.focus()
    fireEvent.keyDown(card, { key: 'F10', shiftKey: true })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    fireEvent.keyDown(card, { key: 'ContextMenu' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('REQ-168: com imageUrl, a arte recebida; com falha, o substituto', () => {
    const entry = cards[0]!
    renderViewer({ ...entry, card: { ...entry.card, imageUrl: '/arte.webp' } })
    fireEvent.contextMenu(viewerCard())
    const dialog = screen.getByRole('dialog')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Mostrar somente a arte' }),
    )
    const img = dialog.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/arte.webp')
    fireEvent.error(img)
    expect(
      screen.getByRole('dialog').querySelector('img')?.getAttribute('src'),
    ).toMatch(/default-card-art/)
  })

  it.each([
    ['Esc', (d: HTMLElement) => fireEvent.keyDown(d, { key: 'Escape' })],
    ['clique', (d: HTMLElement) => fireEvent.click(d)],
    ['botão direito', (d: HTMLElement) => fireEvent.contextMenu(d)],
  ])('REQ-168: %s fecha a ampliação e o foco volta à carta', (_, close) => {
    renderViewer()
    const card = viewerCard()
    fireEvent.contextMenu(card)
    close(screen.getByRole('dialog'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card).toHaveFocus()
  })

  it('REQ-168: Esc que fecha a ampliação não solta a carta fixada', () => {
    const onPin = vi.fn()
    renderViewer(cards[0], { onPin, pinnedId: first })
    fireEvent.contextMenu(viewerCard())
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onPin).not.toHaveBeenCalled()
  })
})
