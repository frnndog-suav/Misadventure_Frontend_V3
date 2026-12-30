import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ClassDefinition } from '../../api/catalog'
import type { PartyMember } from '../../api/parties'
import { classesFixture } from '../../mocks/classFixtures'
import { partyCreatedFixture } from '../../mocks/partyFixtures'
import { HelperSheet } from './HelperSheet'
import { HostSummary } from './HostSummary'
import { QuestPanel } from './QuestPanel'

const text = 'Em combate, você e seus aliados ganham +2 de Defesa.'

const withoutText: ClassDefinition[] = classesFixture.map((definition) => ({
  ...definition,
  specializations: definition.specializations.map((entry) => ({
    ...entry,
    description: null,
  })),
}))

const [created] = partyCreatedFixture.members
const member: PartyMember = {
  ...created!,
  player: {
    ...created!.player,
    specializations: [
      { classId: 'warrior', specializationId: 'knight', deckLockMet: false },
    ],
    questChoices: [
      {
        type: 'takeTrialQuest',
        classId: 'warrior',
        specializationId: 'knight',
        actionPoints: 1,
        gold: 0,
      },
    ],
  },
}

const screens: {
  name: string
  view: (classes: ClassDefinition[]) => ReactElement
  /** Linha que o texto acompanha. */
  line: RegExp
}[] = [
  {
    name: 'escolha da provação',
    view: (classes) => (
      <QuestPanel
        player={member.player}
        classes={classes}
        pending={false}
        onAction={vi.fn()}
      />
    ),
    line: /^Aceitar provação Guerreiro · Cavaleiro/,
  },
  {
    name: 'resumo do host',
    view: (classes) => (
      <HostSummary member={member} classes={classes} onClose={vi.fn()} />
    ),
    line: /^Cavaleiro: trava não cumprida/,
  },
  {
    name: 'ficha do ajudante',
    view: (classes) => (
      <HelperSheet
        member={member}
        classes={classes}
        cards={new Map()}
        rewardPending={false}
        onClose={vi.fn()}
      />
    ),
    line: /Especialização: Cavaleiro · Guerreiro \(trava não cumprida\)/,
  },
]

/** O retrato consulta os avatares: a lista vazia já está em cache. */
function show(view: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  client.setQueryData(['catalog', 'avatars'], [])
  render(<QueryClientProvider client={client}>{view}</QueryClientProvider>)
}

describe('REQ-370: texto da especialização', () => {
  it.each(screens)(
    'REQ-370: $name mostra o texto junto da especialização',
    ({ view, line }) => {
      show(view(classesFixture))
      expect(screen.getByText(text).parentElement).toHaveTextContent(line)
    },
  )

  it.each(screens)(
    'REQ-370: $name não deixa parágrafo vazio com description null',
    ({ view, line }) => {
      show(view(withoutText))
      const { parentElement } = screen.getByText(line)
      expect(screen.queryByText(text)).toBeNull()
      expect(parentElement!.querySelector('p:empty')).toBeNull()
    },
  )
})
