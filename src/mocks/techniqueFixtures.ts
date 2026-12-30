import type { Party, PartyActionResponse } from '../api/parties'
import { partyInSessionFixture } from './partyFixtures'

/** FEAT-53 (CONTRATO v1.173): Guerreiro com a Técnica de Força disponível. */
const member = partyInSessionFixture.members[0]!
const technique: Party['members'][number]['player']['classTechniques'][number] =
  {
    playerClass: 'warrior',
    attribute: 'strength',
    name: 'Técnica de Força',
    text: 'Descarte 2 cartas da mão e pague 10% do Pico em Vigor: busque 1 carta básica de Força no deck e embaralhe-o.',
    discardCount: 2,
    vigorCost: 1,
    available: true,
    unavailableReason: null,
  }

/** FEAT-57: descarte da mais antiga à mais recente, com cópias iguais. */
const discardPile = [
  'strength',
  'endurance',
  'strength',
  'strength',
  'endurance',
  'dexterity',
].map((attribute, i) => ({
  copyId: `d${i + 1}`,
  cardId: `fixture.${attribute}-basic`,
}))

export const techniquePartyFixture: Party = {
  ...partyInSessionFixture,
  id: 'party-technique',
  members: [
    {
      ...member,
      player: {
        ...member.player,
        classTechniques: [technique],
        attributeDiscardPile: discardPile,
        attributeDiscardPileCount: discardPile.length,
      },
    },
  ],
}

/** Cenário 2 do contrato: grupo criado com a Técnica escolhida. */
export function withTechniqueFixture(
  party: Party,
  attribute: 'strength' | 'endurance',
): Party {
  const chosen =
    attribute === 'strength'
      ? technique
      : {
          ...technique,
          attribute,
          name: 'Técnica de Resistência',
          text: technique.text.replace('Força', 'Resistência'),
        }
  return {
    ...party,
    members: party.members.map((entry) =>
      entry.isHost
        ? { ...entry, player: { ...entry.player, classTechniques: [chosen] } }
        : entry,
    ),
  }
}

/** Cenário 3 do contrato, para as duas cartas escolhidas. */
export function techniqueUsedFixture(
  discarded: readonly unknown[],
): PartyActionResponse {
  const { player } = techniquePartyFixture.members[0]!
  const handCopies = [
    ...player.handCopies.filter(({ copyId }) => !discarded.includes(copyId)),
    { copyId: 'h8', cardId: 'fixture.strength-basic' },
  ]
  return {
    ...techniquePartyFixture,
    members: [
      {
        ...member,
        player: {
          ...player,
          hand: handCopies.map(({ cardId }) => cardId),
          handCopies,
          vigor: 9,
          attributeDeckCount: player.attributeDeckCount - 1,
          attributeDiscardPile: [
            ...discardPile,
            ...player.handCopies.filter(({ copyId }) =>
              discarded.includes(copyId),
            ),
          ],
          attributeDiscardPileCount: player.attributeDiscardPileCount + 2,
          classTechniques: [
            {
              ...technique,
              available: false,
              unavailableReason: 'Já usada nesta vez.',
            },
          ],
        },
      },
    ],
  }
}
