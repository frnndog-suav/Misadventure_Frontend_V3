import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fixtureCardsFixture } from '../../mocks/catalogFixtures'
import { DiscardViewer } from './DiscardViewer'
import { Playmat } from './Playmat'
import { techniquePartyFixture } from '../../mocks/techniqueFixtures'

const cards = new Map(fixtureCardsFixture.map((card) => [card.id, card]))
const player = techniquePartyFixture.members[0]!.player

function open(pile = player.attributeDiscardPile!, onClose = vi.fn()) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DiscardViewer pile={pile} cards={cards} onClose={onClose} />
    </QueryClientProvider>,
  )
  return onClose
}

describe('REQ-349: consulta do descarte', () => {
  it('REQ-349: mostra cada cópia, da mais antiga à mais recente, com a última no centro', () => {
    open()
    const items = within(
      screen.getByRole('list', { name: /^Cartas do descarte/ }),
    ).getAllByRole('listitem')
    expect(items).toHaveLength(6)
    expect(items.at(-1)).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText(/6 de 6$/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Próxima carta' })).toBeDisabled()
  })

  it('REQ-349: as setas do teclado e os botões andam uma carta por vez', () => {
    open()
    fireEvent.keyDown(screen.getByRole('list', { name: /^Cartas do/ }), {
      key: 'ArrowLeft',
    })
    expect(screen.getByText(/5 de 6$/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Próxima carta' }))
    expect(screen.getByText(/6 de 6$/)).toBeVisible()
  })

  it('REQ-349: o descarte vazio avisa e não cria cartas', () => {
    open([])
    expect(screen.getByText('A pilha de descarte está vazia.')).toBeVisible()
    expect(screen.queryByRole('listitem')).toBeNull()
  })

  it('REQ-349: sem a lista do backend, a pilha não é botão; o deck nunca é', () => {
    const onOpen = vi.fn()
    const { rerender } = render(<Playmat player={player} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<Playmat player={player} onOpenDiscard={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Descarte: 6 cartas' }))
    expect(onOpen).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
