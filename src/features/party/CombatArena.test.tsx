import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { Card, ClassDefinition } from '../../api/catalog'
import type { Party, PartyAction } from '../../api/parties'
import {
  enduranceBasicFixture,
  luckBasicFixture,
  shortSwordFixture,
  strengthBasicFixture,
  wisdomBasicFixture,
} from '../../mocks/catalogFixtures'
import { classesFixture } from '../../mocks/classFixtures'
import { combatScenario } from '../../mocks/combatFixtures'
import { handlers } from '../../mocks/handlers'
import { useBoostChoice } from './boostChoice'
import { CombatArena } from './CombatArena'
import {
  arenaView,
  combatantNames,
  combatPlayback,
  type CombatPlayback,
} from './combatPlayback'

const cards: ReadonlyMap<string, Card> = new Map(
  [
    shortSwordFixture,
    strengthBasicFixture,
    enduranceBasicFixture,
    wisdomBasicFixture,
    luckBasicFixture,
  ].map((card) => [card.id, card]),
)

function setup(
  party: Party = combatScenario('party-combat-active')!.party,
  playback: CombatPlayback | null = null,
  classes: ClassDefinition[] = [],
) {
  const onAction = vi.fn<(action: PartyAction) => void>()
  const onFinish = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const combat = party.combat!
  function Arena({ shown }: { shown: CombatPlayback | null }) {
    const { choice, start } = useBoostChoice(shown ? null : combat)
    return (
      <>
        {/* No lugar da mão, que é da partida. */}
        {[...(choice?.roles ?? [])].map(([copyId]) => (
          <button
            key={copyId}
            type="button"
            onClick={() => choice?.toggle(copyId)}
          >
            {copyId}
          </button>
        ))}
        <CombatArena
          boost={choice}
          onBoost={start}
          partyId={party.id}
          view={arenaView(combat, party.members)}
          combat={combat}
          host={party.members.find(({ isHost }) => isHost)}
          members={party.members}
          classes={classes}
          cards={cards}
          names={combatantNames(combat, party.members)}
          pending={false}
          catalogPending={false}
          playback={shown}
          onFinishPlayback={onFinish}
          onAction={onAction}
        />
      </>
    )
  }
  const ui = (shown: CombatPlayback | null) => (
    <QueryClientProvider client={client}>
      <Arena shown={shown} />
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

  it.each([true, false])(
    'REQ-339: o brilho da vez fica só no jogador, no número e no avatar (vez dele: %s)',
    (mine) => {
      const { party } = combatScenario('party-combat-active')!
      const combat = party.combat!
      const actorId = mine ? combat.turn.actorId : combat.enemies[0]!.id
      setup({
        ...party,
        combat: { ...combat, turn: { ...combat.turn, actorId } },
      })
      const order = screen.getByRole('list', { name: 'Ordem de combate' })
      const current = order.querySelector('[aria-current="step"]')
      expect(current).toHaveTextContent(mine ? 'Lia' : 'Lobo Cinzento')
      const glowing = [...document.querySelectorAll('[data-my-turn]')]
      expect(glowing).toEqual(
        mine
          ? [current, document.querySelector('[data-side=ally].fighter')]
          : [],
      )
    },
  )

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

describe('REQ-361: Reforço de ataque', () => {
  const server = setupServer(...handlers)
  beforeAll(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
    server.listen({ onUnhandledFrame: 'error' })
  })
  beforeEach(() => server.resetHandlers())
  afterAll(() => {
    server.close()
    vi.unstubAllEnvs()
  })

  const previewUrl = '*/parties/:partyId/combat/attack-boost-preview'
  const button = (name: string) => screen.getByRole('button', { name })
  const pick = (copyId: string) => fireEvent.click(button(copyId))
  const strip = () => screen.getByRole('group', { name: 'Reforçar ataque' })
  const attack = () => within(strip()).getByRole('button', { name: 'Atacar' })
  function openMenu(change: Partial<NonNullable<Party['combat']>> = {}) {
    const { party } = combatScenario('party-combat-boost')!
    const view = setup({ ...party, combat: { ...party.combat!, ...change } })
    fireEvent.click(fighter(/Lobo Cinzento/))
    return view
  }
  function openBoost() {
    const view = openMenu()
    fireEvent.click(button('Reforçar ataque'))
    return view
  }

  it('REQ-361: "Atacar" ataca direto, e "Reforçar ataque" vem logo depois', () => {
    const { onAction, combat } = openMenu()
    const menu = screen.getByRole('dialog', { name: 'Lobo Cinzento' })
    expect(
      [...menu.querySelectorAll('.combat-menu__options > button')]
        .slice(0, 2)
        .map((option) => option.textContent),
    ).toEqual(['Atacar', 'Reforçar ataque'])
    fireEvent.click(button('Atacar'))
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
    })
  })

  it.each([{ boostableCards: [] }, { attackTargetIds: [] }])(
    'REQ-361: com %j, "Reforçar ataque" não aparece',
    (change) => {
      openMenu(change)
      expect(button('Atacar')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Reforçar ataque' }),
      ).toBeNull()
    },
  )

  it('REQ-361: a escolha fecha o menu, marca o alvo e só libera "Atacar" com a prévia', async () => {
    const { onAction, combat } = openBoost()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('[data-boost-target]')).toHaveAttribute(
      'data-fighter',
      'wolf-1',
    )
    expect(strip()).toHaveTextContent('Escolha cartas da mão')
    expect(attack()).toBeDisabled()
    pick('f2')
    pick('f1')
    expect(attack()).toBeDisabled()
    await waitFor(() => expect(strip()).toHaveTextContent('Ataque 6 → 10'))
    fireEvent.click(attack())
    // Na ordem da mão, e não na do clique.
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
      boostCopyIds: ['f1', 'f2'],
    })
  })

  it('REQ-361: o bônus, as combinações e a explicação ficam na dica', async () => {
    openBoost()
    pick('f1')
    pick('f2')
    await waitFor(() => expect(attack()).toBeEnabled())
    expect(strip()).not.toHaveTextContent('Dupla')
    fireEvent.focus(within(strip()).getByText('Reforço'))
    const tip = screen.getByRole('tooltip')
    for (const text of [
      '+60%',
      '+15% Dupla de Força',
      'mesmo se o ataque errar',
    ])
      expect(tip).toHaveTextContent(text)
    expect(tip).not.toHaveTextContent('limite')
  })

  it('REQ-361: trocar as cartas trava "Atacar", e a mesma escolha pede a prévia de novo', async () => {
    let base = 6
    server.use(
      http.post(previewUrl, () =>
        HttpResponse.json({
          bonusPercent: 300,
          capped: true,
          attack: base++,
          boostedAttack: 20,
          parts: [],
        }),
      ),
    )
    openBoost()
    pick('f1')
    await waitFor(() => expect(strip()).toHaveTextContent('Ataque 6 → 20'))
    fireEvent.focus(within(strip()).getByText('Reforço'))
    expect(screen.getByRole('tooltip')).toHaveTextContent('+300% (limite)')
    pick('f1')
    expect(attack()).toBeDisabled()
    // A consulta sem uso sai do cache no próximo ciclo.
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))
    pick('f1')
    expect(strip()).toHaveTextContent('Calculando…')
    await waitFor(() => expect(strip()).toHaveTextContent('Ataque 7 → 20'))
  })

  it.each([
    [
      'boostCardNotEligible',
      'Uma das cartas escolhidas não pode ser usada no Reforço.',
    ],
    ['combatDecisionPending', 'O combate está esperando outra decisão.'],
    ['staleCombatTurn', 'O combate mudou. Escolha o ataque de novo.'],
    ['motivoNovo', 'Esta ação não é permitida agora.'],
  ])(
    'REQ-361: prévia recusada por %s mostra o motivo e trava "Atacar"',
    async (reason, text) => {
      server.use(
        http.post(previewUrl, () =>
          HttpResponse.json(
            {
              error: {
                code: 'ACTION_NOT_ALLOWED',
                message: 'Esta ação não é permitida agora.',
                details: { reason },
              },
            },
            { status: 409 },
          ),
        ),
      )
      openBoost()
      pick('f1')
      expect((await screen.findByRole('alert')).textContent).toBe(text)
      expect(attack()).toBeDisabled()
    },
  )

  it('REQ-361: sem resposta do backend, a faixa explica como tentar de novo', async () => {
    server.use(http.post(previewUrl, () => HttpResponse.error()))
    openBoost()
    pick('f1')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ver o bônus.',
    )
    server.resetHandlers()
    pick('f1')
    pick('f1')
    await waitFor(() => expect(attack()).toBeEnabled())
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each(['Cancelar', 'Escape'])(
    'REQ-361: %s desfaz a escolha, não envia nada e devolve o foco ao inimigo',
    (how) => {
      const { onAction } = openBoost()
      pick('f1')
      if (how === 'Cancelar') fireEvent.click(button(how))
      else fireEvent.keyDown(document.body, { key: how })
      expect(
        screen.queryByRole('group', { name: 'Reforçar ataque' }),
      ).toBeNull()
      expect(document.querySelector('[data-boost-target]')).toBeNull()
      expect(fighter(/Lobo Cinzento/)).toHaveFocus()
      expect(onAction).not.toHaveBeenCalled()
    },
  )
})

