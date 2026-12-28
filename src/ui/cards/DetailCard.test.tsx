import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  arrowsFixture,
  executableEventFixture,
  howlingWolvesFixture,
  warPonyFixture,
  shortSwordFixture,
  strengthBasicFixture,
  whisperingGroveFixture,
} from '../../mocks/catalogFixtures'
import { CardInfoPopover } from './CardInfoPopover'
import { DetailCard } from './DetailCard'
import { DetailEventCard } from './DetailEventCard'

function target() {
  return screen.getByRole('group', { name: 'Bosque Sussurrante' })
}

describe('DetailCard', () => {
  it('REQ-306: na mão e no detalhe, o atributo básico sem imagem própria mostra o ícone uma vez só, no centro da arte', () => {
    render(<DetailCard framed card={strengthBasicFixture} />)
    const card = screen.getByRole('group', { name: 'Força' })
    expect(card.querySelector('.ma-standard-art__icon')).not.toBeNull()
    expect(card.querySelector('.ma-attribute-icon')).toBeNull()
    fireEvent.contextMenu(card)
    const dialog = screen.getByRole('dialog', { name: 'Detalhe: Força' })
    expect(dialog.querySelectorAll('.ma-standard-art__icon')).toHaveLength(1)
    expect(dialog.querySelector('.ma-attribute-icon')).toBeNull()
  })

  it('REQ-300: na mão, o atributo com imagem própria e o que não é básico mantêm o ícone lateral', () => {
    for (const card of [
      { ...strengthBasicFixture, imageUrl: '/assets/forca.png' },
      { ...strengthBasicFixture, attributeKind: 'synergy' as const },
    ]) {
      const { unmount } = render(<DetailCard framed card={card} />)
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
      // Na partida a habilidade é oculta (REQ-338); nas coleções, não.
      <CardInfoPopover
        anchor={{ current: null }}
        onClose={() => {}}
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

describe('REQ-306: detalhe em tamanho grande', () => {
  afterEach(() => vi.unstubAllGlobals())

  function openDetail(name: string) {
    const card = screen.getByRole('group', { name })
    card.focus()
    fireEvent.contextMenu(card)
    return {
      card,
      dialog: screen.getByRole('dialog', { name: `Detalhe: ${name}` }),
    }
  }
  function press(element: Element) {
    fireEvent.pointerDown(element)
    fireEvent.click(element)
  }

  it('REQ-306: só a carta na moldura do Editor, sem título nem barra; fora dela, "Fechar" e as informações', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    const { dialog } = openDetail('Bosque Sussurrante')
    expect(dialog.querySelector('.ma-card-root')).not.toBeNull()
    expect(dialog.querySelector('.overlay-modal__header')).toBeNull()
    expect(within(dialog).queryByText(/^Detalhe:/)).toBeNull()
    const frame = within(dialog).getByRole('article')
    for (const name of ['Fechar', 'Ver informações da carta'])
      expect(frame.contains(within(dialog).getByRole('button', { name }))).toBe(
        false,
      )
  })

  it('REQ-306: a escala é a maior que cabe na janela e acompanha o redimensionamento', () => {
    vi.stubGlobal('innerWidth', 1280)
    vi.stubGlobal('innerHeight', 720)
    render(<DetailCard card={whisperingGroveFixture} />)
    const { dialog } = openDetail('Bosque Sussurrante')
    const box = dialog.querySelector<HTMLElement>('.card-detail__card')!
    const height = () =>
      ((parseFloat(box.style.inlineSize) * 1264) / 848) * Number(box.style.zoom)
    expect(height()).toBeCloseTo(720 - 48)
    vi.stubGlobal('innerHeight', 1440)
    vi.stubGlobal('innerWidth', 2560)
    fireEvent(window, new Event('resize'))
    expect(height()).toBeCloseTo(1440 - 48)
  })

  it('REQ-306: clique fora fecha e devolve o foco; clique na carta não fecha', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    const { card, dialog } = openDetail('Bosque Sussurrante')
    press(within(dialog).getByRole('article'))
    expect(dialog).toBeVisible()
    press(dialog.querySelector('.card-detail')!)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card).toHaveFocus()
  })

  it('REQ-306: com as informações abertas, o clique fora e o Esc fecham primeiro só elas', () => {
    render(<DetailCard card={whisperingGroveFixture} />)
    const { dialog } = openDetail('Bosque Sussurrante')
    const button = within(dialog).getByRole('button', {
      name: 'Ver informações da carta',
    })
    const info = () => screen.queryByRole('dialog', { name: /^Informações:/ })
    fireEvent.click(button)
    expect(info()).toBeVisible()
    press(dialog.querySelector('.card-detail')!)
    expect(info()).toBeNull()
    expect(dialog).toBeVisible()
    fireEvent.click(button)
    fireEvent.keyDown(info()!, { key: 'Escape' })
    expect(info()).toBeNull()
    expect(dialog).toBeVisible()
    expect(button).toHaveFocus()
  })

  it('REQ-306: atributo sem efeitos não tem o botão das informações', () => {
    render(<DetailCard card={strengthBasicFixture} />)
    const { dialog } = openDetail('Força')
    expect(
      within(dialog).queryByRole('button', {
        name: 'Ver informações da carta',
      }),
    ).toBeNull()
  })

  it('REQ-306: o evento na partida não mostra os desfechos, nem nas informações, até o backend decidir', () => {
    const { rerender } = render(
      <DetailEventCard card={executableEventFixture} />,
    )
    const { dialog } = openDetail('Carroça na estrada')
    const outcome = /A passagem está livre/
    expect(within(dialog).getByRole('article')).toBeVisible()
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Ver informações da carta' }),
    )
    const info = screen.getByRole('dialog', { name: /^Informações:/ })
    expect(info).toHaveTextContent('Entregue duas Forças.')
    expect(info).not.toHaveTextContent('Coisa boa')
    expect(info).not.toHaveTextContent('Coisa ruim')
    expect(dialog).not.toHaveTextContent(outcome)
    rerender(
      <DetailEventCard card={executableEventFixture} resolution="success" />,
    )
    expect(
      within(dialog).getByRole('group', { name: 'Coisa boa' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('group', { name: 'Coisa ruim' }),
    ).toBeNull()
  })

  it('REQ-306: o combate também esconde os desfechos nas informações', () => {
    if (howlingWolvesFixture.type !== 'combatEvent') throw new Error('fixture')
    render(<DetailEventCard card={howlingWolvesFixture} />)
    const { dialog } = openDetail('Lobos Uivantes')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Ver informações da carta' }),
    )
    const info = screen.getByRole('dialog', { name: /^Informações:/ })
    expect(info).toHaveTextContent('Lobo')
    expect(info).not.toHaveTextContent(/Coisa boa|Coisa ruim|desfecho/)
  })
})
