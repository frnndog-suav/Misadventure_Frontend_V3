import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { Card } from '../../api/catalog'
import { healingPotionFixture as potion } from '../../mocks/catalogFixtures'
import { partyEffectsReadyFixture } from '../../mocks/effectFixtures'
import { InventorySlots } from './InventorySlots'

const host = partyEffectsReadyFixture.members[0]!
const cards = new Map<string, Card>([[potion.id, potion]])

function slots(usable: boolean) {
  const { container } = render(
    <InventorySlots
      entries={[{ cardId: potion.id, quantity: 2 }]}
      capacity={4}
      cards={cards}
      interactions={
        usable
          ? {
              host,
              cards,
              pending: false,
              onActivate: vi.fn(),
              onUseAbility: vi.fn(),
            }
          : null
      }
      label="Itens"
    />,
  )
  const list = screen.getByRole('list', { name: 'Itens' })
  return {
    container,
    item: within(list).getByRole('listitem'),
    frame: container.querySelector('.inventory-grid__frame')!,
  }
}

it('REQ-355: os slots vazios vão até a capacidade recebida e a quantidade aparece no ocupado', () => {
  const { container, frame } = slots(false)
  expect(container.querySelectorAll('.inventory-grid__empty')).toHaveLength(3)
  expect(frame).toHaveAttribute('data-quantity', '2')
})

it('REQ-355: item que pode ser usado fica marcado e a dica traz o nome e o efeito', () => {
  const { item, frame } = slots(true)
  expect(item).toHaveAttribute('data-interaction')
  fireEvent.mouseEnter(frame, { clientX: 10, clientY: 10 })
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent(potion.name)
  const [effect] = 'effects' in potion ? potion.effects : []
  expect(within(tip).getByText(effect!.text)).toHaveClass(
    'inventory-tip__effect',
  )
})

it('REQ-355: item sem uso agora mostra só o nome', () => {
  const { item, frame } = slots(false)
  expect(item).not.toHaveAttribute('data-interaction')
  fireEvent.mouseEnter(frame, { clientX: 10, clientY: 10 })
  expect(screen.getByRole('tooltip')).toHaveTextContent(
    new RegExp(`^2× ${potion.name}$`),
  )
})