describe('REQ-361: escolha do Reforço', () => {
  it('REQ-361: outro estado do combate desfaz a escolha', () => {
    const { combat } = combatScenario('party-combat-boost')!.party
    const { result, rerender } = renderHook(
      ({ current }) => useBoostChoice(current),
      { initialProps: { current: combat ?? null } },
    )
    act(() => result.current.start('wolf-1'))
    act(() => result.current.choice!.toggle('f2'))
    expect(result.current.choice).toMatchObject({
      targetId: 'wolf-1',
      picked: ['f2'],
    })
    rerender({ current: { ...combat! } })
    expect(result.current.choice).toBeNull()
    rerender({ current: combat! })
    expect(result.current.choice).toBeNull()
  })
})

it('REQ-361: a escolha do primeiro ataque não passa para o segundo (T-439)', () => {
  const { party, actions } = combatScenario('party-combat-martial-master')!
  expect(party.combat!.turn.attacksRemaining).toBe(2)
  const after = actions['combatAttack:wolf-1']!
  expect(after.combat!.turn).toMatchObject({
    phase: 'attack',
    attacksRemaining: 1,
  })
  const { result, rerender } = renderHook(
    ({ current }) => useBoostChoice(current),
    { initialProps: { current: party.combat! } },
  )
  act(() => result.current.start('wolf-1'))
  act(() => result.current.choice!.toggle('d1'))
  rerender({ current: after.combat! })
  expect(result.current.choice).toBeNull()
  act(() => result.current.start('wolf-1'))
  expect(result.current.choice!.picked).toEqual([])

  setup(after)
  expect(screen.getByRole('button', { name: 'Encerrar turno' })).toBeEnabled()
  fireEvent.click(fighter(/Lobo Cinzento/))
  for (const name of ['Atacar', 'Reforçar ataque'])
    expect(screen.getByRole('button', { name })).toBeEnabled()
})

