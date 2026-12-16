import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { CombatEventCard as CombatEventCardData } from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CardFrame } from '../CardFrame'
import { cardFace } from './cardFace'
import { FramedCard } from './FramedCard'

const [wolf] = howlingWolvesFixture.enemies
if (wolf === undefined) throw new Error('fixture')

const witch: CombatEventCardData = {
  ...howlingWolvesFixture,
  enemies: [
    {
      ...wolf,
      name: 'Bruxa do Mangue',
      count: 1,
      health: 58,
      enemyTypes: ['humanoid', 'undead'],
      behavior: 'hunter',
      element: 'fire',
    },
  ],
}
const mixed: CombatEventCardData = {
  ...witch,
  enemies: [...witch.enemies, wolf],
}

function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('ícones de inimigo no canto da carta de combate', () => {
  it('REQ-252: um inimigo — um ícone por tipo, vida, comportamento e elemento, nessa ordem', () => {
    renderWithClient(<FramedCard card={witch} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(row).toHaveAccessibleName('Inimigo: Bruxa do Mangue')
    expect(
      within(row!)
        .getAllByRole('img')
        .map((icon) => icon.getAttribute('aria-label')),
    ).toEqual(['Humanoide', 'Morto-vivo', 'Vida 58', 'Caçador', 'Fogo'])
  })

  it('REQ-252: só a base da vida mostra número', () => {
    renderWithClient(<FramedCard card={witch} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    const bases = within(row!)
      .getAllByRole('img')
      .map((icon) => icon.querySelector('.ma-enemy-icon__base')?.textContent)
    expect(bases).toEqual(['', '', '58', '', ''])
  })

  it('REQ-252: sem elemento, o ícone de elemento não aparece', () => {
    renderWithClient(<FramedCard card={howlingWolvesFixture} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(
      within(row!)
        .getAllByRole('img')
        .map((icon) => icon.getAttribute('aria-label')),
    ).toEqual(['Fera', 'Vida 6', 'Agressivo'])
  })

  it('REQ-252/REQ-254: vários inimigos — a fileira do inimigo visível, com o nome no início do texto', () => {
    renderWithClient(<FramedCard card={mixed} />)
    const [first] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(
      within(first!).getByRole('img', { name: 'Bruxa do Mangue: Caçador' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Próximo inimigo' }))
    const rows = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(rows).toHaveLength(1)
    expect(
      within(rows[0]!).getByRole('img', { name: 'Lobo Cinzento: Vida 6' }),
    ).toBeInTheDocument()
  })

  it('REQ-252: o tooltip mostra o mesmo texto do nome acessível', async () => {
    renderWithClient(<FramedCard card={witch} />)
    fireEvent.focus(screen.getByRole('img', { name: 'Caçador' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Caçador')
  })

  it('REQ-252: emojis provisórios do guia de ícones', () => {
    renderWithClient(<FramedCard card={witch} />)
    expect(screen.getByRole('img', { name: 'Humanoide' })).toHaveTextContent(
      '👤',
    )
    expect(screen.getByRole('img', { name: 'Vida 58' })).toHaveTextContent('❤️')
    expect(screen.getByRole('img', { name: 'Caçador' })).toHaveTextContent(
      '🎯🏹',
    )
    expect(screen.getByRole('img', { name: 'Fogo' })).toHaveTextContent('🔥')
  })

  it('REQ-252: no modo compacto, os ícones não aparecem', () => {
    renderWithClient(<CardFrame {...cardFace(witch)} compact />)
    expect(screen.queryByRole('list', { name: /^Inimigo:/ })).toBeNull()
  })
})
