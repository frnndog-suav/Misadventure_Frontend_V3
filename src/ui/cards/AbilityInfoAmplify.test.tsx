import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { runeAxeFixture } from '../../mocks/catalogFixtures'
import { CardInfoContext } from './cardInfoContext'
import { Abilities } from './parts'

if (runeAxeFixture.type !== 'equipment') throw new Error('fixture')
const axeAbilities = runeAxeFixture.abilities

function renderInfo(abilities: typeof axeAbilities) {
  return render(
    <CardInfoContext.Provider value={true}>
      <Abilities abilities={abilities} />
    </CardInfoContext.Provider>,
  )
}

describe('Popover da habilidade (REQ-269)', () => {
  it('REQ-269: mostra amplify.text no mesmo parágrafo do texto da habilidade', () => {
    renderInfo(axeAbilities)
    const section = screen.getByRole('region', { name: 'Golpe Rúnico' })
    expect(section).toHaveTextContent('Amplificar (até 3×)')
    expect(screen.getByText('Amplificar')).toHaveClass('term')
    const paragraph = screen.getByText('Amplificar').closest('p')
    expect(paragraph).toHaveClass('card-info-ability__text')
    expect(section.querySelectorAll('p')).toHaveLength(1)
  })

  it('REQ-269: sem amplify, o popover não mostra o parágrafo', () => {
    const [ability] = axeAbilities
    if (!ability || !('id' in ability)) throw new Error('fixture')
    const { container } = renderInfo([{ ...ability, amplify: null }])
    expect(container.querySelector('.card-info-ability__amplify')).toBeNull()
  })
})
