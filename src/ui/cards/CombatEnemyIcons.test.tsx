import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { CombatEventCard as CombatEventCardData } from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CardFrame } from '../CardFrame'
import css from '../CardFrame.css?raw'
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
  it('REQ-257: um inimigo — vida, um ícone por tipo, comportamento e elemento, nessa ordem', () => {
    renderWithClient(<FramedCard card={witch} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(row).toHaveAccessibleName('Inimigo: Bruxa do Mangue')
    expect(
      within(row!)
        .getAllByRole('img')
        .map((icon) => icon.getAttribute('aria-label')),
    ).toEqual([
      'Vida: 58',
      'Tipo: Humanoide',
      'Tipo: Morto-vivo',
      'Comportamento: Caçador',
      'Elemento: Fogo',
    ])
  })

  it('REQ-257: a fileira fica na linha do nome do inimigo, fora do cabeçalho', () => {
    const { container } = renderWithClient(<FramedCard card={witch} />)
    const enemy = screen.getByRole('group', { name: 'Bruxa do Mangue' })
    const header = enemy.querySelector('.combat-enemy__header')
    expect(header).not.toBeNull()
    expect(
      within(header as HTMLElement).getByRole('heading', {
        name: 'Bruxa do Mangue',
      }),
    ).toBeInTheDocument()
    expect(
      within(header as HTMLElement).getByRole('list', {
        name: 'Inimigo: Bruxa do Mangue',
      }),
    ).toBeInTheDocument()
    expect(container.querySelector('.ma-header-box .ma-enemy-row')).toBeNull()
  })

  it('REQ-252: só a base da vida mostra número', () => {
    renderWithClient(<FramedCard card={witch} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    const bases = within(row!)
      .getAllByRole('img')
      .map((icon) => icon.querySelector('.ma-enemy-icon__base')?.textContent)
    expect(bases).toEqual(['58', '', '', '', ''])
  })

  it('REQ-252: sem elemento, o ícone de elemento não aparece', () => {
    renderWithClient(<FramedCard card={howlingWolvesFixture} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(
      within(row!)
        .getAllByRole('img')
        .map((icon) => icon.getAttribute('aria-label')),
    ).toEqual(['Vida: 6', 'Tipo: Fera', 'Comportamento: Agressivo'])
  })

  it('REQ-252/REQ-254: vários inimigos — a fileira do inimigo visível, com o nome no início do texto', () => {
    renderWithClient(<FramedCard card={mixed} />)
    const [first] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(
      within(first!).getByRole('img', { name: 'Comportamento: Caçador' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Próximo inimigo' }))
    const rows = screen.getAllByRole('list', { name: /^Inimigo:/ })
    expect(rows).toHaveLength(1)
    expect(
      within(rows[0]!).getByRole('img', { name: 'Vida: 6' }),
    ).toBeInTheDocument()
  })

  it('REQ-252: o tooltip mostra o mesmo texto do nome acessível', async () => {
    renderWithClient(<FramedCard card={witch} />)
    fireEvent.focus(screen.getByRole('img', { name: 'Comportamento: Caçador' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Comportamento: Caçador',
    )
  })

  it('REQ-252: emojis provisórios do guia de ícones', () => {
    renderWithClient(<FramedCard card={witch} />)
    expect(
      screen.getByRole('img', { name: 'Tipo: Humanoide' }),
    ).toHaveTextContent('👤')
    expect(screen.getByRole('img', { name: 'Vida: 58' })).toHaveTextContent(
      '❤️',
    )
    expect(
      screen.getByRole('img', { name: 'Comportamento: Caçador' }),
    ).toHaveTextContent('🎯🏹')
    expect(
      screen.getByRole('img', { name: 'Elemento: Fogo' }),
    ).toHaveTextContent('🔥')
  })

  it('REQ-252: no modo compacto, os ícones não aparecem', () => {
    renderWithClient(<CardFrame {...cardFace(witch)} compact />)
    expect(screen.queryByRole('list', { name: /^Inimigo:/ })).toBeNull()
  })

  it('REQ-256: glifo composto — principal no centro e o segundo símbolo como selo', () => {
    renderWithClient(<FramedCard card={witch} />)
    const hunter = screen.getByRole('img', { name: 'Comportamento: Caçador' })
    expect(hunter.querySelector('.ma-enemy-icon__main')).toHaveTextContent('🎯')
    expect(hunter.querySelector('.ma-enemy-icon__seal')).toHaveTextContent('🏹')
  })

  it('REQ-256: glifo simples não tem selo', () => {
    renderWithClient(<FramedCard card={witch} />)
    const fire = screen.getByRole('img', { name: 'Elemento: Fogo' })
    expect(fire.querySelector('.ma-enemy-icon__main')).toHaveTextContent('🔥')
    expect(fire.querySelector('.ma-enemy-icon__seal')).toBeNull()
  })

  it('REQ-256: todos os encaixes da fileira têm um único símbolo principal', () => {
    renderWithClient(<FramedCard card={witch} />)
    const [row] = screen.getAllByRole('list', { name: /^Inimigo:/ })
    for (const icon of within(row!).getAllByRole('img')) {
      expect(icon.querySelectorAll('.ma-enemy-icon__main')).toHaveLength(1)
    }
  })

  it('REQ-256: CSS — encaixe quadrado fixo, selo no canto, título com largura mínima e fileira que quebra', () => {
    const rule = (selector: string) => {
      const start = css.indexOf(`\n${selector} {`)
      return start < 0 ? '' : css.slice(start, css.indexOf('}', start))
    }
    expect(rule('.ma-enemy-icon__glyph')).toMatch(/aspect-ratio:\s*1/)
    expect(rule('.ma-enemy-icon__seal')).toMatch(/position:\s*absolute/)
    expect(rule('.ma-enemy-icon__seal')).toMatch(/bottom:/)
    expect(rule('.ma-enemy-icon__seal')).toMatch(/right:/)
    expect(rule('.ma-enemy-row')).toMatch(/flex-wrap:\s*wrap/)
    expect(rule('.ma-enemy-row')).toMatch(/justify-content:\s*flex-end/)
    expect(rule('.ma-header-top .ma-marquee')).toMatch(/min-inline-size:/)
  })
})
