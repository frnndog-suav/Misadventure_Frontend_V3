import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Card } from '../../api/catalog'
import type { Party, PartyAction } from '../../api/parties'
import { shortSwordFixture } from '../../mocks/catalogFixtures'
import { combatScenario } from '../../mocks/combatFixtures'
import { CombatArena } from './CombatArena'
import {
  arenaView,
  combatantNames,
  combatPlayback,
  type CombatPlayback,
} from './combatPlayback'

const cards: ReadonlyMap<string, Card> = new Map([
  [shortSwordFixture.id, shortSwordFixture],
])

function setup(
  party: Party = combatScenario('party-combat-active')!.party,
  playback: CombatPlayback | null = null,
) {
  const onAction = vi.fn<(action: PartyAction) => void>()
  const onFinish = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const combat = party.combat!
  const ui = (shown: CombatPlayback | null) => (
    <QueryClientProvider client={client}>
      <CombatArena
        view={arenaView(combat, party.members)}
        combat={combat}
        host={party.members.find(({ isHost }) => isHost)}
        members={party.members}
        cards={cards}
        names={combatantNames(combat, party.members)}
        pending={false}
        catalogPending={false}
        playback={shown}
        onFinishPlayback={onFinish}
        onAction={onAction}
      />
    </QueryClientProvider>
  )
  const view = render(ui(playback))
  return { onAction, onFinish, combat, update: () => view.rerender(ui(null)) }
}

const fighter = (name: RegExp) => screen.getByRole('button', { name })
const ids = (combat: NonNullable<Party['combat']>) => ({
  combatId: combat.id,
  turnId: combat.turn.id,
})

afterEach(() => vi.useRealTimers())