describe('T-386: Técnica de classe no combate', () => {
  const party = combatScenario('party-combat-boost')!.party
  const withTechniques = (
    list: Party['members'][number]['player']['classTechniques'],
  ): Party => ({
    ...party,
    members: party.members.map((m) => ({
      ...m,
      player: { ...m.player, classTechniques: list },
    })),
  })
  const [technique] = party.members[0]!.player.classTechniques

  it('REQ-340: só o menu do próprio avatar oferece a Técnica, e o uso envia as cartas do custo', () => {
    const { onAction, combat } = setup(party)
    fireEvent.click(fighter(/^Lobo Cinzento/))
    expect(screen.queryByRole('button', { name: /Usar Técnica/ })).toBeNull()
    fireEvent.click(fighter(/^Lia/))
    fireEvent.click(
      screen.getByRole('button', { name: /^Usar Técnica de Força/ }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Técnica de Força' })
    const use = within(dialog).getByRole('button', {
      name: 'Usar Técnica de Força',
    })
    expect(use).toBeDisabled()
    for (const box of within(dialog).getAllByRole('checkbox').slice(0, 2))
      fireEvent.click(box)
    fireEvent.click(use)
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'useClassTechnique',
      ...ids(combat),
      playerClass: 'warrior',
      discardCopyIds: ['f1', 'f2'],
    })
  })

  it('REQ-362: a classe já usada sai do menu, e nomes iguais levam a classe', () => {
    setup(
      withTechniques([
        { ...technique!, available: false, unavailableReason: 'Já usada.' },
        { ...technique!, playerClass: 'mage' },
      ]),
    )
    fireEvent.click(fighter(/^Lia/))
    expect(
      screen.getAllByRole('button', { name: /^Usar Técnica de Força \(/ }),
    ).toHaveLength(1)
  })
})

it('REQ-361: o inimigo fora de boostTargetIds só oferece "Atacar", sem explicar (T-412)', () => {
  setup(combatScenario('party-combat-boost-forbidden')!.party)
  fireEvent.click(fighter(/^#1 Lobo Cinzento/))
  expect(screen.getByRole('button', { name: 'Reforçar ataque' })).toBeEnabled()
  fireEvent.click(fighter(/^#2 Lobo Cinzento/))
  const menu = screen.getByRole('dialog', { name: '#2 Lobo Cinzento' })
  expect(within(menu).getByRole('button', { name: 'Atacar' })).toBeEnabled()
  expect(menu).not.toHaveTextContent(/Refor/)
})

it('REQ-369: opções de efeito de especialização mostram o nome dela, inclusive bloqueadas', () => {
  const { party } = combatScenario('party-combat-secrets')!
  const origin = {
    type: 'specialization' as const,
    classId: 'warrior' as const,
    specializationId: 'swordsman',
    effectIndex: 0,
  }
  const combat = party.combat!
  setup(
    {
      ...party,
      combat: {
        ...combat,
        effects: [{ ...combat.effects[0]!, text: 'Livre', origin }],
        unavailableOptions: [
          {
            type: 'effect',
            effectId: 'x',
            text: 'Preso',
            origin,
            targetId: null,
            reasonText: 'Motivo.',
          },
        ],
      },
    },
    null,
    classesFixture,
  )
  fireEvent.click(fighter(/Lobo Cinzento/))
  for (const text of ['Livre', 'Preso'])
    expect(
      screen.getByRole('button', {
        name: new RegExp(`^Usar efeito de Espadachim: ${text}`),
      }),
    ).toBeInTheDocument()
})

describe('REQ-372: estados e cargas na arena', () => {
  it('REQ-372: veneno e silêncio aparecem com a duração; outro status, não', () => {
    const party = combatScenario('party-combat-active')!.party
    const combat = party.combat!
    const enemy = combat.enemies[0]!
    const status = (
      kind: 'poisonOnAttack' | 'silenceEnemy' | 'revealPile',
      remaining: number,
    ) => ({
      statusId: kind,
      sourceCardId: null,
      effectIndex: 0,
      text: kind,
      mark: 'debuff' as const,
      activation: [{ kind }],
      duration: { kind: 'forCombatCycles', amount: remaining },
      remaining,
    })
    const withStatuses = {
      ...party,
      combat: {
        ...combat,
        enemies: [
          {
            ...enemy,
            statuses: [status('poisonOnAttack', 2), status('silenceEnemy', 1)],
          },
          ...combat.enemies.slice(1),
        ],
      },
    } as unknown as Party
    setup(withStatuses)
    expect(
      screen.getByText(/Envenenado: 2 ciclos · Silenciado: 1 ciclo/),
    ).toBeInTheDocument()
  })

  it('REQ-372: a Canalizada mostra o total de cargas recebido', () => {
    const party = combatScenario('party-combat-active')!.party
    const combat = party.combat!
    const option = combat.abilities[0]!
    const host = party.members.find(({ isHost }) => isHost)!
    const charged = {
      ...party,
      combat: {
        ...combat,
        abilityStates: [
          {
            actorId: host.id,
            equipmentSlot: option.equipmentSlot,
            mountAbility: option.mountAbility,
            abilityId: option.abilityId,
            charges: 1,
            chargesRequired: 2,
          },
        ],
      },
    } as unknown as Party
    setup(charged)
    fireEvent.click(fighter(/Lobo Cinzento/))
    expect(
      screen.getAllByRole('button', { name: /cargas 1\/2/ }).length,
    ).toBeGreaterThan(0)
  })
})
