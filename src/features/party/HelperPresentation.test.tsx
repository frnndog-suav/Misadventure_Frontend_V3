import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { DomainEvent } from '../../api/parties'
import { combatScenario } from '../../mocks/combatFixtures'
import { HelperPresentation } from './HelperPresentation'

it('REQ-303: a apresentação usa os nomes do inimigo e da habilidade', () => {
  const { party } = combatScenario('party-combat-phases')!
  const member = party.members[0]!
  const event: DomainEvent = {
    id: 'event-1',
    memberId: member.id,
    round: 1,
    dimensionId: party.dimension.dimensionCardId,
    type: 'combatUpdated',
    payload: {
      combatUpdateIndex: 0,
      update: {
        type: 'combatAbilityAnnounced',
        combatId: party.combat!.id,
        actorId: 'wolf-1',
        abilityId: 'bite',
        targetIds: [member.id],
      },
    },
  }
  render(
    <HelperPresentation
      party={party}
      events={[event]}
      cards={new Map()}
      combatNames={
        new Map([
          ['wolf-1', 'Lobo Cinzento'],
          ['bite', 'Mordida'],
        ])
      }
      onFinish={() => {}}
    />,
  )
  expect(
    screen.getByText(
      `Lobo Cinzento anunciou Mordida em ${member.characterName}`,
    ),
  ).toBeVisible()
})

it('REQ-312 e REQ-262: na apresentação, os inimigos iguais levam "#n"', () => {
  const { party } = combatScenario('party-combat-phases')!
  const member = party.members[0]!
  const event: DomainEvent = {
    id: 'event-1',
    memberId: member.id,
    round: 1,
    dimensionId: party.dimension.dimensionCardId,
    type: 'combatUpdated',
    payload: {
      combatUpdateIndex: 0,
      update: {
        type: 'combatStarted' as const,
        combatId: 'c1',
        cardId: 'fixture.howling-wolves',
        cardTitle: 'Lobos Uivantes',
        participants: [0, 1].map((blockIndex) => ({
          type: 'enemy' as const,
          id: `wolf-${blockIndex + 1}`,
          name: 'Lobo Cinzento',
          blockIndex,
        })),
      },
    },
  }
  render(
    <HelperPresentation
      party={party}
      events={[event]}
      cards={new Map()}
      combatNames={new Map()}
      onFinish={() => {}}
    />,
  )
  expect(screen.getByText(/#1 Lobo Cinzento, #2 Lobo Cinzento/)).toBeVisible()
})
