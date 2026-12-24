import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CombatEventCard as CombatEventCardData } from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CardInfoContext } from './cardInfoContext'
import { CombatEventCard } from './CombatEventCard'
import { InfoColumns } from './parts'

if (howlingWolvesFixture.type !== 'combatEvent') throw new Error('fixture')
const wolves: CombatEventCardData = howlingWolvesFixture

describe('InfoColumns (REQ-259)', () => {
  it('REQ-259: no popover de informações separa a esquerda e a direita em duas colunas', () => {
    const { container } = render(
      <CardInfoContext value={true}>
        <InfoColumns right={<p>Direita</p>}>
          <p>Esquerda</p>
        </InfoColumns>
      </CardInfoContext>,
    )
    const columns = container.querySelector('.card-info-columns')!
    expect(columns.children).toHaveLength(2)
    expect(columns.children[0]).toHaveTextContent('Esquerda')
    expect(columns.children[1]).toHaveTextContent('Direita')
  })

  it('REQ-259: sem a parte da direita fica numa coluna só', () => {
    const { container } = render(
      <CardInfoContext value={true}>
        <InfoColumns right={null}>
          <p>Esquerda</p>
        </InfoColumns>
      </CardInfoContext>,
    )
    expect(container.querySelector('.card-info-columns')).toBeNull()
    expect(screen.getByText('Esquerda')).toBeVisible()
  })

  it('REQ-259: fora do popover não cria colunas nem muda a estrutura', () => {
    const { container } = render(
      <InfoColumns right={<p>Direita</p>}>
        <p>Esquerda</p>
      </InfoColumns>,
    )
    expect(container.querySelector('.card-info-columns')).toBeNull()
    expect(container).toHaveTextContent('EsquerdaDireita')
  })
})

describe('CombatEventCard no popover (REQ-259)', () => {
  it('REQ-259: o texto do evento fica à esquerda e os inimigos à direita', () => {
    const { container } = render(
      <CardInfoContext value={true}>
        <CombatEventCard card={wolves} />
      </CardInfoContext>,
    )
    const [left, right] = Array.from(
      container.querySelector('.card-info-columns')!.children,
    ) as HTMLElement[]
    expect(within(left).getByText('Coisa boa')).toBeVisible()
    expect(within(left).getByText('Coisa ruim')).toBeVisible()
    expect(
      within(left).getByText('Uivos ecoam entre as árvores.'),
    ).toBeVisible()
    expect(within(left).queryByRole('region')).toBeNull()
    expect(
      within(right).getAllByRole('region', { name: 'Lobo Cinzento' }),
    ).toHaveLength(2)
  })

  it('REQ-259: fora do popover a carta de combate não tem colunas', () => {
    const { container } = render(<CombatEventCard card={wolves} />)
    expect(container.querySelector('.card-info-columns')).toBeNull()
  })
})
