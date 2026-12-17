import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import type { PlayerState } from '../../api/parties'
import {
  oakShieldFixture,
  shortSwordFixture,
} from '../../mocks/catalogFixtures'
import { partyCreatedFixture } from '../../mocks/partyFixtures'
import { EquipmentViewer } from './EquipmentViewer'

const sword = {
  ...shortSwordFixture,
  imageUrl: 'http://localhost:8080/assets/sword',
  abilities: [{ name: 'Corte', text: 'Golpe rápido.' }],
} as Card

const cards = new Map<string, Card>([
  [sword.id, sword],
  [oakShieldFixture.id, oakShieldFixture],
])

function player(equipment: Partial<PlayerState['equipment']> = {}) {
  const base = partyCreatedFixture.members[0]!.player
  return { ...base, equipment: { ...base.equipment, ...equipment } }
}

describe('REQ-207: equipamentos em uso', () => {
  it('REQ-207: mostra os 8 espaços na ordem das categorias, vazios quando nada está equipado', () => {
    render(<EquipmentViewer player={player()} cards={cards} />)
    const viewer = screen.getByRole('complementary', {
      name: 'Equipamentos em uso',
    })
    expect(
      within(viewer)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([
      'Cabeça: vazio',
      'Tronco: vazio',
      'Inferior: vazio',
      'Calçado: vazio',
      'Capa: vazio',
      'Arma: vazio',
      'Escudo: vazio',
      'Acessório: vazio',
    ])
  })

  it('REQ-207: o espaço ocupado mostra a arte da carta e o nome no nome acessível', () => {
    const { container } = render(
      <EquipmentViewer
        player={player({ weapon: sword.id, shield: oakShieldFixture.id })}
        cards={cards}
      />,
    )
    expect(
      screen.getByRole('button', { name: 'Arma: Espada Curta' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Escudo: Escudo de Carvalho' }),
    ).toBeInTheDocument()
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      'http://localhost:8080/assets/sword',
    )
  })

  it('REQ-207: o foco abre o resumo com nome, modificadores e habilidades; Esc fecha', () => {
    render(
      <EquipmentViewer player={player({ weapon: sword.id })} cards={cards} />,
    )
    const slot = screen.getByRole('button', { name: 'Arma: Espada Curta' })
    fireEvent.focus(slot)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Espada Curta')
    expect(tip).toHaveTextContent('+2 Ataque')
    expect(tip).toHaveTextContent('Corte: Golpe rápido.')
    fireEvent.keyDown(slot, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-207: espaço vazio não abre resumo', () => {
    render(<EquipmentViewer player={player()} cards={cards} />)
    fireEvent.focus(screen.getByRole('button', { name: 'Arma: vazio' }))
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-207: clique direito ou Shift+F10 abre a carta ampliada com o frame; Esc fecha', () => {
    // A face do equipamento busca o nome dos materiais de refino (REQ-78).
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={client}>
        <EquipmentViewer
          player={player({ weapon: sword.id, shield: oakShieldFixture.id })}
          cards={cards}
        />
      </QueryClientProvider>,
    )
    const weapon = screen.getByRole('button', { name: 'Arma: Espada Curta' })
    fireEvent.contextMenu(weapon)
    const dialog = screen.getByRole('dialog', {
      name: 'Detalhe: Espada Curta',
    })
    expect(dialog.querySelector('.ma-card-root')).not.toBeNull()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()

    const shield = screen.getByRole('button', {
      name: 'Escudo: Escudo de Carvalho',
    })
    fireEvent.keyDown(shield, { key: 'F10', shiftKey: true })
    expect(
      screen.getByRole('dialog', { name: 'Detalhe: Escudo de Carvalho' }),
    ).toBeInTheDocument()
  })
})