describe('REQ-339: arena', () => {
  it('REQ-339: carta, ordem, participantes, ciclo e ações, nessa ordem e sem lista de transições', () => {
    setup()
    const nodes = [
      screen.getByRole('region', { name: 'Texto da carta' }),
      screen.getByRole('list', { name: 'Ordem de combate' }),
      screen.getByRole('list', { name: 'Aliados' }),
      screen.getByRole('list', { name: 'Inimigos' }),
      screen.getByText('Ciclo'),
      screen.getByRole('button', { name: 'Fugir' }),
      screen.getByRole('button', { name: 'Encerrar turno' }),
    ]
    for (let i = 1; i < nodes.length; i++)
      expect(
        nodes[i - 1]!.compareDocumentPosition(nodes[i]!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    expect(
      screen.queryByRole('list', { name: 'Transições de combate' }),
    ).toBeNull()
    // REQ-338: Vigor e fase do inimigo não aparecem.
    expect(
      screen.getByRole('list', { name: 'Inimigos' }),
    ).not.toHaveTextContent(/Vigor|Fase/)
  })

  it('REQ-339: "Ciclo" é um termo com o que é, como funciona e exemplo', () => {
    setup()
    fireEvent.focus(screen.getByText('Ciclo'))
    const tooltip = screen.getByRole('tooltip')
    for (const part of ['O que é', 'Como funciona', 'Exemplo'])
      expect(within(tooltip).getByText(part)).toBeInTheDocument()
  })

  it('REQ-253: a carta do encontro aparece sem desfechos', () => {
    setup()
    const body = screen.getByRole('region', { name: 'Texto da carta' })
    expect(within(body).queryByRole('group', { name: /^Coisa/ })).toBeNull()
  })
})

describe('REQ-340: menu do participante', () => {
  it('REQ-340: "Atacar" vem primeiro e envia o alvo clicado', () => {
    const { onAction, combat } = setup()
    fireEvent.click(fighter(/Lobo Cinzento/))
    const menu = screen.getByRole('dialog', { name: 'Lobo Cinzento' })
    const names = within(menu)
      .getAllByRole('button')
      .map((button) => button.textContent)
      .slice(1)
    expect(names[0]).toBe('Atacar')
    expect(names[1]).toMatch(/^Usar .+ de Espada Curta/)
    fireEvent.click(within(menu).getByRole('button', { name: 'Atacar' }))
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
    })
  })

  it('REQ-340: a habilidade já vai com o alvo; o efeito sem alvo fica no meu avatar', () => {
    const { onAction, combat } = setup()
    fireEvent.click(fighter(/Lobo Cinzento/))
    expect(screen.queryByRole('button', { name: /^Usar efeito/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Usar strike/ }))
    expect(onAction).toHaveBeenLastCalledWith({
      type: 'useAbility',
      ...ids(combat),
      abilityId: 'strike',
      equipmentSlot: 'weapon',
      targetId: 'wolf-1',
    })
    fireEvent.click(fighter(/^L?\s*Lia/))
    fireEvent.click(
      screen.getByRole('button', {
        name: /^Usar efeito de Espada Curta: Concentrar/,
      }),
    )
    expect(onAction).toHaveBeenLastCalledWith({
      type: 'activateCombatEffect',
      ...ids(combat),
      effectId: 'focus',
    })
  })

  it('REQ-340: sem ataque possível, "Atacar" aparece desabilitado', () => {
    const { party } = combatScenario('party-combat-active')!
    setup({ ...party, combat: { ...party.combat!, attackTargetIds: [] } })
    fireEvent.click(fighter(/Lobo Cinzento/))
    expect(screen.getByRole('button', { name: 'Atacar' })).toBeDisabled()
  })

  it('REQ-340: Esc fecha o menu e devolve o foco ao inimigo', () => {
    setup()
    const enemy = fighter(/Lobo Cinzento/)
    fireEvent.click(enemy)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(enemy).toHaveFocus()
  })

  it('REQ-340: fora do turno do host, nenhum participante abre menu', () => {
    const { party } = combatScenario('party-combat-active')!
    const combat = party.combat!
    setup({
      ...party,
      combat: { ...combat, turn: { ...combat.turn, actorId: 'wolf-1' } },
    })
    const enemy = fighter(/Lobo Cinzento/)
    expect(enemy).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(enemy)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('REQ-337: fugir do combate', () => {
  it('REQ-337: explica e só envia ao confirmar', () => {
    const { onAction, combat } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Fugir' }))
    const dialog = screen.getByRole('dialog', { name: 'Fugir do combate?' })
    expect(dialog).toHaveTextContent('2 de Vigor')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(onAction).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Fugir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'escapeCombat',
      ...ids(combat),
    })
  })
})

/** Grupo em combate com o motivo de fuga indisponível recebido do backend. */
function withEscapeReason(unavailableReason: string | null): Party {
  const { party } = combatScenario('party-combat-active')!
  const combat = party.combat!
  return {
    ...party,
    combat: { ...combat, escape: { ...combat.escape, unavailableReason } },
  }
}

describe('REQ-346: motivo da fuga indisponível', () => {
  it.each([
    [
      'escapeForbidden',
      'Fuga indisponível: não é possível fugir deste combate agora.',
    ],
    ['notEnoughVigor', 'Fuga indisponível: Vigor insuficiente.'],
    ['someNewReason', 'Fuga indisponível.'],
  ])('REQ-346: %s → "%s", sem o código', (reason, text) => {
    setup(withEscapeReason(reason))
    expect(screen.getByText(/^Fuga indisponível/)).toHaveTextContent(
      new RegExp(`^${text.replaceAll('.', '\\.')}$`),
    )
  })

  it('REQ-346: sem motivo, a linha não aparece', () => {
    setup(withEscapeReason(null))
    expect(screen.queryByText(/Fuga indisponível/)).toBeNull()
  })

  it('REQ-346: a linha só aparece depois da apresentação das transições', () => {
    const { update } = playing(withEscapeReason('escapeForbidden'))
    expect(screen.queryByText(/Fuga indisponível/)).toBeNull()
    update()
    expect(screen.getByText(/^Fuga indisponível/)).toBeInTheDocument()
  })
})

function playing(party: Party = combatScenario('party-combat-active')!.party) {
  const combat = party.combat!
  const playback = combatPlayback({
    previous: party,
    response: {
      ...party,
      combatUpdates: [
        {
          type: 'combatDamageResolved',
          combatId: combat.id,
          actorId: 'wolf-1',
          targetId: party.members[0]!.id,
          source: 'attack',
          hit: true,
          damage: 4,
          reflectedDamage: 0,
          targetHealth: 13,
          actorHealth: 8,
        },
        {
          type: 'combatTurnStarted',
          combatId: combat.id,
          actorId: party.members[0]!.id,
          turnId: 't2',
          cycle: 2,
        },
      ],
    },
    hostId: party.members[0]!.id,
    cards,
  })
  return setup(party, playback)
}

describe('REQ-341: apresentação na arena', () => {
  it('REQ-341: mostra um passo por vez, com o overlay do ciclo, e avisa ao acabar', () => {
    vi.useFakeTimers()
    const { onFinish } = playing()
    const allies = screen.getByRole('list', { name: 'Aliados' })
    expect(screen.getByText('Ataque')).toBeInTheDocument()
    expect(allies).toHaveTextContent('PV 20/22')
    act(() => vi.advanceTimersByTime(350))
    expect(allies).toHaveTextContent('PV 13/22')
    expect(screen.getByText('−4')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(900))
    expect(document.querySelector('.cycle-overlay')).toHaveTextContent(
      'Ciclo 2',
    )
    act(() => vi.advanceTimersByTime(1200))
    expect(document.querySelector('.cycle-overlay')).toBeNull()
    expect(onFinish).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(500))
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it('REQ-341: durante a apresentação não há ação; "Pular" encerra e mantém o foco na arena', () => {
    const { onFinish, update } = playing()
    expect(screen.queryByRole('button', { name: 'Encerrar turno' })).toBeNull()
    expect(fighter(/Lobo Cinzento/)).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Pular' }))
    expect(onFinish).toHaveBeenCalledOnce()
    update()
    expect(screen.getByRole('region', { name: 'Lobo Cinzento' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Encerrar turno' })).toBeEnabled()
  })
})

describe('REQ-344: informações reveladas e opções bloqueadas', () => {
  const secrets = () => combatScenario('party-combat-secrets')!.party
  const card = () => screen.getByRole('region', { name: 'Texto da carta' })
  const hidden = 'Outras informações deste inimigo estão ocultas.'

  it('REQ-344: a carta mostra só o revelado e mantém a linha de oculto', () => {
    setup(secrets())
    expect(
      within(card()).getByRole('list', { name: /^Modificadores/ }),
    ).toBeInTheDocument()
    expect(card()).not.toHaveTextContent('Morde o oponente.')
    expect(card()).not.toHaveTextContent('Vigor')
    expect(card()).not.toHaveTextContent('abaixo de 70%')
    expect(card()).toHaveTextContent(hidden)
  })

  it('REQ-344: com tudo revelado, aparece tudo e a linha de oculto some', () => {
    const party = secrets()
    const combat = party.combat!
    setup({
      ...party,
      combat: {
        ...combat,
        enemies: combat.enemies.map((enemy) => ({
          ...enemy,
          revealedInfo: ['modifiers', 'abilities', 'vigor', 'phases'],
        })),
      },
    })
    expect(card()).toHaveTextContent('Morde o oponente.')
    expect(card()).toHaveTextContent('Vigor')
    expect(card()).toHaveTextContent('abaixo de 70%')
    expect(card()).not.toHaveTextContent(hidden)
  })

  it('REQ-344: a opção bloqueada aparece desabilitada, com o motivo pelo teclado', () => {
    const { onAction } = setup(secrets())
    fireEvent.click(fighter(/Lobo Cinzento/))
    const blocked = screen.getByRole('button', { name: /^Usar strike/ })
    expect(blocked).toHaveAttribute('aria-disabled', 'true')
    fireEvent.focus(blocked)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Faltam 2 de Vigor.')
    expect(blocked).toHaveAccessibleDescription('Faltam 2 de Vigor.')
    fireEvent.click(blocked)
    expect(onAction).not.toHaveBeenCalled()
  })

  it('REQ-344: "Atacar" bloqueado mostra o motivo; o de outro inimigo não vale aqui', () => {
    const party = secrets()
    const combat = party.combat!
    const { onAction } = setup({
      ...party,
      combat: {
        ...combat,
        attackTargetIds: [],
        unavailableOptions: [
          { type: 'attack', targetId: 'wolf-1', reasonText: 'Sem alcance.' },
          {
            type: 'effect',
            effectId: 'x',
            text: 'Outro',
            origin: { type: 'mount', cardId: 'c', effectIndex: 0 },
            targetId: 'wolf-9',
            reasonText: 'Este inimigo já foi derrotado.',
          },
        ],
      },
    })
    fireEvent.click(fighter(/Lobo Cinzento/))
    const attack = screen.getByRole('button', { name: 'Atacar' })
    fireEvent.focus(attack)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Sem alcance.')
    fireEvent.click(attack)
    expect(onAction).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /Outro/ })).toBeNull()
  })

  it('REQ-344: o balão usa o texto recebido, a revelação tem aviso, a carta atualiza e a cura sobe a barra', () => {
    vi.useFakeTimers()
    const party = secrets()
    const scenario = combatScenario('party-combat-secrets')!
    const playback = combatPlayback({
      previous: party,
      response: {
        ...scenario.actions.activateCombatEffect!,
        combatUpdates:
          scenario.actions.activateCombatEffect!.combatUpdates ?? [],
      },
      hostId: party.members[0]!.id,
      cards,
    })
    setup(party, playback)
    const step = (ms: number) => act(() => vi.advanceTimersByTime(ms))
    expect(document.querySelector('.fighter__bubble')).toHaveTextContent(
      'Estudar o inimigo',
    )
    step(1100)
    const allies = screen.getByRole('list', { name: 'Aliados' })
    const health = party.members[0]!.player.maxHealth - 2
    expect(allies).toHaveTextContent(`PV ${health}/`)
    expect(screen.getByText('+3')).toBeInTheDocument()
    expect(allies.querySelector('[data-hit]')).toBeNull()
    expect(card()).not.toHaveTextContent('Morde o oponente.')
    step(900)
    expect(document.querySelector('.cycle-overlay')).toHaveTextContent(
      'Revelado: Habilidades, Vigor, Fases',
    )
    expect(card()).toHaveTextContent('Morde o oponente.')
    expect(card()).not.toHaveTextContent(hidden)
  })
})
