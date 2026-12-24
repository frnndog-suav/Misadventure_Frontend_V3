import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { CombatEventCard as CombatEventCardData } from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { FramedCard } from './FramedCard'

const [wolf] = howlingWolvesFixture.enemies
if (wolf === undefined) throw new Error('fixture')

const trio: CombatEventCardData = {
  ...howlingWolvesFixture,
  flavorText: 'A névoa fecha a trilha.',
  noEscape: true,
  enemies: [
    wolf,
    { ...wolf, name: 'Bruxa do Mangue', vigor: 4 },
    { ...wolf, name: 'Corvo Velho' },
  ],
}
const duo: CombatEventCardData = {
  ...trio,
  enemies: trio.enemies.slice(0, 2),
}

function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const body = () => screen.getByRole('region', { name: 'Texto da carta' })
const visibleEnemy = () =>
  within(body()).getByRole('group', { name: /^Inimigo \d+ de \d+:/ })
const rows = () => screen.getAllByRole('list', { name: /^Inimigo:/ })

describe('carrossel de inimigos na carta de combate', () => {
  it('REQ-254: com 2+ inimigos, mostra só o primeiro bloco e a fileira de ícones dele', () => {
    renderWithClient(<FramedCard card={trio} />)
    expect(visibleEnemy()).toHaveAccessibleName('Inimigo 1 de 3: Lobo Cinzento')
    expect(
      within(body()).getAllByRole('list', { name: /^Modificadores:/ }),
    ).toHaveLength(1)
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveAccessibleName('Inimigo: Lobo Cinzento')
  })

  it('REQ-254: título, ambientação, "Sem fuga" e desfechos ficam fixos ao girar', () => {
    renderWithClient(<FramedCard card={trio} />)
    fireEvent.click(screen.getByRole('button', { name: 'Próximo inimigo' }))
    expect(
      within(body()).getByText('A névoa fecha a trilha.'),
    ).toBeInTheDocument()
    expect(within(body()).getByText('Sem fuga')).toBeInTheDocument()
    expect(
      within(body()).getByRole('group', { name: 'Coisa boa' }),
    ).toBeInTheDocument()
    expect(
      within(body()).getByRole('group', { name: 'Coisa ruim' }),
    ).toBeInTheDocument()
  })

  it('REQ-254: "Próximo inimigo" avança e volta ao primeiro depois do último', () => {
    renderWithClient(<FramedCard card={trio} />)
    const next = screen.getByRole('button', { name: 'Próximo inimigo' })
    fireEvent.click(next)
    expect(visibleEnemy()).toHaveAccessibleName(
      'Inimigo 2 de 3: Bruxa do Mangue',
    )
    expect(rows()[0]).toHaveAccessibleName('Inimigo: Bruxa do Mangue')
    fireEvent.click(next)
    expect(visibleEnemy()).toHaveAccessibleName('Inimigo 3 de 3: Corvo Velho')
    fireEvent.click(next)
    expect(visibleEnemy()).toHaveAccessibleName('Inimigo 1 de 3: Lobo Cinzento')
  })

  it('REQ-254: "Inimigo anterior" no primeiro vai ao último', () => {
    renderWithClient(<FramedCard card={trio} />)
    fireEvent.click(screen.getByRole('button', { name: 'Inimigo anterior' }))
    expect(visibleEnemy()).toHaveAccessibleName('Inimigo 3 de 3: Corvo Velho')
    expect(rows()[0]).toHaveAccessibleName('Inimigo: Corvo Velho')
  })

  it('REQ-254: as setas são botões nativos (teclado com Enter e Espaço; e2e cobre)', () => {
    renderWithClient(<FramedCard card={duo} />)
    for (const name of ['Próximo inimigo', 'Inimigo anterior'])
      expect(screen.getByRole('button', { name }).tagName).toBe('BUTTON')
  })

  it('REQ-254: as setas têm tooltip com o mesmo texto', async () => {
    renderWithClient(<FramedCard card={duo} />)
    fireEvent.focus(screen.getByRole('button', { name: 'Próximo inimigo' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Próximo inimigo',
    )
  })

  it('REQ-254: com 1 inimigo, não há setas e o bloco segue o REQ-252', () => {
    renderWithClient(
      <FramedCard card={{ ...howlingWolvesFixture, enemies: [wolf] }} />,
    )
    expect(screen.queryByRole('button', { name: 'Próximo inimigo' })).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Inimigo anterior' }),
    ).toBeNull()
    expect(
      within(body()).getByRole('group', { name: 'Lobo Cinzento' }),
    ).toBeInTheDocument()
  })

  it('REQ-312: dois inimigos iguais são dois itens do carrossel, "#1" e "#2", sem "2×"', () => {
    renderWithClient(<FramedCard card={howlingWolvesFixture} />)
    expect(visibleEnemy()).toHaveAccessibleName('Inimigo 1 de 2: Lobo Cinzento')
    expect(
      within(body()).getByRole('heading', { name: '#1 Lobo Cinzento' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Próximo inimigo' }))
    expect(
      within(body()).getByRole('heading', { name: '#2 Lobo Cinzento' }),
    ).toBeInTheDocument()
    expect(body()).not.toHaveTextContent('2×')
  })
})
