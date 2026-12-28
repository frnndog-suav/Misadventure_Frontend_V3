import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { Enemy } from '../../api/catalog'
import { executableCombatCardFixture } from '../../mocks/combatFixtures'
import { CardInfoContext, HideOutcomesContext } from './cardInfoContext'
import { EnemyBlock } from './CombatEventCard'
import { Abilities } from './parts'

const enemy: Enemy = executableCombatCardFixture.enemies[0]!

it('REQ-302: a carta lista cada fase só com o que ela define', () => {
  render(
    <EnemyBlock
      enemy={{
        ...enemy,
        phases: [
          {
            healthBelowPercent: 70,
            behavior: 'hunter',
            modifiers: { defense: -1, attack: 2 },
          },
          {
            healthBelowPercent: 30,
            targetPriority: ['knockoutChance', 'lowestHealth'],
            abilityPriority: ['finisher', 'highestPower'],
            abilityIds: ['bite'],
          },
          { healthBelowPercent: 10 },
        ],
      }}
    />,
  )
  const items = within(
    screen.getByRole('list', { name: 'Fases' }),
  ).getAllByRole('listitem')
  expect(items.map((item) => item.textContent)).toEqual([
    'Fase 1 · abaixo de 70% da vidaComportamento: CaçadorModificadores: +2 Ataque, −1 Defesa',
    'Fase 2 · abaixo de 30% da vidaLibera: MordidaPrioridade de alvo: pode ser nocauteado, menor vidaPrioridade de habilidade: finalizar, maior Poder',
    'Fase 3 · abaixo de 10% da vida',
  ])
})

it('REQ-338: nas informações da carta durante a partida, o que é oculto não aparece', () => {
  render(
    <HideOutcomesContext value={true}>
      <EnemyBlock
        enemy={{ ...enemy, vigor: 6, phases: [{ healthBelowPercent: 70 }] }}
      />
    </HideOutcomesContext>,
  )
  expect(screen.getByText(`Vida ${enemy.health}`)).toBeInTheDocument()
  expect(
    screen.getByText('Outras informações deste inimigo estão ocultas.'),
  ).toBeInTheDocument()
  expect(screen.queryByRole('list')).toBeNull()
  expect(screen.queryByText('Vigor')).toBeNull()
  expect(screen.queryByText('Regras de combate')).toBeNull()
})

it('REQ-302: sem phases, a carta não mostra a lista', () => {
  render(<EnemyBlock enemy={enemy} />)
  expect(screen.queryByRole('list', { name: 'Fases' })).toBeNull()
})

it.each([
  [true, 1],
  [false, 0],
])('REQ-302: ficha da habilidade com telegraphed %s', (telegraphed, rows) => {
  const ability = enemy.abilities[0]!
  if (!('id' in ability)) throw new Error('fixture')
  render(
    <CardInfoContext.Provider value={true}>
      <Abilities abilities={[{ ...ability, telegraphed }]} />
    </CardInfoContext.Provider>,
  )
  expect(screen.queryAllByRole('row', { name: /Anunciada.*Sim/ })).toHaveLength(
    rows,
  )
})
