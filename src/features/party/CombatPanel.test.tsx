import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { Card } from '../../api/catalog'
import type { Party } from '../../api/parties'
import {
  combatFixture,
  combatScenario,
  amplifyCombatOptionFixture,
  executableCombatCardFixture,
} from '../../mocks/combatFixtures'
import { CombatPanel, CombatReport, PrepareAbilities } from './CombatPanel'

type Result = NonNullable<Party['lastCombatResult']>

const card = executableCombatCardFixture
const cards: ReadonlyMap<string, Card> = new Map([[card.id, card]])
const names = new Map<string, string>()

it.each([0, 1])(
  'REQ-270 respeita o custo normal com %i unidade pagável',
  (payableUnits) => {
    const base = combatScenario('party-combat-amplify')!.party.members[0]!
    const { amplify } = amplifyCombatOptionFixture
    const option = {
      ...amplifyCombatOptionFixture,
      targetIds: [],
      paymentCosts: amplify.unitPaymentCosts,
      amplify: { ...amplify, payableUnits },
    }
    render(
      <PrepareAbilities
        host={{
          ...base,
          player: {
            ...base.player,
            availableActions: ['prepare'],
            usableAbilities: [option],
          },
        }}
        cards={cards}
        pending={false}
        onAction={() => {}}
      />,
    )
    fireEvent.click(screen.getByLabelText(/s1/))
    const units = screen.getByLabelText('Unidades de Amplificar')
    const use = screen.getByRole('button', { name: 'Usar habilidade' })
    expect(use).toBeEnabled()
    if (!payableUnits) {
      expect(units).toBeDisabled()
      expect(units).toHaveValue('0')
      return
    }
    fireEvent.change(units, { target: { value: '1' } })
    expect(screen.getAllByLabelText(/s1/)[1]).toBeDisabled()
    expect(use).toBeDisabled()
    fireEvent.click(screen.getAllByLabelText(/s2/)[1]!)
    expect(use).toBeEnabled()
  },
)

function result(resolution: Result['resolution']): Result {
  return {
    finalBoss: false,
    combatId: combatFixture.id,
    cardId: card.id,
    memberId: combatFixture.memberId,
    resolution,
    cause: resolution === 'victory' ? 'enemiesDefeated' : 'playerDown',
    playerDown: false,
    peakDelta: 0,
  }
}

function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('carta de combate no painel e no relatório', () => {
  it('REQ-253: o painel mostra a carta do encontro sem desfechos, antes da ordem de combate', () => {
    renderWithClient(
      <CombatPanel
        combat={combatFixture}
        cards={cards}
        pending={false}
        onAction={() => {}}
        names={names}
        catalogPending={false}
      />,
    )
    const body = screen.getByRole('region', { name: 'Texto da carta' })
    expect(within(body).queryByRole('group', { name: 'Coisa boa' })).toBeNull()
    expect(within(body).queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
    const order = screen.getByRole('list', { name: 'Ordem de combate' })
    expect(
      body.compareDocumentPosition(order) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it.each([
    ['victory', true, false],
    ['defeat', false, true],
    ['escaped', false, false],
  ] as const)(
    'REQ-253: o relatório com %s mostra a carta só com o desfecho decidido',
    (resolution, good, bad) => {
      renderWithClient(
        <CombatReport
          result={result(resolution)}
          updates={undefined}
          names={names}
          cards={cards}
        />,
      )
      const report = screen.getByRole('region', {
        name: 'Relatório de combate',
      })
      const body = within(report).getByRole('region', {
        name: 'Texto da carta',
      })
      expect(
        within(body).queryByRole('group', { name: 'Coisa boa' }) !== null,
      ).toBe(good)
      expect(
        within(body).queryByRole('group', { name: 'Coisa ruim' }) !== null,
      ).toBe(bad)
      const line = within(report).getByText(/^(Vitória|Derrota|Fuga)/)
      expect(
        line.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    },
  )

  it('REQ-255: derrota numa carta sem coisa ruim — o relatório mostra a carta sem bloco de desfecho', () => {
    const noBad = { ...card, badOutcome: { text: '', steps: [] } }
    renderWithClient(
      <CombatReport
        result={result('defeat')}
        updates={undefined}
        names={names}
        cards={new Map([[noBad.id, noBad]])}
      />,
    )
    const report = screen.getByRole('region', { name: 'Relatório de combate' })
    const body = within(report).getByRole('region', { name: 'Texto da carta' })
    expect(within(body).queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
    expect(within(body).queryByRole('group', { name: 'Coisa boa' })).toBeNull()
  })

  it('REQ-253: carta fora do catálogo — o relatório aparece sem carta', () => {
    renderWithClient(
      <CombatReport
        result={result('victory')}
        updates={undefined}
        names={names}
        cards={new Map()}
      />,
    )
    const report = screen.getByRole('region', { name: 'Relatório de combate' })
    expect(within(report).queryByRole('article')).toBeNull()
  })
})

it('REQ-312 e REQ-262: no relatório, os inimigos iguais levam "#n"', () => {
  renderWithClient(
    <CombatReport
      result={undefined}
      updates={[
        {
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
      ]}
      names={new Map()}
      cards={new Map()}
    />,
  )
  expect(
    screen.getByText(
      'Combate iniciado · Lobos Uivantes · #1 Lobo Cinzento, #2 Lobo Cinzento',
    ),
  ).toBeVisible()
})
