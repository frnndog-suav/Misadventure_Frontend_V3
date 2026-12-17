import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render as baseRender, screen, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import type { ReactElement } from 'react'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { EquipmentCard as EquipmentCardData } from '../../api/catalog'
import { bladeOfDuskFixture } from '../../mocks/catalogFixtures'
import { handlers } from '../../mocks/handlers'
import { EquipmentCard } from './EquipmentCard'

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

/** O refino mostra o nome dos materiais (consulta ao catálogo, D-48). */
function render(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return baseRender(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  )
}

if (bladeOfDuskFixture.type !== 'equipment') throw new Error('fixture')
const blade: EquipmentCardData = bladeOfDuskFixture

/** A fixture real sem os campos opcionais (flavor, refino, encantamento…). */
const minimal: EquipmentCardData = {
  ...blade,
  flavorText: null,
  modifiers: [{ modifier: 'attack', value: 3 }],
  blocksShield: false,
  refinement: null,
  enchantment: null,
}

const full: EquipmentCardData = {
  ...blade,
  id: 'test.full',
  name: 'Montante do Rei',
  flavorText: 'Pesa como uma coroa.',
  rarity: 'legendary',
  tags: ['Espada', 'Pesada'],
  modifiers: [
    { modifier: 'attack', value: 12 },
    { modifier: 'celerity', value: -2 },
  ],
  peakRequirement: 5,
  classRestriction: ['warrior', 'monk'],
  blocksShield: true,
  abilities: [
    { name: 'Golpe Real', text: 'Uma vez por combate, ataque duas vezes.' },
  ],
  effects: [
    {
      trigger: null,
      cost: [],
      activation: [],
      duration: { kind: 'immediate' },
      text: '−10% de Celeridade.',
      mark: 'debuff',
    },
  ],
  refinement: {
    maxLevel: 5,
    materials: [{ cardId: 'fixture.iron-ore', quantity: 2 }],
  },
  enchantment: { slots: [{ kind: 'element', minRefinement: 0 }] },
  priceMultiplier: 1.2,
}

describe('EquipmentCard', () => {
  it('REQ-10: mostra nome, categoria do slot, etiquetas, raridade, modificador principal e preço (fixture)', () => {
    render(<EquipmentCard card={blade} />)
    const card = screen.getByRole('article', { name: 'Lâmina do Crepúsculo' })
    expect(within(card).getByText('Arma')).toBeVisible()
    expect(within(card).getByText('espada')).toBeVisible()
    expect(within(card).getByText('duas mãos')).toBeVisible()
    expect(within(card).getByText('Rara')).toBeVisible()
    const mods = within(card).getByRole('list', { name: 'Modificadores' })
    const modItems = within(mods).getAllByRole('listitem')
    expect(modItems).toHaveLength(2)
    expect(modItems[0]).toHaveTextContent('+3 Ataque (principal)')
    expect(within(mods).getByText('Ataque')).toHaveClass('term')
    expect(within(card).getByText('Preço ×1')).toBeVisible()
  })

  it('REQ-10: campos opcionais ausentes não aparecem', () => {
    render(<EquipmentCard card={minimal} />)
    expect(screen.queryByText(/Pico/)).toBeNull()
    expect(
      screen.queryByText('Não pode ser usado junto com um escudo.'),
    ).toBeNull()
    expect(screen.queryByRole('region', { name: 'Refino' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Habilidades' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Efeitos' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Classes' })).toBeNull()
    expect(screen.queryByText('Encantamento')).toBeNull()
    expect(screen.queryByText(/Nenhum|—/)).toBeNull()
  })

  it('REQ-48: scavengeTool mostra "Coletada com"; com null, nada', () => {
    const { unmount } = render(
      <EquipmentCard card={{ ...minimal, scavengeTool: 'pickaxe' }} />,
    )
    expect(screen.getByText('Coletada com: pickaxe')).toBeVisible()
    unmount()
    render(<EquipmentCard card={minimal} />)
    expect(screen.queryByText(/Coletada com/)).toBeNull()
  })

  it('REQ-10: carta completa mostra todos os campos na ordem recebida', () => {
    render(<EquipmentCard card={full} />)
    const mods = screen.getByRole('list', { name: 'Modificadores' })
    expect(
      within(mods)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['+12 Ataque (principal)', '−2 Celeridade'])
    expect(screen.getByText('Preço ×1,2')).toBeVisible()
    expect(screen.getByText('Pico 5')).toBeVisible()
    const classes = screen.getByRole('list', { name: 'Classes' })
    expect(
      within(classes)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Guerreiro', 'Monge'])
    expect(
      screen.getByText('Não pode ser usado junto com um escudo.'),
    ).toBeVisible()
    expect(screen.getByText('Golpe Real')).toBeVisible()
    expect(
      screen.getByText('Uma vez por combate, ataque duas vezes.'),
    ).toBeVisible()
    expect(screen.getByText('Debuff: −10% de Celeridade.')).toBeVisible()
    expect(screen.getByText('Até +5')).toBeVisible()
    expect(screen.getByText('Pesa como uma coroa.')).toBeVisible()
    expect(screen.getByText('Pesada')).toBeVisible()
  })
})
