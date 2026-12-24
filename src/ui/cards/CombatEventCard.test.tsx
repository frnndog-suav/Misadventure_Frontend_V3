import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type {
  CombatEventCard as CombatEventCardData,
  Enemy,
} from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CombatEventCard } from './CombatEventCard'

if (howlingWolvesFixture.type !== 'combatEvent') throw new Error('fixture')
const wolves: CombatEventCardData = howlingWolvesFixture
const wolf: Enemy = wolves.enemies[0]

/** Parágrafo pelo texto inteiro: o rótulo é um termo destacado (REQ-257). */
const line = (text: string) => (_: string, el: Element | null) =>
  el?.tagName === 'P' && el.textContent === text

const boss: Enemy = {
  name: 'Lich Ancestral',
  flavorText: 'Seus olhos ardem.',
  enemyTypes: ['undead', 'spirit'],
  creature: 'Lich',
  enemyCategory: 'boss',
  element: 'dark',
  health: 40,
  modifiers: {
    attack: 9,
    defense: 6,
    accuracy: 5,
    evasion: 2,
    celerity: 3,
    piercing: 4,
    reflection: 1,
  },
  vigor: 12,
  abilities: [{ name: 'Drenar', text: 'Rouba 3 de Vida.' }],
  behavior: 'support',
}

