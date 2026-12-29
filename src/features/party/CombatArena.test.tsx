import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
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
import type { Card } from '../../api/catalog'
import type { Party, PartyAction } from '../../api/parties'
import {
  enduranceBasicFixture,
  luckBasicFixture,
  shortSwordFixture,
  strengthBasicFixture,
  wisdomBasicFixture,
} from '../../mocks/catalogFixtures'
import { combatScenario } from '../../mocks/combatFixtures'
import { handlers } from '../../mocks/handlers'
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
        partyId={party.id}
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
  const pick = (name: RegExp, index = 0) =>
    fireEvent.click(screen.getAllByRole('checkbox', { name })[index]!)
  function openBoost(change: Partial<NonNullable<Party['combat']>> = {}) {
    const { party } = combatScenario('party-combat-boost')!
    const view = setup({ ...party, combat: { ...party.combat!, ...change } })
    fireEvent.click(fighter(/Lobo Cinzento/))
    fireEvent.click(button('Atacar'))
    return view
  }

  it('REQ-361: "Atacar" mostra só as cartas válidas, com o papel, e "Atacar sem reforço" primeiro', () => {
    const { onAction, combat } = openBoost()
    expect(onAction).not.toHaveBeenCalled()
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes).toHaveLength(4)
    for (const [i, name] of [
      'Força principal',
      'Força principal',
      'Resistência principal',
      'Sabedoria secundária',
    ].entries())
      expect(boxes[i]).toHaveAccessibleName(name)
    const menu = screen.getByRole('dialog', { name: 'Lobo Cinzento' })
    const plain = button('Atacar sem reforço')
    expect(menu.querySelector('.combat-menu__options button')).toBe(plain)
    expect(plain).toHaveFocus()
    expect(button('Atacar com reforço')).toBeDisabled()
    // As outras opções do inimigo dão lugar à escolha.
    expect(screen.queryByRole('button', { name: /^Usar / })).toBeNull()
    fireEvent.click(plain)
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
    })
  })

  it('REQ-361: o exemplo da dica do Reforço cita as três partes do bônus', () => {
    openBoost()
    fireEvent.focus(screen.getByText('Reforço', { selector: '.term' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'o bônus de cada carta, o da quantidade e o da dupla',
    )
  })

  it('REQ-361: a prévia recebida mostra ataque, bônus e combinações e libera "Atacar com reforço"', async () => {
    const { onAction, combat } = openBoost()
    pick(/^Força/, 1)
    pick(/^Força/, 0)
    expect(button('Atacar com reforço')).toBeDisabled()
    expect(await screen.findByText('+60%')).toBeInTheDocument()
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(/Ataque sem reforço\s*6/)
    expect(status).toHaveTextContent(/Ataque com reforço\s*10/)
    expect(
      within(status).getByRole('list', { name: 'Combinações' }),
    ).toHaveTextContent('+15% Dupla de Força')
    expect(status).not.toHaveTextContent('limite')
    fireEvent.click(button('Atacar com reforço'))
    // Na ordem da mão, e não na do clique.
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
      boostCopyIds: ['f1', 'f2'],
    })
  })

  it('REQ-361: trocar as cartas trava o botão até a prévia da escolha nova chegar', async () => {
    openBoost()
    pick(/^Força/)
    expect(await screen.findByText('+20%', { selector: 'dd' })).toBeVisible()
    expect(button('Atacar com reforço')).toBeEnabled()
    pick(/^Resistência/)
    expect(button('Atacar com reforço')).toBeDisabled()
    expect(await screen.findByText('+60%')).toBeInTheDocument()
    pick(/^Força/)
    pick(/^Resistência/)
    expect(button('Atacar com reforço')).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Escolha as cartas para ver o bônus.',
    )
  })

  it('REQ-361: no teto, a prévia diz que o bônus chegou ao limite', async () => {
    server.use(
      http.post(previewUrl, () =>
        HttpResponse.json({
          bonusPercent: 300,
          capped: true,
          attack: 6,
          boostedAttack: 26,
          parts: [],
        }),
      ),
    )
    openBoost()
    pick(/^Força/)
    expect(await screen.findByText(/^\+300%/)).toHaveTextContent(
      '+300% (limite)',
    )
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
    'REQ-361: prévia recusada por %s mostra o motivo, e só o ataque sem reforço segue possível',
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
      pick(/^Força/)
      expect((await screen.findByRole('alert')).textContent).toBe(text)
      expect(button('Atacar com reforço')).toBeDisabled()
      expect(button('Atacar sem reforço')).toBeEnabled()
    },
  )

  it('REQ-361: sem resposta do backend, a prévia explica como tentar de novo', async () => {
    server.use(http.post(previewUrl, () => HttpResponse.error()))
    openBoost()
    pick(/^Força/)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ver o bônus.',
    )
    server.resetHandlers()
    pick(/^Força/)
    pick(/^Força/)
    expect(await screen.findByText('+20%', { selector: 'dd' })).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('REQ-361: a mesma escolha pede a prévia de novo, sem reaproveitar a anterior', async () => {
    let attack = 6
    server.use(
      http.post(previewUrl, () =>
        HttpResponse.json({
          bonusPercent: 20,
          capped: false,
          attack: attack++,
          boostedAttack: 20,
          parts: [],
        }),
      ),
    )
    openBoost()
    pick(/^Força/)
    expect(await screen.findByText('6')).toBeVisible()
    pick(/^Força/)
    // A consulta sem uso sai do cache no próximo ciclo.
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))
    pick(/^Força/)
    expect(screen.queryByText('6')).toBeNull()
    expect(await screen.findByText('7')).toBeVisible()
  })

  it('REQ-361: "Voltar" devolve o menu do inimigo e o foco a "Atacar", sem enviar nada', () => {
    const { onAction } = openBoost()
    fireEvent.click(button('Voltar'))
    expect(button('Atacar')).toHaveFocus()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(onAction).not.toHaveBeenCalled()
  })

  it('REQ-361: sem cartas válidas, "Atacar" envia direto', () => {
    const { onAction, combat } = openBoost({ boostableCards: [] })
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      type: 'combatAttack',
      ...ids(combat),
      targetId: 'wolf-1',
    })
  })
})
