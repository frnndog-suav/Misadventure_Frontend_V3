import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  arrowsFixture,
  howlingWolvesFixture,
  warPonyFixture,
  shortSwordFixture,
  strengthBasicFixture,
  whisperingGroveFixture,
} from '../../mocks/catalogFixtures'
import { DetailCard } from './DetailCard'

function target() {
  return screen.getByRole('group', { name: 'Bosque Sussurrante' })
}

describe('DetailCard', () => {
  it('REQ-300: na mão, o atributo básico sem imagem própria mantém a arte padrão e dispensa o ícone lateral; o detalhe o mantém', () => {
    render(<DetailCard framed inHand card={strengthBasicFixture} />)
    const card = screen.getByRole('group', { name: 'Força' })
    expect(card.querySelector('.ma-standard-art__icon')).not.toBeNull()
    expect(card.querySelector('.ma-attribute-icon')).toBeNull()
    fireEvent.contextMenu(card)
    const dialog = screen.getByRole('dialog', { name: 'Detalhe: Força' })
    expect(dialog.querySelector('.ma-attribute-icon')).not.toBeNull()
  })

  it('REQ-300: na mão, o atributo com imagem própria e o que não é básico mantêm o ícone lateral', () => {
    for (const card of [
      { ...strengthBasicFixture, imageUrl: '/assets/forca.png' },
      { ...strengthBasicFixture, attributeKind: 'synergy' as const },
    ]) {
      const { unmount } = render(<DetailCard framed inHand card={card} />)
      expect(
        screen.getByRole('group').querySelector('.ma-attribute-icon'),
      ).not.toBeNull()
      unmount()
    }
  })

  it('REQ-03 e REQ-244: explica os valores de mercado no popover da carta', () => {
    render(<DetailCard framed card={arrowsFixture} />)
    fireEvent.click(screen.getByRole('group', { name: 'Flechas' }))
    const dialog = screen.getByRole('dialog', { name: 'Informações: Flechas' })
    expect(dialog).toHaveTextContent('Preço ×1')
    expect(dialog).toHaveTextContent('Preço de estoque 3')
    expect(dialog).toHaveTextContent('Lote de 10')

    const info = within(dialog)
    const price = info.getByText('Preço')
    expect(price).toHaveClass('term')
    fireEvent.mouseEnter(price)
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'preço base da raridade',
    )
    fireEvent.mouseLeave(price)
    expect(screen.queryByRole('tooltip')).toBeNull()

    const stockPrice = info.getByText('Preço de estoque')
    fireEvent.focus(stockPrice)
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent('em ouro por lote')
    expect(tooltip.parentElement).toBe(document.body)
    expect(stockPrice).toHaveAttribute('aria-describedby', tooltip.id)
    fireEvent.keyDown(stockPrice, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(dialog).toBeVisible()

    fireEvent.focus(info.getByText('Lote'))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Quantidade de cópias',
    )
  })

  it('REQ-244: agrupa as habilidades e mantém o tooltip de modificador fora do detalhe', () => {
    if (shortSwordFixture.type !== 'equipment')
      throw new Error('Equipamento esperado')
    render(
      <DetailCard
        framed
        card={{
          ...shortSwordFixture,
          refinement: null,
          enchantment: null,
          abilities: [
            { name: 'Golpe', text: 'Faz um corte.' },
            { name: 'Guarda', text: 'Assume posição defensiva.' },
          ],
        }}
      />,
    )
    fireEvent.click(screen.getByRole('group', { name: 'Espada Curta' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Informações: Espada Curta',
    })
    const info = within(dialog)
    expect(info.getByText('Comum')).toBeVisible()
    expect(dialog.querySelector('.game-card-art')).toBeNull()
    expect(info.getByRole('region', { name: 'Golpe' })).toHaveTextContent(
      'Faz um corte.',
    )
    expect(info.getByRole('region', { name: 'Guarda' })).toHaveTextContent(
      'Assume posição defensiva.',
    )
    fireEvent.focus(info.getByText('Ataque'))
    expect(screen.getByRole('tooltip').parentElement).toBe(document.body)
  })

  it('REQ-257: habilidade do inimigo em ficha termo | valor, com os termos do glossário', () => {
    if (
      warPonyFixture.type !== 'mount' ||
      howlingWolvesFixture.type !== 'combatEvent'
    )
      throw new Error('fixture')
    const [base] = warPonyFixture.abilities
    const [wolf] = howlingWolvesFixture.enemies
    if (base === undefined || !('id' in base) || wolf === undefined)
      throw new Error('fixture')
    render(
      <DetailCard
        framed
        card={{
          ...howlingWolvesFixture,
          escapeThreshold: 5,
          enemies: [
            {
              ...wolf,
              element: 'electric',
              abilities: [
                {
                  ...base,
                  name: 'Bicada Estática',
                  text: 'Poder +4 contra um oponente.',
                  power: 4,
                  element: 'electric',
                  target: 'opponent',
                  timing: 'combat',
                  cooldown: 1,
                },
              ],
            },
          ],
        }}
      />,
    )
    fireEvent.click(screen.getByRole('group', { name: 'Lobos Uivantes' }))
    const dialog = screen.getByRole('dialog', {
      name: 'Informações: Lobos Uivantes',
    })
    const ability = within(dialog).getByRole('region', {
      name: 'Bicada Estática',
    })
    expect(
      within(ability).getByRole('heading', { name: 'Bicada Estática' }),
    ).toBeVisible()
    expect(ability).toHaveTextContent('Poder +4 contra um oponente.')
    const rows = within(ability)
      .getAllByRole('row')
      .map((row) => [
        within(row).getByRole('rowheader').textContent,
        within(row).getByRole('cell').textContent,
      ])
    expect(rows).toEqual([
      ['Vigor', expect.any(String)],
      ['Poder', '4'],
      ['Forma', 'Direcionada'],
      ['Momento de uso', 'Em combate'],
      ['Recarga', '1'],
      ['Usos por turno', '1'],
      ['Alvo', 'Oponente'],
      ['Elemento', 'Elétrico'],
    ])
    for (const header of within(ability).getAllByRole('rowheader'))
      expect(header.querySelector('.term')).not.toBeNull()
    fireEvent.focus(within(ability).getByText('Usos por turno'))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Quantas vezes a habilidade pode ser usada',
    )
  })

  it('REQ-129: clique direito abre o modal com a carta e impede o menu do navegador', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    expect(fireEvent.contextMenu(target())).toBe(false)
    const dialog = screen.getByRole('dialog', {
      name: 'Detalhe: Bosque Sussurrante',
    })
    expect(dialog).toBeVisible()
  })

  it('REQ-129: Shift+F10 e a tecla de menu abrem o modal; Esc fecha', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    target().focus()
    fireEvent.keyDown(target(), { key: 'F10', shiftKey: true })
    expect(screen.getByRole('dialog')).toBeVisible()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(target()).toHaveFocus()
    fireEvent.keyDown(target(), { key: 'ContextMenu' })
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('REQ-129: "Fechar" fecha e devolve o foco à carta', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    target().focus()
    fireEvent.contextMenu(target())
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(target()).toHaveFocus()
  })

  it('REQ-138: o detalhe é o modal de tela inteira (no body, fora da mesa), com a carta e "Fechar"', () => {
    const { container } = render(<DetailCard card={whisperingGroveFixture} />)
    fireEvent.contextMenu(target())
    const dialog = screen.getByRole('dialog', {
      name: 'Detalhe: Bosque Sussurrante',
    })
    expect(container.contains(dialog)).toBe(false)
    expect(dialog.closest('.overlay-backdrop')).not.toBeNull()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByRole('article')).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toHaveFocus()
  })
})