describe('CombatEventCard', () => {
  it('REQ-13 e REQ-312: mostra título, coisa boa, coisa ruim e um bloco por inimigo (fixture)', () => {
    render(<CombatEventCard card={wolves} />)
    const card = screen.getByRole('article', { name: 'Lobos Uivantes' })
    expect(within(card).getByText('Coisa boa')).toBeVisible()
    expect(
      within(card).getByText('Os lobos fogem e deixam peles para trás.'),
    ).toBeVisible()
    expect(within(card).getByText('Coisa ruim')).toBeVisible()
    expect(
      within(card).getByText('A matilha fere o grupo antes de recuar.'),
    ).toBeVisible()
    expect(
      within(card).getByText('Uivos ecoam entre as árvores.'),
    ).toBeVisible()
    expect(within(card).queryByText('Sem fuga')).toBeNull()

    const blocks = within(card).getAllByRole('region', {
      name: 'Lobo Cinzento',
    })
    expect(blocks).toHaveLength(2)
    const enemy = blocks[0]!
    expect(within(enemy).getByText(line('Tipo: Fera'))).toBeVisible()
    expect(within(enemy).getByText(line('Criatura: Lobo'))).toBeVisible()
    expect(within(enemy).getByText(line('Categoria: Comum'))).toBeVisible()
    expect(within(enemy).getByText('Vida 6')).toBeVisible()
    expect(
      within(enemy).getByText(line('Comportamento: Agressivo')),
    ).toBeVisible()
    const mods = within(enemy).getByRole('list', { name: 'Modificadores' })
    expect(within(mods).getAllByRole('listitem')).toHaveLength(7)
    expect(within(mods).getAllByRole('listitem')[0]).toHaveTextContent(
      /^2 Ataque/,
    )
    // campos ausentes não aparecem
    expect(within(enemy).queryByText(/Elemento|Vigor/)).toBeNull()
    expect(
      within(enemy).queryByRole('list', { name: 'Habilidades' }),
    ).toBeNull()
    expect(within(card).queryByText(/Nenhum|—/)).toBeNull()
  })

  it('REQ-13: inimigo completo com contagem, elemento, Vigor e habilidades', () => {
    render(
      <CombatEventCard
        card={{ ...wolves, noEscape: true, enemies: [wolf, boss] }}
      />,
    )
    expect(screen.getByText('Sem fuga')).toBeVisible()
    const enemy = screen.getByRole('region', { name: 'Lich Ancestral' })
    expect(within(enemy).getByText('Seus olhos ardem.')).toBeVisible()
    expect(
      within(enemy).getByText(line('Tipos: Morto-vivo, Espírito')),
    ).toBeVisible()
    expect(within(enemy).getByText(line('Categoria: Chefe'))).toBeVisible()
    expect(within(enemy).getByText(line('Elemento: Obscuro'))).toBeVisible()
    expect(within(enemy).getByText('Vida 40')).toBeVisible()
    expect(within(enemy).getByText(line('Vigor 12'))).toBeVisible()
    expect(within(enemy).getByText('Drenar')).toBeVisible()
    expect(within(enemy).getByText('Rouba 3 de Vida.')).toBeVisible()
    expect(
      within(enemy).getByText(line('Comportamento: Suporte')),
    ).toBeVisible()
  })

  it('REQ-262: Comportamento logo depois de Elemento, antes de Vida', () => {
    render(<CombatEventCard card={{ ...wolves, enemies: [boss] }} />)
    const enemy = screen.getByRole('region', { name: 'Lich Ancestral' })
    const text = enemy.textContent ?? ''
    const element = text.indexOf('Elemento')
    const behavior = text.indexOf('Comportamento')
    expect(element).toBeGreaterThan(-1)
    expect(behavior).toBeGreaterThan(element)
    expect(behavior).toBeLessThan(text.indexOf('Vida 40'))
  })

  it('REQ-280: o tipo tem rótulo e o Vigor vem logo depois da Vida', () => {
    render(<CombatEventCard card={{ ...wolves, enemies: [boss] }} />)
    const enemy = screen.getByRole('region', { name: 'Lich Ancestral' })
    expect(within(enemy).queryByRole('list', { name: 'Tipos' })).toBeNull()
    const life = within(enemy).getByText('Vida 40')
    expect(life.nextElementSibling).toHaveTextContent(/^Vigor 12$/)
  })

  it.each([
    ['aggressive', 'Agressivo', /menor Defesa.*maior Poder/],
    ['defensive', 'Defensivo', /atacou por último.*Contínuas/],
    ['support', 'Suporte', /aliado ferido.*Agressivo/],
    ['hunter', 'Caçador', /menor vida atual.*maior Poder/],
  ] as const)(
    'REQ-280: o comportamento %s tem destaque e tooltip',
    async (behavior, label, text) => {
      render(
        <CombatEventCard
          card={{ ...wolves, enemies: [{ ...boss, behavior }] }}
        />,
      )
      const value = screen.getByText(label, { selector: '.term' })
      fireEvent.focus(value)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(text)
    },
  )

  it('REQ-257: rótulos do inimigo e o limiar de fuga têm o destaque do glossário', () => {
    render(
      <CombatEventCard
        card={{ ...wolves, escapeThreshold: 5, enemies: [boss] }}
      />,
    )
    const terms = Array.from(document.querySelectorAll('.term')).map(
      (el) => el.textContent,
    )
    for (const name of [
      'Limiar de fuga',
      'Criatura',
      'Categoria',
      'Elemento',
      'Vigor',
      'Comportamento',
    ])
      expect(terms).toContain(name)
  })
})

describe('REQ-255: CombatEventCard com desfecho vazio', () => {
  it('REQ-255: coisa ruim vazia não mostra o título nem "Desfecho executável sem passos"', () => {
    render(
      <CombatEventCard
        card={{ ...wolves, badOutcome: { text: '', steps: [] } }}
      />,
    )
    const card = screen.getByRole('article', { name: 'Lobos Uivantes' })
    expect(within(card).getByText('Coisa boa')).toBeVisible()
    expect(within(card).queryByText('Coisa ruim')).toBeNull()
    expect(
      within(card).queryByText('Desfecho executável sem passos'),
    ).toBeNull()
  })

  it('REQ-255: coisa boa vazia some e a ruim continua', () => {
    render(<CombatEventCard card={{ ...wolves, goodOutcome: { text: '' } }} />)
    const card = screen.getByRole('article', { name: 'Lobos Uivantes' })
    expect(within(card).queryByText('Coisa boa')).toBeNull()
    expect(within(card).getByText('Coisa ruim')).toBeVisible()
  })
})
