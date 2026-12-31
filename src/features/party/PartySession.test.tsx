import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router-dom'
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
import type { Party } from '../../api/parties'
import { partySchema } from '../../api/parties'
import { getJson, requestJson } from '../../api/http'
import App from '../../App'
import { actionCatalog, termCatalog } from '../../ui/terms'
import {
  partyEffectsReadyFixture,
  partyHandEffectReadyFixture,
} from '../../mocks/effectFixtures'
import { partyBlacksmithBatchFixture } from '../../mocks/blacksmithFixtures'
import { internalErrorFixture } from '../../mocks/fixtures'
import { shortSwordFixture } from '../../mocks/catalogFixtures'
import { classesFixture } from '../../mocks/classFixtures'
import {
  combatScenario,
  resetCombatScenarios,
  combatFixture,
} from '../../mocks/combatFixtures'
import { tricksterChoiceFixture } from '../../mocks/effectChoiceFixtures'
import { helperPresentation } from '../../mocks/helperPresentationFixtures'
import { resetGroupCombatScenarios } from '../../mocks/groupCombatFixtures'
import { handlers } from '../../mocks/handlers'
import {
  completionParty,
  nextDimensionFixture,
} from '../../mocks/dimensionCompletionFixtures'
import {
  marketRefusalFixture,
  partyBoosterOpenedFixture,
  partyVaultBoosterOpenedFixture,
  partyWithBoosterFixture,
} from '../../mocks/marketFixtures'
import { resetKnockoutScenarios } from '../../mocks/knockoutFixtures'
import { publishedClassesFixture } from '../../mocks/publishedClassesFixture'
import { resetQuestScenarios } from '../../mocks/questFixtures'
import {
  eventMinimumNotMetFixture,
  eventScenarios,
  partyAnticipationFixture,
  partyEncounterFixture,
  partyEventSetbackFixture,
  partyEventSuccessFixture,
  partyPartialEventFixture,
  partyRandomEventReadyFixture,
  partyScavengePendingFixture,
  partyScavengeLeftFixture,
} from '../../mocks/randomEventFixtures'
import {
  actionNoActionPointsFixture,
  actionNotAllowedFixture,
  actionPrepareNotAllowedFixture,
  partyBladeEquippedFixture,
  partyBladeUnequippedFixture,
  partyCreatedFixture,
  partyFishingRodInSessionFixture,
  partyGearInSessionFixture,
  partyInSessionFixture,
  partyMovedToStoneBendFixture,
  partyNextRoundFixture,
  partyScavengedFixture,
  partySessionNotActiveFixture,
  partyVaultUsedFixture,
  partyWithHelpersFixture,
  standardEquipmentState,
} from '../../mocks/partyFixtures'

/** Texto inteiro de um aviso (REQ-348): os destaques o dividem em partes. */
const findToast = (text: string | RegExp) =>
  screen.findByText((_, element) => {
    const content = element?.textContent ?? ''
    return (
      element?.className === 'toast__text' &&
      (typeof text === 'string' ? content === text : text.test(content))
    )
  })

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  vi.stubEnv('TZ', 'America/Sao_Paulo')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  sessionStorage.clear()
  resetCombatScenarios()
  server.resetHandlers()
  server.events.removeAllListeners()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient

beforeEach(() => {
  resetQuestScenarios()
  resetKnockoutScenarios()
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

const partyId = partyCreatedFixture.id

function renderParty(id: string = partyId) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/grupo/${id}`]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** As seções dos membros ficam na ficha (REQ-145): abre a do jogador da vez pela lista do grupo. */
async function openHostSheet(): Promise<void> {
  const dialogs = screen.queryAllByRole('dialog')
  if (dialogs.some((d) => d.querySelector('[aria-labelledby^="member-"]')))
    return
  const members = await screen.findByRole('list', { name: 'Membros' })
  const current = within(members)
    .getAllByRole('listitem')
    .find((row) => row.hasAttribute('aria-current'))!
  fireEvent.click(within(current).getByRole('button'))
}

/** Abre o modal de um botão de painel do HUD (REQ-146), se ainda não estiver aberto. */
async function openPanel(
  name: 'Inventário' | 'Pasta TCG',
): Promise<HTMLElement> {
  const open = screen.queryByRole('dialog', { name })
  if (open) return open
  fireEvent.click(await screen.findByRole('button', { name }))
  return screen.getByRole('dialog', { name })
}

/** Os equipamentos em uso do host ficam só na lateral (REQ-304, REQ-309). */
function inUse(name: string | RegExp): HTMLElement {
  const viewer = screen.getByRole('complementary', {
    name: 'Equipamentos em uso',
  })
  return within(viewer).getByRole('button', { name })
}

/** "Guardar {nome}" no menu da carta em uso (REQ-309). */
async function unequipButton(slot: string, name: string): Promise<HTMLElement> {
  await waitFor(() => inUse(new RegExp(`^${slot}: ${name}`)))
  fireEvent.click(inUse(new RegExp(`^${slot}: ${name}`)))
  return screen.getByRole('button', { name: `Guardar ${name}` })
}

/** Inventário e montaria do host (REQ-146). */
async function openInventory(): Promise<void> {
  await openPanel('Inventário')
}

/** Build, pasta de TCG e pasta extra do host (REQ-146). */
async function openFolder(): Promise<void> {
  await openPanel('Pasta TCG')
}

/** Texto da dimensão no alto dos Objetivos (REQ-333). */
async function dimensionText(): Promise<string> {
  const open = screen.queryByRole('dialog', { name: 'Objetivos' })
  if (!open) fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }))
  const text = screen.getByText(/^Dimensão: /).textContent
  if (!open)
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Objetivos' })).getByRole(
        'button',
        { name: 'Fechar' },
      ),
    )
  return text
}

/** Abre a ficha pelo nome na lista de membros do grupo (REQ-145, REQ-333). */
async function openSheet(name: string): Promise<HTMLElement> {
  const open = screen.queryByRole('dialog', { name })
  if (!open) {
    const belt = await screen.findByRole('list', {
      name: 'Membros',
    })
    fireEvent.click(within(belt).getAllByRole('button', { name })[0])
  }
  return screen.findByRole('region', { name })
}

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(): Promise<HTMLElement> {
  const map = await screen.findByRole('region', { name: 'Mapa' })
  fireEvent.click(within(map).getByRole('button', { current: 'location' }))
  const dialogs = await screen.findAllByRole('dialog')
  return dialogs[dialogs.length - 1]
}

/** Zonas ligadas, na lista "Travessias" do popover (REQ-335). */
const crossings = (popover: HTMLElement) =>
  within(within(popover).getByRole('list', { name: 'Travessias' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

/** "Vasculhar" abre o modal com as ferramentas (REQ-353). */
async function openScavenge(): Promise<HTMLElement> {
  const here = await openHere()
  fireEvent.click(
    await within(here).findByRole('button', { name: 'Vasculhar' }),
  )
  return screen.getByRole('group', { name: 'Vasculhar' })
}

/** "Recuperar" é um botão que pede a opção (REQ-139). */
async function openRecover(): Promise<void> {
  await openHere()
  fireEvent.click(screen.getByRole('button', { name: 'Recuperar' }))
}

const status = () => screen.getAllByRole('status')[0]
/** Sai da tela cheia de uma ação da zona (REQ-359). */
const backToMap = () => screen.getByRole('button', { name: 'Voltar ao mapa' })
/** Abre o modal "Menu" do cabeçalho (REQ-143), se ainda não estiver aberto. */
function openMenu(): HTMLElement {
  const open = screen.queryByRole('dialog', { name: 'Menu' })
  if (open) return open
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
  return screen.getByRole('dialog', { name: 'Menu' })
}

/** REQ-341: leva a apresentação do combate direto ao estado recebido. */
async function skipCombat(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
}

/** REQ-340: abre o menu do participante, quando ele aceita ação. */
async function openFighter(list: 'Aliados' | 'Inimigos' = 'Inimigos') {
  const fighter = await waitFor(() => {
    const [button] = within(
      screen.getByRole('list', { name: list }),
    ).getAllByRole('button')
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    return button!
  })
  if (fighter.getAttribute('aria-expanded') !== 'true') fireEvent.click(fighter)
  const name = fighter.querySelector('.fighter__name, .fighter__orb-name')!
  return screen.getByRole('dialog', { name: name.textContent! })
}

/** REQ-340: "Atacar" no menu do primeiro inimigo. */
async function openAttack(): Promise<HTMLElement> {
  return within(await openFighter()).getByRole('button', { name: 'Atacar' })
}

/** Abre o popover "Objetivos" do cabeçalho (REQ-301). */
function openObjectives(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }))
  return screen.getByRole('dialog', { name: 'Objetivos' })
}

const endButton = () =>
  within(openMenu()).getByRole('button', { name: 'Encerrar sessão' })

it('REQ-103 a REQ-105: reenvia a mesma intenção após falha e aplica a nova ordem', async () => {
  const party = partyWithHelpersFixture(3)
  const host = party.members[0]
  const resumed = {
    ...party,
    status: 'inSession',
    members: [
      {
        ...host,
        player: {
          ...host.player,
          availableActions: [
            ...host.player.availableActions,
            'completeDimension',
          ],
        },
      },
      ...party.members.slice(1),
    ],
    turn: { ...party.turn, memberId: host.id },
  }
  const requests: { key: string | null; body: string }[] = []
  let respond!: () => void
  const gate = new Promise<void>((resolve) => {
    respond = resolve
  })
  server.use(
    http.post('*/parties/:id/session', () => HttpResponse.json(resumed)),
    http.post('*/parties/:id/actions', async ({ request }) => {
      requests.push({
        key: request.headers.get('Idempotency-Key'),
        body: await request.text(),
      })
      if (requests.length === 1) {
        await gate
        return HttpResponse.json(internalErrorFixture, { status: 500 })
      }
      return HttpResponse.json({
        ...resumed,
        dimension: {
          ...party.dimension,
          dimensionCardId: nextDimensionFixture.id,
        },
        turnOrder: [...party.turnOrder].reverse(),
        turn: { ...resumed.turn, round: 2 },
        combatUpdates: [],
      })
    }),
  )
  const view = renderParty(party.id)
  const endTurn = () => screen.getByRole('button', { name: 'Encerrar a vez' })
  const order = () => screen.getByRole('list', { name: 'Membros' })
  await openHere()
  fireEvent.click(
    await screen.findByRole('button', { name: /^Concluir dimensão/ }),
  )
  await waitFor(() => expect(requests).toHaveLength(1))
  expect(requests[0].key).toMatch(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i)
  expect(endTurn()).toBeDisabled()
  // REQ-343: com a ação em voo não há o que reenviar nem retomar.
  expect(
    screen.queryByRole('button', { name: /Reenviar ação|Retomar sessão/ }),
  ).toBeNull()
  expect(within(order()).getByText('Lia').closest('li')).toHaveAttribute(
    'aria-current',
    'true',
  )
  expect(screen.getByRole('list', { name: 'Membros' })).toHaveTextContent(
    'Ajudante 1 (IA)',
  )
  respond()
  await screen.findByRole('button', { name: 'Reenviar ação' })
  expect(endTurn()).toBeDisabled()
  expect(endButton()).toBeDisabled()
  view.unmount()
  renderParty(party.id)
  fireEvent.click(await screen.findByRole('button', { name: 'Reenviar ação' }))
  await screen.findByText('Rodada 2', {
    exact: true,
    selector: '.hud-clock__round',
  })
  expect(requests[1]).toEqual(requests[0])
  expect(JSON.parse(requests[1].body)).toEqual({ type: 'completeDimension' })
  await waitFor(async () =>
    expect(await dimensionText()).toBe('Dimensão: Segunda Dimensão'),
  )
  expect(
    within(order())
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual([
    'Ajudante 2 (IA)',
    'Lia (host)',
    'Ajudante 1 (IA)',
    'Ajudante 3 (IA)',
  ]) // REQ-333: de quem jogou antes em diante
  expect(endTurn()).toBeEnabled()
  fireEvent.click(endTurn())
  await waitFor(() => expect(requests).toHaveLength(3))
  expect(requests[2].key).not.toBe(requests[0].key)
  await waitFor(() => expect(endTurn()).toBeEnabled())
})

it('REQ-104: retoma um avanço pendente pela sessão e aplica o congelamento recebido', async () => {
  const party = partyWithHelpersFixture(2)
  const host = party.members[0]
  let opens = 0
  server.use(
    http.post('*/parties/:id/session', () => {
      opens += 1
      const snapshot = {
        ...party,
        status: opens === 1 ? 'inSession' : 'frozen',
        turn: { ...party.turn, memberId: host.id, round: opens },
      }
      return HttpResponse.json(snapshot)
    }),
    http.post('*/parties/:id/actions', () =>
      HttpResponse.json(
        {
          error: {
            code: 'ACTION_ADVANCE_PENDING',
            message: 'Avanço pendente.',
          },
        },
        { status: 409 },
      ),
    ),
  )
  renderParty(party.id)
  const endTurn = await screen.findByRole('button', { name: 'Encerrar a vez' })
  fireEvent.click(endTurn)
  const resume = await screen.findByRole('button', { name: 'Retomar sessão' })
  expect(endTurn).toBeDisabled()
  expect(
    screen.queryByRole('button', { name: 'Reenviar ação' }),
  ).not.toBeInTheDocument()
  fireEvent.click(resume)
  await waitFor(() =>
    expect(within(openMenu()).getByText('Congelado')).toBeInTheDocument(),
  )
  fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
  expect(
    screen.getByText('Rodada 2', {
      exact: true,
      selector: '.hud-clock__round',
    }),
  ).toBeVisible()
  expect(endTurn).toBeDisabled()
})

it.each([
  'session',
  'stale session',
  'action',
  'stale action',
  'legacy action',
])(
  'REQ-109: recupera %s com a chave original e a revisão atual',
  async (scenario) => {
    const initial = helperPresentation(1)
    const recovered = helperPresentation(2)
    const openingLost = scenario.endsWith('session')
    const stale = scenario.startsWith('stale') || scenario === 'legacy action'
    const current = stale ? helperPresentation(3).party : recovered.party
    const openings: (string | null)[] = []
    const actions: { key: string | null; body: string }[] = []
    let reads = 0
    server.use(
      http.post('*/parties/:id/session', ({ request }) => {
        openings.push(request.headers.get('Idempotency-Key'))
        if (openings.length === 1) {
          return openingLost
            ? HttpResponse.error()
            : HttpResponse.json({ ...initial.party, domainEvents: [] })
        }
        return HttpResponse.json({
          ...recovered.party,
          domainEvents: recovered.domainEvents,
        })
      }),
      http.get('*/parties/:id', () => {
        reads++
        return HttpResponse.json(
          scenario === 'action' ? recovered.party : current,
        )
      }),
      http.post('*/parties/:id/actions', async ({ request }) => {
        actions.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.text(),
        })
        return actions.length === 1
          ? HttpResponse.error()
          : HttpResponse.json({
              ...recovered.party,
              revision:
                scenario === 'legacy action' ? 0 : recovered.party.revision,
              domainEvents:
                scenario === 'legacy action' ? [] : recovered.domainEvents,
              combatUpdates: recovered.combatUpdates,
            })
      }),
    )
    const view = renderParty(initial.party.id)
    const pass = () => screen.getByRole('button', { name: 'Encerrar a vez' })
    if (openingLost) {
      await screen.findByRole('button', { name: 'Retomar sessão' })
      view.unmount()
      renderParty(initial.party.id)
    } else {
      fireEvent.click(
        await screen.findByRole('button', { name: 'Encerrar a vez' }),
      )
      await screen.findByRole('button', { name: 'Reenviar ação' })
      if (!stale)
        fireEvent.click(screen.getByRole('button', { name: 'Retomar sessão' }))
    }

    if (!stale)
      fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    if (openingLost)
      await screen.findByRole('button', { name: 'Encerrar a vez' })
    expect(openings[0]).toMatch(/^[\da-f-]{36}$/i)
    if (openingLost) {
      expect(openings).toEqual([openings[0], openings[0]])
      expect(reads).toBe(1)
    } else {
      if (!stale) expect(openings[1]).not.toBe(openings[0])
      fireEvent.click(
        await screen.findByRole('button', { name: 'Reenviar ação' }),
      )
      await waitFor(() => expect(pass()).toBeEnabled())
      expect(actions).toEqual([actions[0], actions[0]])
      expect(reads).toBe(stale ? 1 : 2)
    }
    expect(
      screen.getByText(`Rodada ${current.turn.round}`, {
        exact: true,
        selector: '.hud-clock__round',
      }),
    ).toBeVisible()
    expect(
      screen.queryByRole('group', { name: 'Vez dos ajudantes' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('list', { name: 'Transições de combate' }),
    ).not.toBeInTheDocument()
  },
)

it('REQ-63: salva a Urbana atual, mantém o estado em uma recusa e recupera o ponto ao reabrir', async () => {
  const id = 'fixture.knockout-spawn'
  const view = renderParty(id)
  const save = () =>
    screen.getByRole('button', { name: 'Salvar ponto de respawn' })
  await openHostSheet()
  expect(
    await screen.findByText('Ponto de respawn: Porto Cinzento'),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Vila do Retorno/ }))
  fireEvent.click(
    screen.getByRole('button', { name: 'Movimentar para Vila do Retorno' }),
  )
  await screen.findByText('Zona atual: Vila do Retorno')
  fireEvent.click(save())
  expect(
    await screen.findByText('Ponto de respawn: Vila do Retorno'),
  ).toBeVisible()
  const turn = screen.getByRole('region', { name: 'A vez' })
  expect(turn).toHaveTextContent('1 ponto de ação')

  server.use(
    http.post('*/parties/:id/actions', async ({ request }) => {
      expect(await request.json()).toEqual({ type: 'saveRespawnPoint' })
      return HttpResponse.json(
        {
          error: {
            code: 'ACTION_NOT_ALLOWED',
            message: 'O ponto não pôde ser salvo.',
            details: { reason: 'noActionPoints' },
          },
        },
        { status: 409 },
      )
    }),
  )
  fireEvent.click(save())
  await screen.findByText('O ponto não pôde ser salvo.')
  expect(turn).toHaveTextContent('1 ponto de ação')
  server.resetHandlers()
  fireEvent.click(save())
  await waitFor(() => expect(turn).toHaveTextContent('0 pontos de ação'))
  expect(
    screen.queryByRole('button', { name: 'Salvar ponto de respawn' }),
  ).toBeNull()
  view.unmount()
  queryClient.clear()
  renderParty(id)
  await openHostSheet()
  expect(
    await screen.findByText('Ponto de respawn: Vila do Retorno'),
  ).toBeVisible()
})

it.each([
  ['heal', 'Desistir'],
  ['reflection', 'Atacar'],
])(
  'REQ-64: reabre a escolha com o membro caído e apresenta o respawn (%s)',
  async (scenario, action) => {
    const id = 'fixture.knockout-' + scenario
    const view = renderParty(id)
    if (scenario === 'heal') {
      fireEvent.click(await screen.findByRole('button', { name: action }))
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    } else {
      fireEvent.click(await openAttack())
      await skipCombat()
    }
    await screen.findByRole('region', { name: 'Recompensa pendente' })
    await openHostSheet()
    expect(
      screen.getByText('Caído · aguardando a escolha de recompensa'),
    ).toBeVisible()
    expect(screen.getByText(/Vida 0\//)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Encerrar a vez' })).toBeNull()
    fireEvent.click(endButton())
    expect(await screen.findByText('Sessão encerrada.')).toBeVisible()
    view.unmount()
    queryClient.clear()
    renderParty(id)
    const reward = await screen.findByRole('region', {
      name: 'Recompensa pendente',
    })
    await openHostSheet()
    fireEvent.click(within(reward).getByRole('button', { name: 'Deixar' }))
    expect(
      await screen.findByText(/Retornou a Vila do Retorno com 2 PV/),
    ).toBeVisible()
    expect(screen.getByText('Rodada 8')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Encerrar a vez' })).toBeEnabled()
    expect(screen.queryByText(/Caído ·/)).toBeNull()
  },
)

it('REQ-64: a doação fatal fora de combate mostra a vez jogável com a recarga e a duração projetadas', async () => {
  renderParty('fixture.knockout-donation')
  await openHostSheet()
  expect(await screen.findByText(/Duas rodadas/)).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Salvar ponto de respawn' }),
  ).toBeNull()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Usar habilidade' }),
  )
  expect(await screen.findByText('Rodada 8')).toBeVisible()
  expect(screen.queryByText(/Duas rodadas/)).toBeNull()
  const focus = await screen.findByRole('group', {
    name: 'Preparar habilidade · focus',
  })
  expect(
    within(focus).getByRole('button', { name: 'Usar habilidade' }),
  ).toBeEnabled()
})

it.each([
  ['fatal-payment', 'Pagar requisito'],
  ['defeat', 'Encerrar turno'],
  ['reflection-auto', 'Atacar'],
])(
  'REQ-64: mostra o desfecho e mantém o resumo após recarga (%s)',
  async (scenario, action) => {
    const id = 'fixture.knockout-' + scenario
    const view = renderParty(id)
    if (scenario === 'fatal-payment') {
      const life = (
        await screen.findByText(/Doe 2 PV/, { selector: 'span' })
      ).closest('li')!
      fireEvent.click(within(life).getByRole('button', { name: action }))
    } else {
      fireEvent.click(
        action === 'Atacar'
          ? await openAttack()
          : await screen.findByRole('button', { name: action }),
      )
      await skipCombat()
    }
    await openHostSheet()
    const summary = await screen.findByRole('region', {
      name: 'Último nocaute',
    })
    expect(summary).toHaveTextContent('Vila do Retorno')
    expect(summary).toHaveTextContent('2 PV')
    expect(summary).toHaveTextContent('Pico 1 · Vigor 5 · Ouro da bolsa 3')
    expect(screen.getByText('Rodada 8')).toBeVisible()
    expect(screen.getByText('Vida 2/21')).toBeVisible()
    expect(screen.getByText('Vigor 4')).toBeVisible()
    if (scenario === 'fatal-payment') {
      expect(screen.getByText('Pico 8')).toBeVisible()
      expect(screen.getByText(/Ouro 29 \(bolsa/)).toBeVisible()
    }
    const before = summary.textContent
    view.unmount()
    queryClient.clear()
    renderParty(id)
    await openHostSheet()
    expect(
      await screen.findByRole('region', { name: 'Último nocaute' }),
    ).toHaveTextContent(before!)
  },
)

it('REQ-59: abre a recompensa de Vasculhar com 0 PA e mostra a devolução ao deck', async () => {
  renderParty('party-vasculhar-sem-espaco')
  await openScavenge()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Vasculhar Peixe Prateado' }),
  )
  const reward = await screen.findByRole('region', {
    name: 'Recompensa pendente',
  })
  expect(
    within(reward).getByText('1× Peixe Prateado para o inventário.'),
  ).toBeVisible()
  expect(status()).toHaveTextContent('aguarda uma escolha')
  fireEvent.click(within(reward).getByRole('button', { name: 'Deixar' }))
  expect(
    await findToast('Peixe Prateado voltou ao deck de recompensas.'),
  ).toBeInTheDocument()
  expect(status()).toHaveTextContent('Você deixou Peixe Prateado.')
})

it.each([
  ['party-vasculhar-pilha', 'Você achou Minério de Ferro.'],
  [
    'party-vasculhar-vazio',
    'Minério de Ferro não estava no deck de recompensas.',
  ],
])(
  'REQ-59: %s apresenta a entrega retornada pelo Vasculhar',
  async (id, result) => {
    renderParty(id)
    await openScavenge()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Vasculhar Minério de Ferro' }),
    )
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('status')
          .some(({ textContent }) => textContent === result),
      ).toBe(true),
    )
    expect(
      screen.queryByRole('region', { name: 'Recompensa pendente' }),
    ).not.toBeInTheDocument()
  },
)

it('REQ-59: restaura a pendência pelo GET e envia o lote escolhido sem perder a seleção após recusa', async () => {
  const id = partyScavengePendingFixture.id
  const requests: unknown[] = []
  server.use(
    http.post(`*/parties/${id}/session`, () =>
      HttpResponse.json(partyScavengePendingFixture),
    ),
    http.get(`*/parties/${id}`, () =>
      HttpResponse.json({
        ...partyScavengePendingFixture,
        pendingRewards: [
          { ...partyScavengePendingFixture.pendingRewards[0], id: 'restored' },
        ],
      }),
    ),
    http.post(`*/parties/${id}/actions`, async ({ request }) => {
      requests.push(await request.json())
      return HttpResponse.json(
        {
          error: {
            code: 'ACTION_NOT_ALLOWED',
            message: 'O lote não libera espaço.',
            details: { reason: 'rewardDoesNotFit' },
          },
        },
        { status: 409 },
      )
    }),
  )
  renderParty(id)
  const discard = await screen.findByLabelText(
    'Descartar Minério de Ferro (Inventário)',
  )
  fireEvent.change(discard, { target: { value: '1' } })
  fireEvent.click(screen.getByRole('button', { name: 'Manter' }))
  expect(
    await screen.findByText('O lote não libera espaço.'),
  ).toBeInTheDocument()
  expect(discard).toHaveValue('1')
  expect(requests).toEqual([
    {
      type: 'resolveReward',
      rewardId: 'restored',
      choice: 'keep',
      discard: [{ cardId: 'fixture.iron-ore', space: 'inventory', copies: 1 }],
    },
  ])
})

it('REQ-59: ao vencer o prazo busca a transição no GET sem enviar Deixar', async () => {
  const id = partyScavengePendingFixture.id
  const decisionDeadlineAt = new Date(Date.now() + 1000).toISOString()
  const pending = {
    ...partyScavengePendingFixture,
    pendingRewards: [
      { ...partyScavengePendingFixture.pendingRewards[0], decisionDeadlineAt },
    ],
  }
  const action = vi.fn()
  let reads = 0
  server.use(
    http.post(`*/parties/${id}/session`, () => HttpResponse.json(pending)),
    http.get(`*/parties/${id}`, () =>
      HttpResponse.json(++reads === 1 ? pending : partyScavengeLeftFixture),
    ),
    http.post(`*/parties/${id}/actions`, () => {
      action()
      return HttpResponse.json(partyScavengeLeftFixture)
    }),
  )
  renderParty(id)
  expect(await screen.findByText(/Prazo da escolha/)).toBeInTheDocument()
  expect(
    await findToast('Peixe Prateado voltou ao deck de recompensas.'),
  ).toBeInTheDocument()
  expect(action).not.toHaveBeenCalled()
})

it('REQ-57: inicia em antecipação e revela a carta', async () => {
  renderParty('party-evento-aleatorio')
  await openHere()
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar evento' }))
  const reveal = await screen.findByRole('button', { name: 'Revelar carta' })
  expect(
    screen.queryByRole('heading', { name: 'Carroça na estrada' }),
  ).not.toBeInTheDocument()
  fireEvent.click(reveal)
  expect(
    await screen.findByRole('heading', { name: 'Carroça na estrada' }),
  ).toBeInTheDocument()
})

it('REQ-57: ao reabrir usa a escolha carregada pelo GET', async () => {
  const { party } = eventScenarios['party-evento-revelado']!
  const encounter = party.randomEventEncounter!
  server.use(
    http.get('*/parties/party-evento-revelado', () =>
      HttpResponse.json({
        ...party,
        randomEventEncounter: {
          ...encounter,
          card: { ...encounter.card!, title: 'Carroça recuperada' },
        },
      }),
    ),
  )
  renderParty('party-evento-revelado')
  expect(
    await screen.findByRole('heading', { name: 'Carroça recuperada' }),
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Revelar carta' }),
  ).not.toBeInTheDocument()
})

/** REQ-336: Enter na carta da mão abre o mini menu com o pagamento. */
async function payWith(copyId: string) {
  const card = await waitFor(() => {
    const node = document.querySelector<HTMLElement>(
      `[data-payment-copy="${copyId}"] .detail-card`,
    )
    expect(node).not.toBeNull()
    return node!
  })
  fireEvent.keyDown(card, { key: 'Enter' })
  const pay = screen.getByRole('button', { name: 'Pagar com esta carta' })
  await waitFor(() => expect(pay).toBeEnabled())
  fireEvent.click(pay)
}

it('REQ-58 e REQ-336: "Pagar com esta carta" envia o ID da cópia e segue disponível após recusa de mínimo', async () => {
  const requests: unknown[] = []
  server.use(
    http.post(
      '*/parties/party-evento-copia-recusada/actions',
      async ({ request }) => {
        requests.push(await request.json())
        return HttpResponse.json(eventMinimumNotMetFixture, { status: 409 })
      },
    ),
  )
  renderParty('party-evento-copia-recusada')
  await payWith('h2')
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(
    await screen.findByText('Vigor — mínimo 5, atual 4'),
  ).toBeInTheDocument()
  expect(requests).toEqual([
    {
      type: 'payEventRequirement',
      encounterId: 'e1',
      requirementId: 'attrs',
      payment: { handCards: ['h2'] },
    },
  ])
  expect(document.querySelector('[data-payment-copy="h2"]')).not.toBeNull()
})

it('REQ-57: ativa consumível com 0 PA e oculta a ativação e a fuga após pagamento', async () => {
  const requests: unknown[] = []
  server.use(
    http.post(
      '*/parties/party-evento-consumivel/actions',
      async ({ request }) => {
        const body = await request.clone().json()
        requests.push(body)
        if (
          body &&
          typeof body === 'object' &&
          'type' in body &&
          body.type === 'payEventRequirement'
        )
          return HttpResponse.json(partyPartialEventFixture)
      },
    ),
  )
  renderParty('party-evento-consumivel')
  await openHostSheet()
  const activate = await screen.findByRole('button', { name: /Ativar Poção/ })
  await waitFor(() => expect(activate).toBeEnabled())
  fireEvent.click(activate)
  fireEvent.click(screen.getByRole('button', { name: 'Sim' }))
  expect(await screen.findByText(/^Vida 15\//)).toBeInTheDocument()
  expect(requests[0]).toEqual({
    type: 'prepare',
    operation: 'activate',
    cardId: 'fixture.healing-potion',
    effectIndex: 0,
  })

  await payWith('h2')
  // T-406: a carta paga aparece só na área de pagamento, sem identificadores.
  expect(await screen.findByText(/^Paga: /)).toBeInTheDocument()
  expect(document.body).not.toHaveTextContent(/\bh2\b|attrs/)
  expect(screen.queryByText('Solte aqui para pagar')).toBeNull()
  expect(
    screen.queryByRole('button', { name: /Ativar Poção/ }),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Fugir' }),
  ).not.toBeInTheDocument()
})

it('REQ-58: sorteia sem payment, atualiza o saldo e mostra a carta paga', async () => {
  renderParty('party-evento-descarte-aleatorio')
  const pay = await screen.findByRole('button', { name: 'Pagar requisito' })
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  fireEvent.click(pay)
  expect(await screen.findByText('Falta 1 carta')).toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'Cartas pagas' })).toHaveTextContent(
    'Paga: ',
  )
})

it('REQ-58 e REQ-336: seleciona, tira e envia todas as cópias da manipulação em uma parte', async () => {
  const encounter = partyEncounterFixture.randomEventEncounter!
  const party: Party = {
    ...partyEncounterFixture,
    randomEventEncounter: {
      ...encounter,
      card: {
        ...encounter.card!,
        requirements: [
          {
            id: 'move-hand',
            kind: 'manipulateAttributeCards',
            mode: 'handToTop',
            count: 2,
            minimum: null,
            text: 'Mova duas cartas ao topo.',
          },
        ],
      },
      requirements: [
        {
          ...encounter.requirements[0]!,
          requirementId: 'move-hand',
          remaining: { copies: 2 },
        },
      ],
    },
  }
  const requests: unknown[] = []
  server.use(
    http.get('*/parties/party-evento-revelado', () => HttpResponse.json(party)),
    http.post(
      '*/parties/party-evento-revelado/actions',
      async ({ request }) => {
        requests.push(await request.json())
        return HttpResponse.json(party)
      },
    ),
  )
  renderParty('party-evento-revelado')
  await payWith('h2')
  fireEvent.click(
    screen.getByRole('button', { name: /^Tirar .* do pagamento$/ }),
  )
  expect(
    screen.queryByRole('list', { name: 'Cartas escolhidas' }),
  ).not.toBeInTheDocument()
  await payWith('h1')
  const pay = screen.getByRole('button', { name: 'Pagar requisito' })
  expect(pay).toBeDisabled()
  await payWith('h2')
  fireEvent.click(pay)
  await waitFor(() =>
    expect(requests).toEqual([
      {
        type: 'payEventRequirement',
        encounterId: 'e1',
        requirementId: 'move-hand',
        payment: { handCards: ['h1', 'h2'] },
      },
    ]),
  )
})

it.each([
  [
    'party-evento-minimo-ok',
    'Resolver evento',
    null,
    'Êxito',
    'Reposição0 de 0',
  ],
  [
    'party-evento-minimo',
    'Desistir',
    'Confirmar',
    'Revés por desistência',
    'Reposição1 de 1',
  ],
  [
    'party-evento-fuga-sem-pa',
    'Fugir',
    'Confirmar',
    'Revés por falha na fuga',
    'Dívida de PA na próxima vez: 1',
  ],
])(
  'REQ-58: %s apresenta o resultado confirmado pelo backend',
  async (id, action, confirm, title, detail) => {
    renderParty(id)
    fireEvent.click(await screen.findByRole('button', { name: action }))
    if (confirm) {
      expect(
        screen.queryByRole('region', { name: 'Resultado do último evento' }),
      ).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: confirm }))
    }
    const result = await screen.findByRole('region', {
      name: 'Resultado do último evento',
    })
    expect(
      within(result).getByRole('heading', { name: title }),
    ).toBeInTheDocument()
    expect(result).toHaveTextContent(detail)
  },
)

it.each([
  ['party-evento-minimo', 'Desistir', /coisa ruim/],
  ['party-evento-fuga-sem-pa', 'Fugir', /de Vigor, com ou sem sucesso/],
])(
  'REQ-337: %s explica "%s" e só "Confirmar" envia',
  async (id, action, explanation) => {
    const requests: unknown[] = []
    server.use(
      http.post(`*/parties/${id}/actions`, async ({ request }) => {
        requests.push(await request.clone().json())
      }),
    )
    renderParty(id)
    const button = await screen.findByRole('button', { name: action })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)
    const popover = screen.getByRole('dialog', { name: `${action} do evento?` })
    expect(popover).toHaveTextContent(explanation)
    fireEvent.click(within(popover).getByRole('button', { name: 'Cancelar' }))
    expect(popover).not.toBeInTheDocument()
    expect(button).toHaveFocus()
    fireEvent.click(button)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(requests).toEqual([])
    fireEvent.click(button)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(
      await screen.findByRole('region', { name: 'Resultado do último evento' }),
    ).toBeInTheDocument()
    expect(requests).toHaveLength(1)
  },
)

it('REQ-54: preserva estado e pagamento na recusa e limpa a escolha após sucesso', async () => {
  const member = partyEffectsReadyFixture.members[0]!
  const ready: Party = {
    ...partyEffectsReadyFixture,
    members: [
      {
        ...member,
        player: {
          ...member.player,
          activatableEffects: [
            {
              ...member.player.activatableEffects[0]!,
              handPayment: { count: 1, text: 'Escolha uma carta da mão.' },
            },
          ],
        },
      },
    ],
  }
  const updated = {
    ...ready,
    members: [
      {
        ...ready.members[0]!,
        player: { ...ready.members[0]!.player, health: 22, gold: 10 },
      },
    ],
  }
  let requests = 0
  server.use(
    http.post('*/parties/:partyId/session', () => HttpResponse.json(ready)),
    http.post('*/parties/:partyId/actions', async ({ request }) => {
      expect(await request.json()).toEqual({
        type: 'prepare',
        operation: 'activate',
        cardId: 'fixture.healing-potion',
        effectIndex: 0,
        payment: { handCards: [member.player.hand[0]] },
      })
      requests += 1
      if (requests === 1) {
        return HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Pagamento recusado.',
              details: { reason: 'paymentInvalid' },
            },
          },
          { status: 409 },
        )
      }
      if (requests === 2) return HttpResponse.json({})
      return HttpResponse.json(updated)
    }),
  )
  renderParty(ready.id)
  await openHostSheet()
  const activate = await screen.findByRole('button', {
    name: 'Ativar Poção de Cura — efeito 1',
  })
  const choice = within(
    screen.getByRole('region', { name: 'Ativar efeitos' }),
  ).getAllByRole('checkbox')[0]!
  await waitFor(() => expect(choice).toHaveAccessibleName(/cópia 1/))
  fireEvent.click(choice)
  fireEvent.click(activate)
  fireEvent.click(screen.getByRole('button', { name: 'Sim' }))
  await waitFor(() => expect(status()).toHaveTextContent('Pagamento recusado.'))
  expect(screen.getByText('Vida 17/22')).toBeInTheDocument()
  expect(choice).toBeChecked()
  fireEvent.click(activate)
  fireEvent.click(screen.getByRole('button', { name: 'Sim' }))
  await waitFor(() =>
    expect(status()).toHaveTextContent(
      'Servidor indisponível. Tente novamente.',
    ),
  )
  expect(choice).toBeChecked()
  fireEvent.click(activate)
  fireEvent.click(screen.getByRole('button', { name: 'Sim' }))
  await waitFor(() => expect(status()).toHaveTextContent('Efeito ativado.'))
  expect(screen.getByText('Vida 22/22')).toBeInTheDocument()
  expect(screen.getByText(/Ouro 10/)).toBeInTheDocument()
  expect(choice).not.toBeChecked()
  expect(activate).toBeDisabled()
})

describe('REQ-16: grupo em sessão', () => {
  it('REQ-16: ao abrir envia POST …/session e mostra "Abrindo o grupo…"', async () => {
    let calls = 0
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/session', async ({ params }) => {
        expect(params.partyId).toBe(partyId)
        calls += 1
        await gate
        return HttpResponse.json(partyInSessionFixture)
      }),
    )
    renderParty()
    await waitFor(() => expect(calls).toBeGreaterThan(0))
    expect(status()).toHaveTextContent('Abrindo o grupo…')
    release()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
  })

  it('REQ-16: com 200 mostra nome, membros com host, situação, data, botão e placeholder', async () => {
    renderParty()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Os Teimosos' }),
    ).toBeInTheDocument()
    const members = screen.getByRole('list', { name: 'Membros' })
    expect(within(members).getAllByRole('listitem')).toHaveLength(1)
    expect(within(members).getByRole('listitem')).toHaveTextContent(
      'Lia (host)',
    )
    openMenu()
    expect(screen.getByText('Em sessão')).toBeInTheDocument()
    expect(screen.getByText('Salvo em 14/11/2026 18:30')).toBeInTheDocument()
    expect(endButton()).toBeEnabled()
    expect(
      screen.queryByText('A partida começa na próxima etapa do jogo.'),
    ).not.toBeInTheDocument()
    await waitFor(() => expect(status()).toHaveTextContent(''))
  })

  it('REQ-16: situação "Pausado" vem do status recebido', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json(partyCreatedFixture),
      ),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    expect(within(openMenu()).getByText('Pausado')).toBeInTheDocument()
  })

  it('REQ-16: "Encerrar sessão" envia o pedido com o botão desabilitado e, com 200, volta a / com "Sessão encerrada."', async () => {
    let ended = false
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/session/end', async () => {
        ended = true
        await gate
        return HttpResponse.json({ ...partyInSessionFixture, status: 'idle' })
      }),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    fireEvent.click(endButton())
    await waitFor(() => expect(ended).toBe(true))
    expect(endButton()).toBeDisabled()
    release()

    const games = await screen.findByRole('region', { name: 'Seus jogos' })
    expect(within(games).getByRole('status')).toHaveTextContent(
      'Sessão encerrada.',
    )
  })

  it('REQ-16: 404 ao abrir mostra a message e "Voltar ao início"', async () => {
    renderParty('nope')
    await waitFor(() =>
      expect(status()).toHaveTextContent('Grupo não encontrado.'),
    )
    expect(
      screen.getByRole('link', { name: 'Voltar ao início' }),
    ).toHaveAttribute('href', '/')
    expect(
      screen.queryByRole('button', { name: 'Encerrar sessão' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-16: 404 ao encerrar mostra a message e "Voltar ao início"', async () => {
    server.use(
      http.post('*/parties/:partyId/session/end', () =>
        HttpResponse.json(
          {
            error: {
              code: 'PARTY_NOT_FOUND',
              message: 'Grupo não encontrado.',
            },
          },
          { status: 404 },
        ),
      ),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    fireEvent.click(endButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent('Grupo não encontrado.'),
    )
    expect(
      screen.getByRole('link', { name: 'Voltar ao início' }),
    ).toBeInTheDocument()
  })

  it('REQ-16: 409 ao encerrar mostra a message, sem "Voltar ao início"', async () => {
    server.use(
      http.post('*/parties/:partyId/session/end', () =>
        HttpResponse.json(partySessionNotActiveFixture, { status: 409 }),
      ),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    fireEvent.click(endButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Não há sessão em andamento neste grupo.',
      ),
    )
    expect(
      screen.queryByRole('link', { name: 'Voltar ao início' }),
    ).not.toBeInTheDocument()
    expect(endButton()).toBeEnabled()
  })

  it('REQ-16: outro erro §1.4 ao abrir mostra a message', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderParty()
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
  })

  it('REQ-16: falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.error()),
    )
    renderParty()
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-16: resposta fora do contrato mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/session/end', () =>
        HttpResponse.json({ id: 1 }),
      ),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    fireEvent.click(endButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-44: inventário, equipamentos e bolsa na tela do grupo', () => {
  const items = (list: HTMLElement) =>
    within(list)
      .getAllByRole('listitem')
      .map((li) => li.textContent)

  it('REQ-44: "Ouro {gold} (bolsa para {purseCapacity})"', async () => {
    renderParty()
    const section = await openSheet('Lia')
    expect(
      within(section).getByText('Ouro 10 (bolsa para 300)'),
    ).toBeInTheDocument()
  })

  it('REQ-44: "Modificadores" mostra effectiveModifiers e, logo depois, "Modificadores da classe" mostra modifiers', async () => {
    renderParty()
    const section = await openSheet('Lia')
    const effective = within(section).getByRole('list', {
      name: 'Modificadores',
    })
    const own = within(section).getByRole('list', {
      name: 'Modificadores da classe',
    })
    expect(items(effective)).toEqual([
      '6 Ataque',
      '5 Defesa',
      '49 Precisão',
      '16 Esquiva',
      '8 Celeridade',
      '0 Perfuração',
      '0 Reflexão',
    ])
    expect(items(own)).toEqual([
      '6 Ataque',
      '5 Defesa',
      '45 Precisão',
      '15 Esquiva',
      '8 Celeridade',
      '0 Perfuração',
      '0 Reflexão',
    ])
    expect(effective.nextElementSibling).toBe(own)
  })

  it('REQ-309: "Inventário" não repete os equipamentos; vazio, mostra "Inventário vazio." e um bloco vazio por slot da capacidade', async () => {
    renderParty()
    const section = await openPanel('Inventário')
    expect(
      within(section).queryByRole('heading', { name: 'Equipamentos' }),
    ).not.toBeInTheDocument()
    expect(
      within(section).queryByRole('list', { name: 'Equipamentos' }),
    ).not.toBeInTheDocument()
    expect(within(section).getByText('Inventário vazio.')).toBeInTheDocument()
    const grid = within(section).getByRole('list', {
      name: 'Inventário (0 de 10 slots)',
    })
    expect(within(grid).queryAllByRole('listitem')).toHaveLength(0)
    expect(grid.querySelectorAll('.inventory-grid__empty')).toHaveLength(10)
  })

  it('REQ-44: o inventário lista "{quantity}× {nome}" por slot na ordem recebida; slot ocupado mostra o nome da carta', async () => {
    const [gear] = partyGearInSessionFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyGearInSessionFixture,
          members: [
            {
              ...gear,
              player: {
                ...gear.player,
                // Sem `prepare`: o texto do item sem os botões do REQ-45.
                availableActions: ['move', 'endTurn'],
                equipment: {
                  ...gear.player.equipment,
                  shield: 'fixture.oak-shield',
                },
                equipmentStates: {
                  ...gear.player.equipmentStates,
                  shield: standardEquipmentState,
                },
              },
            },
          ],
        } satisfies Party),
      ),
    )
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    const inventory = await screen.findByRole('list', {
      name: 'Inventário (5 de 10 slots)',
    })
    await waitFor(() =>
      expect(items(inventory)).toEqual([
        '1× Lâmina do Crepúsculo, Principal: Ataque',
        '1× Escudo de Carvalho, Principal: Defesa',
        '1× Elmo de Ferro, Principal: Defesa',
        '1× Varinha Arcana, Principal: Ataque',
        '2× Poção de Cura',
      ]),
    )
    expect(screen.queryByText('Inventário vazio.')).not.toBeInTheDocument()
    expect(inUse('Escudo: Escudo de Carvalho')).toBeInTheDocument()
    // REQ-309: um bloco com arte por slot ocupado e vazios até a capacidade.
    for (const tile of within(inventory).getAllByRole('listitem'))
      expect(tile.querySelector('img')).not.toBeNull()
    expect(inventory.querySelectorAll('.inventory-grid__empty')).toHaveLength(5)
  })
})

describe('REQ-30: partida preparada na tela do grupo', () => {
  const lia = partyInSessionFixture.members[0]

  it('REQ-30: mostra dimensão, cidade inicial e "Membros" na ordem recebida', async () => {
    const second = {
      ...lia,
      id: 'member-bo',
      characterName: 'Bo',
      isHost: false,
    }
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [lia, second],
          turnOrder: [second.id, lia.id],
        }),
      ),
    )
    renderParty()
    await screen.findByRole('list', { name: 'Membros' })
    await waitFor(async () =>
      expect(await dimensionText()).toBe('Dimensão: Dimensão de Teste'),
    )
    expect(
      within(openMenu()).getByText('Cidade inicial: Porto Cinzento'),
    ).toBeInTheDocument()
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
    const order = screen.getByRole('list', { name: 'Membros' })
    expect(
      within(order)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Lia (host)', 'Bo'])
  })

  it('REQ-30: a seção do membro mostra classe com trava, números recebidos, modificadores, zonas e contagens', async () => {
    renderParty()
    const section = await openSheet('Lia')
    await within(section).findByText('Zona atual: Porto Cinzento')
    expect(
      within(section).getByText('Classe: Guerreiro (trava cumprida)'),
    ).toBeInTheDocument()
    expect(within(section).getByText('Vida 22/22')).toBeInTheDocument()
    expect(within(section).getByText('Vida base 20')).toBeInTheDocument()
    expect(within(section).getByText('Pico 10')).toBeInTheDocument()
    expect(within(section).getByText('Vigor 10')).toBeInTheDocument()
    // REQ-44 alinha o ouro e os modificadores (testados no describe do REQ-44).
    expect(
      within(section).getByText('Ouro 10 (bolsa para 300)'),
    ).toBeInTheDocument()
    expect(
      within(section).getByText('Ponto de respawn: Porto Cinzento'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Deck: 53 cartas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Descarte: 0 cartas' }),
    ).toBeInTheDocument()
  })

  it('REQ-30: "(trava não cumprida)" conforme deckLockMet', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [
            {
              ...lia,
              player: {
                ...lia.player,
                playerClasses: [{ playerClass: 'warrior', deckLockMet: false }],
              },
            },
          ],
        }),
      ),
    )
    renderParty()
    await openHostSheet()
    expect(
      await screen.findByText('Classe: Guerreiro (trava não cumprida)'),
    ).toBeInTheDocument()
  })

  it('REQ-30 e REQ-196: "Mão (7)" mostra cada carta completa na ordem recebida, repetidas repetidas, uma consulta por id distinto', async () => {
    const asked: string[] = []
    server.events.on('request:start', ({ request }) => {
      const match = /\/catalog\/cards\/([^/?]+)$/.exec(
        new URL(request.url).pathname,
      )
      if (match) asked.push(decodeURIComponent(match[1]))
    })
    renderParty()
    const hand = await screen.findByRole('region', { name: 'Mão (7)' })
    await waitFor(() =>
      expect(within(hand).getAllByRole('article')).toHaveLength(7),
    )
    expect(
      within(hand)
        .getAllByRole('article')
        .map((card) => within(card).getByRole('heading').textContent),
    ).toEqual([
      'Força',
      'Resistência',
      'Força',
      'Força',
      'Resistência',
      'Resistência',
      'Força',
    ])
    // REQ-196: a mão usa o frame de carta PSX
    expect(
      within(hand)
        .getAllByRole('article')
        .every((card) => card.classList.contains('ma-card-root')),
    ).toBe(true)
    expect(asked).toEqual([...new Set(asked)])
  })

  it('REQ-310: "Pasta TCG" abre na build, um bolso por cópia, e a pasta vazia só tem bolsos vazios', async () => {
    renderParty()
    await openFolder()
    const dialog = screen.getByRole('dialog', { name: 'Pasta TCG' })
    expect(
      within(dialog).getByRole('button', { name: 'Build (60 cartas)' }),
    ).toHaveAttribute('aria-pressed', 'true')
    const first = within(dialog).getByRole('list', { name: 'Página 1' })
    await waitFor(() =>
      expect(
        within(first).getAllByRole('group', { name: 'Resistência' }),
      ).toHaveLength(9),
    )
    expect(within(dialog).getByText('Páginas 1–2 de 8')).toBeInTheDocument()
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Pasta (0 de 30)' }),
    )
    expect(within(dialog).queryByRole('group', { name: 'Força' })).toBeNull()
    expect(within(dialog).getByText('Páginas 1–2 de 4')).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('button', { name: /^Pasta extra/ }),
    ).toBeNull()
  })

  it('REQ-40: a pasta com entradas ocupa um bolso por cópia, na ordem recebida (REQ-310)', async () => {
    const [lia] = partyInSessionFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [
            {
              ...lia,
              player: {
                ...lia.player,
                tcgFolder: [
                  { cardId: 'fixture.strength-basic', copies: 2 },
                  { cardId: 'fixture.endurance-basic', copies: 1 },
                ],
              },
            },
          ],
        } satisfies Party),
      ),
    )
    renderParty()
    await openFolder()
    fireEvent.click(screen.getByRole('button', { name: 'Pasta (3 de 30)' }))
    const first = screen.getByRole('list', { name: 'Página 1' })
    await waitFor(() =>
      expect(
        [...first.children]
          .map((li) => li.firstElementChild?.getAttribute('aria-label'))
          .filter(Boolean),
      ).toEqual(['Força', 'Força', 'Resistência']),
    )
  })

  it('REQ-30: com os nomes ainda não recebidos, mostra "Carregando a partida…"', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.get('*/catalog/classes', async () => {
        await gate
        return HttpResponse.json([])
      }),
    )
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    expect(status()).toHaveTextContent('Carregando a partida…')
    release()
    await waitFor(() => expect(status()).toHaveTextContent(''))
  })

  it('REQ-30: com as cartas ainda não recebidas, mostra "Carregando a partida…" e "Mão (7)" com a contagem recebida', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.get('*/catalog/cards/:cardId', async () => {
        await gate
        return HttpResponse.json(internalErrorFixture, { status: 500 })
      }),
    )
    renderParty()
    expect(
      await screen.findByRole('region', { name: 'Mão (7)' }),
    ).toBeInTheDocument()
    expect(status()).toHaveTextContent('Carregando a partida…')
    expect(await dimensionText()).toBe('Dimensão: …')
    release()
  })

  it('REQ-30: erro na consulta de uma carta mostra a message', async () => {
    server.use(
      http.get('*/catalog/cards/:cardId', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderParty()
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
  })

  it('REQ-30: falha de rede nas classes mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.get('*/catalog/classes', () => HttpResponse.error()))
    renderParty()
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-34: mapa da partida', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(title) })

  async function renderMap(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
  }

  it('REQ-34 e REQ-144: a região "Mapa" fica no palco, sem título visível; a ordem dos jogadores, no cabeçalho', async () => {
    await renderMap()
    const order = screen.getByRole('list', { name: 'Membros' })
    expect(screen.getByRole('region', { name: 'Palco' })).toContainElement(
      mapRegion(),
    )
    expect(screen.getByRole('banner')).toContainElement(order)
    expect(screen.queryByRole('heading', { name: 'Mapa' })).toBeNull()
  })

  it('REQ-34: cada zona ocupa a posição (x, y) recebida: x para a direita, y para baixo', async () => {
    await renderMap()
    const place = (title: string) => {
      const el = zoneButton(title)
      return { col: el.dataset.col, row: el.dataset.row }
    }
    expect(place('Porto Cinzento')).toEqual({ col: '1', row: '1' })
    expect(place('Bosque Sussurrante')).toEqual({ col: '3', row: '1' })
    expect(place('Curva de Pedra')).toEqual({ col: '1', row: '3' })
    expect(place('Mina Velha')).toEqual({ col: '3', row: '3' })
  })

  it('REQ-34: o menor x fica na primeira coluna e o menor y na primeira linha', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () => {
        const zones = partyInSessionFixture.dimension.map.zones.map((z) => ({
          ...z,
          x: z.x + 5,
          y: z.y - 2,
        }))
        return HttpResponse.json({
          ...partyInSessionFixture,
          dimension: {
            ...partyInSessionFixture.dimension,
            map: { ...partyInSessionFixture.dimension.map, zones },
          },
        })
      }),
    )
    await renderMap()
    const el = zoneButton('Porto Cinzento')
    expect([el.dataset.col, el.dataset.row]).toEqual(['1', '1'])
  })

  it('REQ-34: cada zona é um botão com título, setas com texto alternativo e "{characterName} está aqui"', async () => {
    await renderMap()
    const harbor = zoneButton('Porto Cinzento')
    expect(harbor).toHaveAttribute('aria-pressed', 'false')
    expect(
      within(harbor).getByRole('img', {
        name: 'Setas: norte, leste, sul, oeste',
      }),
    ).toBeInTheDocument()
    expect(harbor).toHaveTextContent('Lia está aqui')
    const bend = zoneButton('Curva de Pedra')
    expect(
      within(bend).getByRole('img', { name: 'Setas: norte, leste' }),
    ).toBeInTheDocument()
    expect(bend).not.toHaveTextContent('está aqui')
  })

  it('REQ-208: cada zona é uma peça de tabuleiro com a arte de pé, sem girar a peça', async () => {
    await renderMap()
    const harbor = zoneButton('Porto Cinzento')
    expect(harbor).toHaveAttribute('data-piece')
    const art = harbor.querySelector<HTMLElement>('[data-zone-art]')
    expect(art).not.toBeNull()
    expect(harbor.style.transform).toBe('')
  })

  it('REQ-294: o título fica inteiro numa faixa da peça, sem cortar palavras', async () => {
    await renderMap()
    const harbor = zoneButton('Porto Cinzento')
    const band = harbor.querySelector<HTMLElement>('[data-zone-title]')
    expect(band).not.toBeNull()
    expect(band).toHaveTextContent('Porto Cinzento')
    expect(harbor.querySelector('[data-zone-art]')).not.toBeNull()
  })

  it('REQ-295: só a zona do host tem o selo "Você está aqui" e a ficha maior', async () => {
    await renderMap()
    const harbor = zoneButton('Porto Cinzento')
    expect(harbor).toHaveAttribute('aria-current', 'location')
    expect(harbor).toHaveTextContent('Você está aqui')
    expect(
      harbor.querySelector('[data-token]')?.getAttribute('data-host'),
    ).toBe('true')
    const bend = zoneButton('Curva de Pedra')
    expect(bend).not.toHaveTextContent('Você está aqui')
  })

  it('REQ-295 e REQ-362: a minha moeda abre o meu resumo, sem abrir a zona', async () => {
    await renderMap()
    const coin = screen.getByRole('button', { name: 'Ver meu resumo' })
    expect(zoneButton('Porto Cinzento')).not.toContainElement(coin)
    fireEvent.click(coin)
    expect(screen.getByRole('dialog', { name: 'Resumo de Lia' })).toBeVisible()
    expect(screen.queryByRole('dialog', { name: 'Porto Cinzento' })).toBeNull()
  })

  it('REQ-208: sem avatar, a ficha do jogador mostra a inicial e o texto "{nome} está aqui"', async () => {
    await renderMap()
    const token =
      zoneButton('Porto Cinzento').querySelector<HTMLElement>('[data-token]')
    expect(token).not.toBeNull()
    expect(token).toHaveTextContent('L')
    expect(token).toHaveTextContent('Lia está aqui')
    expect(token?.querySelector('img')).toBeNull()
  })

  it('REQ-208: com avatar, a ficha mostra a imagem do avatar', async () => {
    server.use(
      http.get('*/catalog/avatars', () =>
        HttpResponse.json([
          {
            id: 'test-avatar-a',
            name: 'Avatar A',
            assetId: null,
            imageUrl: '/avatar-a.png',
          },
        ]),
      ),
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            avatarId: 'test-avatar-a',
          })),
        }),
      ),
    )
    await renderMap()
    await waitFor(() =>
      expect(
        zoneButton('Porto Cinzento').querySelector('[data-token] img'),
      ).toHaveAttribute('src', '/avatar-a.png'),
    )
  })

  it('REQ-345: a ficha do ajudante com avatarId mostra o retrato', async () => {
    const [lia] = partyInSessionFixture.members
    server.use(
      http.get('*/catalog/avatars', () =>
        HttpResponse.json([
          {
            id: 'guerreiro',
            name: 'Guerreiro',
            assetId: null,
            imageUrl: '/guerreiro.png',
          },
        ]),
      ),
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [
            lia,
            {
              ...lia,
              id: 'helper-1',
              characterName: 'Bruna',
              isHost: false,
              isAi: true,
              avatarId: 'guerreiro',
            },
          ],
        }),
      ),
    )
    await renderMap()
    await waitFor(() =>
      expect(
        zoneButton('Porto Cinzento').querySelector('[data-token] img'),
      ).toHaveAttribute('src', '/guerreiro.png'),
    )
  })

  it('REQ-307: cada seta usa a imagem do autor na sua borda; sem travessia, a desabilitada', async () => {
    await renderMap()
    const arrows = (title: string) =>
      Array.from(
        zoneButton(title).querySelectorAll<HTMLImageElement>(
          'img[data-direction]',
        ),
      ).map((img) => [
        img.dataset.direction,
        img.getAttribute('src')!.split('/').pop(),
      ])
    expect(arrows('Porto Cinzento')).toEqual([
      ['north', 'north-disabled.webp'],
      ['east', 'east.webp'],
      ['south', 'south.webp'],
      ['west', 'west-disabled.webp'],
    ])
    expect(arrows('Curva de Pedra')).toEqual([
      ['north', 'north.webp'],
      ['east', 'east.webp'],
    ])
  })

  it('REQ-307: não há caracteres de seta nem traços entre as peças', async () => {
    await renderMap()
    expect(mapRegion().querySelector('[data-link]')).toBeNull()
    expect(mapRegion().textContent).not.toMatch(/[↑→↓←—|]/)
  })

  it('REQ-34: nenhuma zona vem escolhida e não há seção "Zona escolhida"', async () => {
    await renderMap()
    expect(zoneButton('Porto Cinzento')).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(
      screen.queryByRole('region', { name: 'Zona escolhida' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-34 e REQ-307: clicar numa zona a marca e mostra a arte e "Travessias" na ordem recebida', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Porto Cinzento'))
    expect(zoneButton('Porto Cinzento')).toHaveAttribute('aria-pressed', 'true')
    const chosen = await screen.findByRole('dialog', { name: 'Porto Cinzento' })
    expect(
      within(chosen).getByRole('group', { name: 'Porto Cinzento' }),
    ).toBeInTheDocument()
    expect(crossings(chosen)).toEqual(['Curva de Pedra', 'Bosque Sussurrante'])
  })

  it('REQ-34: clicar na zona marcada não desmarca; clicar em outra troca a escolha', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Porto Cinzento'))
    fireEvent.click(zoneButton('Porto Cinzento'))
    expect(zoneButton('Porto Cinzento')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(zoneButton('Mina Velha'))
    expect(zoneButton('Porto Cinzento')).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(zoneButton('Mina Velha')).toHaveAttribute('aria-pressed', 'true')
    const chosen = await screen.findByRole('dialog', { name: 'Mina Velha' })
    expect(crossings(chosen)).toEqual(['Curva de Pedra'])
  })

  it('REQ-34: zona sem crossings mostra "Nenhuma travessia."', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          dimension: {
            ...partyInSessionFixture.dimension,
            map: { ...partyInSessionFixture.dimension.map, crossings: [] },
          },
        }),
      ),
    )
    await renderMap()
    fireEvent.click(zoneButton('Porto Cinzento'))
    const chosen = await screen.findByRole('dialog', { name: 'Porto Cinzento' })
    expect(chosen).toHaveTextContent('Nenhuma travessia.')
  })

  it('REQ-34: com os títulos ainda não recebidos, mostra "Carregando a partida…" e "…" no lugar do título', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.get('*/catalog/cards/:cardId', async () => {
        await gate
        return HttpResponse.json(internalErrorFixture, { status: 500 })
      }),
    )
    renderParty()
    const map = await screen.findByRole('region', { name: 'Mapa' })
    expect(status()).toHaveTextContent('Carregando a partida…')
    expect(within(map).getAllByRole('button')[0]).toHaveTextContent('…')
    release()
  })
})

describe('REQ-139: popover da zona', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })

  async function renderMap(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
  }

  it('REQ-139: a zona do host abre um popover "{title}" com a carta, "Travessias" e as ações do host; "Encerrar a vez" fica fora', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Porto Cinzento'))
    const popover = await screen.findByRole('dialog', {
      name: 'Porto Cinzento',
    })
    expect(popover).not.toHaveAttribute('aria-modal')
    expect(mapRegion()).not.toContainElement(popover)
    expect(crossings(popover)).toEqual(['Curva de Pedra', 'Bosque Sussurrante'])
    for (const name of ['Recuperar', 'Ajustar deck', 'Usar cofre'])
      expect(within(popover).getByRole('button', { name })).toBeEnabled()
    expect(
      within(popover).queryByRole('button', { name: 'Encerrar a vez' }),
    ).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Zona escolhida' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-139 e REQ-307: outra zona só tem "Movimentar para {title}" e a ajuda dele; sem lista de ações', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    const popover = await screen.findByRole('dialog', {
      name: 'Curva de Pedra',
    })
    expect(
      within(popover)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    ).toEqual([
      'Fechar',
      'Movimentar para Curva de Pedra',
      'Ajuda: Movimentar para Curva de Pedra',
    ])
    expect(within(popover).getAllByRole('list')).toHaveLength(1)
  })

  it('REQ-139: Esc fecha o popover, devolve o foco à zona e ela continua marcada', async () => {
    await renderMap()
    const zone = zoneButton('Porto Cinzento')
    zone.focus()
    fireEvent.click(zone)
    const popover = await screen.findByRole('dialog', {
      name: 'Porto Cinzento',
    })
    fireEvent.keyDown(popover, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(zone).toHaveFocus()
    expect(zone).toHaveAttribute('aria-pressed', 'true')
  })

  it('REQ-139: depois de Movimentar, o popover mostra o Party devolvido e a zona continua marcada', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(
      screen.getByRole('button', { name: 'Movimentar para Curva de Pedra' }),
    )
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Curva de Pedra.'),
    )
    const popover = screen.getByRole('dialog', { name: 'Curva de Pedra' })
    expect(
      within(popover).queryByRole('button', {
        name: 'Movimentar para Curva de Pedra',
      }),
    ).toBeNull()
    expect(zoneButton('Curva de Pedra')).toHaveAttribute('aria-pressed', 'true')
  })

  it.each([
    ['aberto', false],
    ['fechado com Esc', true],
  ])(
    'REQ-139: quando o Party recebido traz outra dimensão, o popover (%s) fecha e nenhuma zona fica marcada',
    async (_, closed) => {
      const base = partyWithHelpersFixture(3)
      const party = {
        ...base,
        status: 'inSession' as const,
        turn: { ...base.turn, memberId: base.members[0].id },
      }
      server.use(
        http.post('*/parties/:id/session', () => HttpResponse.json(party)),
        http.post('*/parties/:id/actions', () =>
          HttpResponse.json({
            ...party,
            dimension: {
              ...party.dimension,
              dimensionCardId: nextDimensionFixture.id,
            },
            combatUpdates: [],
          }),
        ),
      )
      renderParty(party.id)
      await screen.findByRole('region', { name: 'Mapa' })
      await waitFor(() => expect(status()).toHaveTextContent(''))
      fireEvent.click(zoneButton('Porto Cinzento'))
      const popover = await screen.findByRole('dialog', {
        name: 'Porto Cinzento',
      })
      if (closed) fireEvent.keyDown(popover, { key: 'Escape' })
      fireEvent.click(screen.getByRole('button', { name: 'Encerrar a vez' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      await waitFor(() =>
        expect(within(openMenu()).getByText(/^Dimensão: /)).toHaveTextContent(
          'Dimensão: Segunda Dimensão',
        ),
      )
      fireEvent.click(
        within(openMenu()).getByRole('button', { name: 'Fechar' }),
      )
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(
        within(mapRegion()).queryByRole('button', { pressed: true }),
      ).toBeNull()
    },
  )
})

describe('REQ-307: popover horizontal da zona', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })

  async function openZone(title: string): Promise<HTMLElement> {
    renderParty()
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    fireEvent.click(zoneButton(title))
    return screen.findByRole('dialog', { name: title })
  }

  it('REQ-307: mostra a arte, o tipo e o local; sem a carta completa, a lista de ações e "Setas de conexão"', async () => {
    const popover = await openZone('Porto Cinzento')
    const art = within(popover).getByRole('group', { name: 'Porto Cinzento' })
    // REQ-335: tipo e local com rótulo; cada valor explica o termo.
    expect(popover).toHaveTextContent('TipoUrbana')
    expect(popover).toHaveTextContent('LocalCosta Cinzenta')
    for (const [term, text] of [
      ['Urbana', 'Um tipo de zona: cidades e metrópoles.'],
      ['Costa Cinzenta', 'O lugar que esta zona representa'],
    ] as const) {
      fireEvent.focus(within(popover).getByText(term))
      const tip = screen.getByRole('tooltip')
      expect(tip).toHaveTextContent(text)
      expect(tip).toHaveTextContent('Como funciona')
      expect(tip).toHaveTextContent('Exemplo')
      fireEvent.blur(within(popover).getByText(term))
    }
    expect(within(popover).queryByRole('article')).toBeNull()
    expect(popover).not.toHaveTextContent('Setas de conexão')
    fireEvent.contextMenu(art)
    expect(
      screen.getByRole('dialog', { name: 'Detalhe: Porto Cinzento' }),
    ).toBeInTheDocument()
  })

  it('REQ-307: a arte recebe foco, abre o detalhe com Shift+F10 e o recupera ao fechar, com o popover aberto', async () => {
    const popover = await openZone('Porto Cinzento')
    const art = within(popover).getByRole('group', { name: 'Porto Cinzento' })
    art.focus()
    expect(art).toHaveFocus()
    fireEvent.keyDown(art, { key: 'F10', shiftKey: true })
    const detail = screen.getByRole('dialog', {
      name: 'Detalhe: Porto Cinzento',
    })
    fireEvent.click(within(detail).getByRole('button', { name: 'Fechar' }))
    expect(detail).not.toBeInTheDocument()
    expect(art).toHaveFocus()
    expect(popover).toBeInTheDocument()
  })

  it('REQ-307: "Travessias" mostra cada vizinha com a imagem da direção', async () => {
    const popover = await openZone('Porto Cinzento')
    expect(
      within(popover)
        .getAllByRole('img', { name: /^(norte|leste|sul|oeste)$/ })
        .map((img) => [
          img.getAttribute('alt'),
          img.getAttribute('src')!.split('/').pop(),
        ]),
    ).toEqual([
      ['sul', 'south.webp'],
      ['leste', 'east.webp'],
    ])
  })

  it('REQ-307: o "?" é irmão do botão, explica sem executar, e o botão não tem tooltip', async () => {
    let requests = 0
    server.use(
      http.post('*/parties/:partyId/actions', () => {
        requests += 1
        return HttpResponse.json(partyInSessionFixture)
      }),
    )
    const popover = await openZone('Porto Cinzento')
    const action = within(popover).getByRole('button', { name: 'Usar cofre' })
    const help = within(popover).getByRole('button', {
      name: 'Ajuda: Usar cofre',
    })
    expect(action).not.toContainElement(help)
    expect(help.parentElement).toBe(action.parentElement)
    fireEvent.focus(action)
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.click(help)
    expect(requests).toBe(0)
    expect(screen.queryByRole('dialog', { name: 'Cofre' })).toBeNull()
    expect(popover).toBeInTheDocument()
    fireEvent.mouseEnter(help)
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      actionCatalog.useVault,
    )
  })
})

describe('REQ-35: Movimentar', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })
  const moveButton = (title: string) =>
    screen.queryByRole('button', { name: `Movimentar para ${title}` })
  const lia = () => openSheet('Lia')

  async function renderMap(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
  }

  it('REQ-35: zona em moveTargets mostra "Movimentar para {title}"; fora (inclusive a atual) não há botão', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    expect(moveButton('Curva de Pedra')).toBeInTheDocument()
    fireEvent.click(zoneButton('Mina Velha'))
    expect(moveButton('Mina Velha')).toBeNull()
    fireEvent.click(zoneButton('Porto Cinzento'))
    expect(moveButton('Porto Cinzento')).toBeNull()
  })

  it('REQ-35: envia { type: "move", zoneId } com o botão desabilitado durante o pedido', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyMovedToStoneBendFixture)
      }),
    )
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() => expect(moveButton('Curva de Pedra')).toBeDisabled())
    expect(body).toEqual({ type: 'move', zoneId: 'fixture.stone-bend' })
    release()
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Curva de Pedra.'),
    )
  })

  it('REQ-35: com 200 mostra o Party devolvido, mantém a zona escolhida e "Você está em {title}."', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Curva de Pedra.'),
    )
    expect(await lia()).toHaveTextContent('Zona atual: Curva de Pedra')
    expect(
      within(openMenu()).getByText('Salvo em 14/11/2026 18:40'),
    ).toBeInTheDocument()
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
    expect(zoneButton('Curva de Pedra')).toHaveTextContent('Lia está aqui')
    expect(zoneButton('Porto Cinzento')).not.toHaveTextContent('Lia está aqui')
    expect(zoneButton('Curva de Pedra')).toHaveAttribute('aria-pressed', 'true')
    expect(moveButton('Curva de Pedra')).toBeNull()
    fireEvent.click(zoneButton('Mina Velha'))
    expect(moveButton('Mina Velha')).toBeInTheDocument()
  })

  it('REQ-35: move mais de uma vez (ida e volta à cidade)', async () => {
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Curva de Pedra.'),
    )
    fireEvent.click(zoneButton('Porto Cinzento'))
    fireEvent.click(moveButton('Porto Cinzento')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Porto Cinzento.'),
    )
    expect(await lia()).toHaveTextContent('Zona atual: Porto Cinzento')
  })

  it('REQ-35: erro §1.4 mostra a message e nada muda na tela', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: {
              ...m.player,
              moveTargets: [...m.player.moveTargets, 'fixture.old-mine'],
            },
          })),
        }),
      ),
    )
    await renderMap()
    fireEvent.click(zoneButton('Mina Velha'))
    fireEvent.click(moveButton('Mina Velha')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Esta ação não é permitida agora.'),
    )
    expect(await lia()).toHaveTextContent('Zona atual: Porto Cinzento')
    expect(zoneButton('Mina Velha')).toHaveAttribute('aria-pressed', 'true')
    expect(moveButton('Mina Velha')).toBeEnabled()
  })

  it('REQ-35: PARTY_SESSION_NOT_ACTIVE mostra a message', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(partySessionNotActiveFixture, { status: 409 }),
      ),
    )
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Não há sessão em andamento neste grupo.',
      ),
    )
    expect(await lia()).toHaveTextContent('Zona atual: Porto Cinzento')
  })

  it('REQ-35: falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-35: resposta fora do contrato mostra "Servidor indisponível. Tente novamente." e nada muda', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({ nope: true }),
      ),
    )
    await renderMap()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(await lia()).toHaveTextContent('Zona atual: Porto Cinzento')
  })
})

describe('REQ-37: Movimentar e as ações disponíveis', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })
  const moveButton = (title: string) =>
    screen.queryByRole('button', { name: `Movimentar para ${title}` })
  // REQ-139: a zona escolhida aparece no popover.
  const chosenRegion = () => screen.getByRole('dialog')
  const noPoints = 'Sem pontos de ação para Movimentar.'

  /** Abre a sessão com o `Party` dado (host com os campos trocados). */
  async function renderWith(
    player: Partial<Party['members'][number]['player']>,
    actionPoints: number,
  ): Promise<void> {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: { ...m.player, ...player },
          })),
          turn: { ...partyInSessionFixture.turn, actionPoints },
        }),
      ),
    )
    renderParty()
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
  }

  it('REQ-37: sem move em availableActions e 0 pontos, não há botão e aparece o aviso', async () => {
    await renderWith({ availableActions: ['endTurn'] }, 0)
    fireEvent.click(zoneButton('Curva de Pedra'))
    expect(moveButton('Curva de Pedra')).toBeNull()
    expect(chosenRegion()).toHaveTextContent(noPoints)
  })

  it('REQ-37: zona fora de moveTargets com 0 pontos não mostra o aviso', async () => {
    await renderWith({ availableActions: ['endTurn'] }, 0)
    fireEvent.click(zoneButton('Mina Velha'))
    expect(moveButton('Mina Velha')).toBeNull()
    expect(chosenRegion()).not.toHaveTextContent(noPoints)
  })

  it('REQ-37: sem move por outro motivo (pontos > 0) não há botão nem aviso', async () => {
    await renderWith({ availableActions: ['endTurn'] }, 2)
    fireEvent.click(zoneButton('Curva de Pedra'))
    expect(moveButton('Curva de Pedra')).toBeNull()
    expect(chosenRegion()).not.toHaveTextContent(noPoints)
  })

  it('REQ-37: com move em availableActions, o botão aparece e não há aviso', async () => {
    await renderWith({}, 3)
    fireEvent.click(zoneButton('Curva de Pedra'))
    expect(moveButton('Curva de Pedra')).toBeInTheDocument()
    expect(chosenRegion()).not.toHaveTextContent(noPoints)
  })

  it('REQ-37: 409 ACTION_NOT_ALLOWED (noActionPoints) mostra a message e nada muda', async () => {
    // A tela ainda oferece `move` (estado antigo); o backend recusa com 409.
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json(partyInSessionFixture),
      ),
    )
    renderParty('party-sem-pontos')
    await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        actionNoActionPointsFixture.error.message,
      ),
    )
    expect(await openSheet('Lia')).toHaveTextContent(
      'Zona atual: Porto Cinzento',
    )
  })
})

describe('REQ-144: relógio da vez', () => {
  const lia = partyInSessionFixture.members[0]
  const bo = { ...lia, id: 'member-bo', characterName: 'Bo', isHost: false }
  const rui = { ...lia, id: 'member-rui', characterName: 'Rui', isHost: false }
  const clock = () => screen.getByRole('region', { name: 'A vez' })
  const rows = () =>
    within(screen.getByRole('list', { name: 'Membros' })).getAllByRole(
      'listitem',
    )

  function serve(members: (typeof lia)[], current: string): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members,
          turnOrder: members.map((m) => m.id),
          turn: { ...partyInSessionFixture.turn, memberId: current },
        }),
      ),
    )
  }

  it('REQ-144: no cabeçalho, "Rodada", vez, pontos, "Encerrar a vez", sem a esteira dos jogadores', async () => {
    serve([bo, lia, rui], lia.id)
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    expect(screen.getByRole('banner')).toContainElement(clock())
    expect(clock()).toHaveTextContent('Rodada 1')
    expect(clock()).not.toHaveTextContent('Vez de')
    expect(clock()).toHaveTextContent('3 pontos de ação')
    expect(
      within(clock()).getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeInTheDocument()
    expect(rows().map((li) => li.textContent)).toEqual([
      'Bo',
      'Lia (host)',
      'Rui',
    ])
    expect(rows()[1]).toHaveAttribute('aria-current', 'true')
    expect(rows()[0]).not.toHaveAttribute('aria-current')
    expect(rows()[2]).not.toHaveAttribute('aria-current')
  })

  it('REQ-333: o tambor mostra anterior, atual e próximo; outro humano não tem ficha', async () => {
    serve([bo, lia, rui], rui.id)
    renderParty()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Os Teimosos' }),
    ).toBeVisible()
    expect(rows().map((row) => row.textContent)).toEqual([
      'Lia (host)',
      'Rui',
      'Bo',
    ])
    expect(rows()[1]).toHaveAttribute('aria-current', 'true')
    expect(screen.queryByRole('button', { name: 'Ficha de Rui' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Rui' })).toBeNull()
  })

  it('REQ-333: com um só membro, a lista tem uma linha', async () => {
    serve([lia], lia.id)
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    expect(rows().map((li) => li.textContent)).toEqual(['Lia (host)'])
  })
})

describe('REQ-36/REQ-38: a vez e Encerrar a vez', () => {
  const turnRegion = () => screen.getByRole('region', { name: 'A vez' })
  const endTurnButton = () =>
    screen.queryByRole('button', { name: 'Encerrar a vez' })
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })
  const moveButton = (title: string) =>
    screen.queryByRole('button', { name: `Movimentar para ${title}` })

  async function renderTurn(id: string = partyId): Promise<void> {
    renderParty(id)
    await screen.findByRole('region', { name: 'A vez' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
  }

  it('REQ-36: a região "A vez" vem antes do "Mapa" com rodada, vez e pontos recebidos', async () => {
    await renderTurn()
    // REQ-144: `A vez` é o relógio, no cabeçalho.
    expect(screen.getByRole('banner')).toContainElement(turnRegion())

    expect(turnRegion()).toHaveTextContent('Rodada 1')
    expect(turnRegion()).not.toHaveTextContent('Vez de')
    expect(turnRegion()).toHaveTextContent('3 pontos de ação')
  })

  it('REQ-36: a dica do visor explica os pontos de ação', async () => {
    renderParty()
    const region = await screen.findByRole('region', { name: 'A vez' })
    fireEvent.focus(within(region).getByText('3').closest('p')!)
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'O número mostra quantos ainda restam nesta vez.',
    )
  })

  it('REQ-36: "1 ponto de ação" no singular', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          turn: { ...partyInSessionFixture.turn, actionPoints: 1 },
        }),
      ),
    )
    await renderTurn()
    expect(turnRegion()).toHaveTextContent('1 ponto de ação')
    expect(turnRegion()).not.toHaveTextContent('pontos de ação')
  })

  it('REQ-36: com 200 de Movimentar, a região mostra o turn devolvido', async () => {
    await renderTurn()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(moveButton('Curva de Pedra')!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Você está em Curva de Pedra.'),
    )
    expect(turnRegion()).toHaveTextContent('2 pontos de ação')
  })

  it('REQ-37 (botão): "Encerrar a vez" só com endTurn em availableActions', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: { ...m.player, availableActions: ['move'] },
          })),
        }),
      ),
    )
    await renderTurn()
    expect(endTurnButton()).toBeNull()
  })

  it('REQ-38: envia { type: "endTurn" } sem confirmação, com os botões desabilitados durante o pedido', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyNextRoundFixture)
      }),
    )
    await renderTurn()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(
      within(turnRegion()).getByRole('button', { name: 'Encerrar a vez' }),
    )
    await waitFor(() => expect(endTurnButton()).toBeDisabled())
    expect(moveButton('Curva de Pedra')).toBeDisabled()
    // Sem diálogo de confirmação: o único é o popover da zona (REQ-139).
    expect(screen.getAllByRole('dialog')).toEqual([
      screen.getByRole('dialog', { name: 'Curva de Pedra' }),
    ])
    expect(body).toEqual({ type: 'endTurn' })
    release()
    await waitFor(() =>
      expect(status()).toHaveTextContent('Rodada 2: vez de Lia.'),
    )
  })

  it('REQ-38: com 200 mostra o Party devolvido, mantém a zona escolhida e "Rodada {round}: vez de {characterName}."', async () => {
    await renderTurn()
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(endTurnButton()!)
    await waitFor(() =>
      expect(status()).toHaveTextContent('Rodada 2: vez de Lia.'),
    )
    expect(turnRegion()).toHaveTextContent('Rodada 2')
    expect(turnRegion()).toHaveTextContent('3 pontos de ação')
    expect(
      within(openMenu()).getByText('Salvo em 14/11/2026 18:45'),
    ).toBeInTheDocument()
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
    expect(zoneButton('Curva de Pedra')).toHaveAttribute('aria-pressed', 'true')
    expect(endTurnButton()).toBeEnabled()
  })

  it('REQ-38: erro §1.4 mostra a message e nada muda na tela', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(partySessionNotActiveFixture, { status: 409 }),
      ),
    )
    await renderTurn()
    fireEvent.click(endTurnButton()!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Não há sessão em andamento neste grupo.',
      ),
    )
    expect(turnRegion()).toHaveTextContent('Rodada 1')
  })

  it('REQ-38: falha de rede mostra "Servidor indisponível. Tente novamente." e nada muda', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await renderTurn()
    fireEvent.click(endTurnButton()!)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(turnRegion()).toHaveTextContent('Rodada 1')
  })
})

describe('REQ-41: Recuperar', () => {
  const turnRegion = () => screen.getByRole('region', { name: 'A vez' })
  const group = () => screen.queryByRole('group', { name: 'Recuperar' })
  const option = (name: string) => screen.getByRole('button', { name })

  async function renderTurn(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    await openRecover()
  }

  function withActions(availableActions: string[]): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: { ...m.player, availableActions },
          })),
        }),
      ),
    )
  }

  it('REQ-353 e REQ-360: "Recuperar" fecha o popover e abre um modal com um cartão explicado por opção; "Cancelar" não envia', async () => {
    renderParty()
    const here = await openHere()
    const recover = within(here).getByRole('button', { name: 'Recuperar' })
    expect(group()).toBeNull()
    fireEvent.click(recover)
    const modal = screen.getByRole('dialog', { name: 'Recuperar' })
    expect(screen.getAllByRole('dialog')).toEqual([modal])
    const buttons = within(group()!).getAllByRole('button')
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Comprar cartas',
      'Mão no deck',
      'Descarte no deck',
      'Só recuperar',
    ])
    expect(option('Só recuperar')).toHaveAccessibleDescription(
      'Recupera vida e Vigor sem mexer nas cartas.',
    )
    expect(option('Comprar cartas')).toHaveAccessibleDescription(
      actionCatalog.drawToHand,
    )
    fireEvent.click(within(modal).getByRole('button', { name: 'Cancelar' }))
    expect(group()).toBeNull()
    expect(status()).toHaveTextContent('')
  })

  it('REQ-41: sem recover não há "Recuperar"', async () => {
    withActions(['move', 'endTurn'])
    renderParty()
    await openHere()
    expect(screen.queryByRole('button', { name: 'Recuperar' })).toBeNull()
    expect(group()).toBeNull()
  })

  it('REQ-150 e REQ-307: o "?" de cada ação do popover e o foco em "Encerrar a vez" mostram a descrição do catálogo; Esc fecha', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: {
              ...m.player,
              scavengeTargets: ['fixture.silver-fish'],
              availableActions: [
                'startEvent',
                'recover',
                'adjustDeck',
                'scavenge',
                'useVault',
                'visitBlacksmith',
                'artificerWorkshop',
                'visitMarket',
                'saveRespawnPoint',
                'completeDimension',
                'endTurn',
              ],
            },
          })),
        }),
      ),
    )
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    const here = await openHere()
    const expectTip = (button: HTMLElement, text: string) => {
      fireEvent.focus(button)
      expect(screen.getByRole('tooltip')).toHaveTextContent(text)
      expect(button).toHaveAttribute(
        'aria-describedby',
        screen.getByRole('tooltip').id,
      )
      fireEvent.keyDown(button, { key: 'Escape' })
      expect(screen.queryByRole('tooltip')).toBeNull()
    }
    const cases: [string | RegExp, string][] = [
      ['Iniciar evento', actionCatalog.startEvent],
      ['Recuperar', actionCatalog.recover],
      ['Ajustar deck', actionCatalog.adjustDeck],
      [/^Vasculhar/, actionCatalog.scavenge],
      ['Usar cofre', actionCatalog.useVault],
      ['Ir ao Ferreiro', actionCatalog.visitBlacksmith],
      ['Oficina do Artífice', actionCatalog.artificerWorkshop],
      ['Ir ao Mercado', actionCatalog.visitMarket],
      ['Salvar ponto de respawn', actionCatalog.saveRespawnPoint],
      ['Concluir dimensão (1 PA)', actionCatalog.completeDimension],
    ]
    const helpFor = (name: string | RegExp) => {
      const button = within(here).getByRole('button', { name })
      return within(here).getByRole('button', {
        name: `Ajuda: ${button.textContent}`,
      })
    }
    for (const [name, text] of cases) {
      expectTip(helpFor(name), text)
    }
    fireEvent.click(within(here).getByRole('button', { name: 'Recuperar' }))
    expect(option('Mão no deck')).toHaveAccessibleDescription(
      actionCatalog.shuffleHand,
    )
    expect(option('Descarte no deck')).toHaveAccessibleDescription(
      actionCatalog.shuffleDiscard,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expectTip(
      screen.getByRole('button', { name: 'Encerrar a vez' }),
      actionCatalog.endTurn,
    )
  })

  it.each([
    ['Comprar cartas', 'drawToHand'],
    ['Mão no deck', 'shuffleHand'],
    ['Descarte no deck', 'shuffleDiscard'],
    ['Só recuperar', 'none'],
  ])(
    'REQ-41 e REQ-360: "%s" envia { type: "recover", option: "%s" } sem confirmação, com os botões desabilitados no pedido',
    async (label, opt) => {
      let release: () => void = () => {}
      const gate = new Promise<void>((resolve) => (release = resolve))
      let body: unknown
      server.use(
        http.post('*/parties/:partyId/actions', async ({ request }) => {
          body = await request.json()
          await gate
          return HttpResponse.json(partyInSessionFixture)
        }),
      )
      await renderTurn()
      fireEvent.click(option(label))
      await waitFor(() => expect(option('Encerrar a vez')).toBeDisabled())
      // Sem confirmação: escolher o cartão já envia e fecha o modal (REQ-353).
      expect(screen.queryByRole('dialog')).toBeNull()
      await waitFor(() => expect(body).toBeDefined())
      expect(body).toEqual({ type: 'recover', option: opt })
      release()
      await waitFor(() => expect(option('Encerrar a vez')).toBeEnabled())
    },
  )

  it('REQ-41: com 200 mostra o Party devolvido e "Recuperou: vida {health}/{maxHealth}, Vigor {vigor}."', async () => {
    await renderTurn()
    fireEvent.click(option('Comprar cartas'))
    await waitFor(() =>
      expect(status()).toHaveTextContent('Recuperou: vida 22/22, Vigor 10.'),
    )
    expect(turnRegion()).toHaveTextContent('2 pontos de ação')
    expect(
      within(openMenu()).getByText('Salvo em 14/11/2026 18:41'),
    ).toBeInTheDocument()
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
  })

  it('REQ-41: erro §1.4 mostra a message e nada muda na tela', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(actionNoActionPointsFixture, { status: 409 }),
      ),
    )
    await renderTurn()
    fireEvent.click(option('Mão no deck'))
    await waitFor(() => expect(status()).not.toHaveTextContent(''))
    expect(status()).not.toHaveTextContent('Recuperou')
    expect(turnRegion()).toHaveTextContent('3 pontos de ação')
  })

  it('REQ-41: falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await renderTurn()
    fireEvent.click(option('Descarte no deck'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(turnRegion()).toHaveTextContent('3 pontos de ação')
  })
})

describe('REQ-42: Ajustar deck', () => {
  const turnRegion = () => screen.getByRole('region', { name: 'A vez' })
  const adjustButton = () =>
    screen.queryByRole('button', { name: 'Ajustar deck' })
  const section = () => screen.queryByRole('region', { name: 'Ajustar deck' })
  const inSection = (name: string) =>
    within(section()!).getByRole('button', { name })
  const copiesField = (cardName: string) =>
    within(section()!).getByRole('spinbutton', {
      name: `Cópias na build de ${cardName}`,
    })

  async function openSection(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    await openHere()
    fireEvent.click(adjustButton()!)
    await screen.findByRole('region', { name: 'Ajustar deck' })
  }

  function rejectWith(details: Record<string, string>): void {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Esta ação não é permitida agora.',
              details,
            },
          },
          { status: 409 },
        ),
      ),
    )
  }

  it('REQ-42: com adjustDeck, "Ajustar deck" vem depois de "Recuperar"', async () => {
    renderParty()
    await openHere()
    const recover = screen.getByRole('button', { name: 'Recuperar' })
    expect(
      recover.compareDocumentPosition(adjustButton()!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('REQ-42: sem adjustDeck não há botão', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: { ...m.player, availableActions: ['move', 'endTurn'] },
          })),
        }),
      ),
    )
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    expect(adjustButton()).toBeNull()
  })

  it('REQ-42: abre a seção com uma linha por carta da build ∪ pasta, em ordem de cardId, e desabilita o botão', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: partyInSessionFixture.members.map((m) => ({
            ...m,
            player: {
              ...m.player,
              tcgFolder: [
                { cardId: 'fixture.strength-basic', copies: 2 },
                { cardId: 'fixture.dexterity-basic', copies: 3 },
              ],
            },
          })),
        }),
      ),
    )
    await openSection()
    const rows = within(section()!).getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    await waitFor(() => expect(rows[0]).toHaveTextContent('Destreza'))
    expect(rows[0]).toHaveTextContent('Na build: 0')
    expect(rows[0]).toHaveTextContent('Na pasta: 3')
    expect(rows[1]).toHaveTextContent('Resistência')
    expect(rows[1]).toHaveTextContent('Na build: 30')
    expect(rows[1]).toHaveTextContent('Na pasta: 0')
    expect(rows[2]).toHaveTextContent('Força')
    expect(rows[2]).toHaveTextContent('Na pasta: 2')
    expect(copiesField('Destreza')).toHaveValue(0)
    expect(copiesField('Resistência')).toHaveValue(30)
    expect(copiesField('Força')).toHaveValue(30)
    await openHere()
    expect(adjustButton()).toBeDisabled()
    // A seção fica abaixo da região "A vez".
    // REQ-359: a ação abre em tela cheia, por cima da partida.
    expect(
      screen.getByRole('dialog', { name: 'Ajustar deck' }),
    ).toContainElement(section()!)
  })

  it('REQ-42/REQ-359: "Voltar ao mapa" fecha a seção sem enviar nada', async () => {
    const sent = vi.fn()
    server.use(
      http.post('*/parties/:partyId/actions', () => {
        sent()
        return HttpResponse.json(partyInSessionFixture)
      }),
    )
    await openSection()
    fireEvent.click(backToMap())
    expect(section()).toBeNull()
    await openHere()
    expect(adjustButton()).toBeEnabled()
    expect(sent).not.toHaveBeenCalled()
  })

  it.each(['', '-1', '1.5'])(
    'REQ-42: campo "%s" não envia e mostra "Use um número inteiro a partir de 0." por aria-describedby',
    async (value) => {
      const sent = vi.fn()
      server.use(
        http.post('*/parties/:partyId/actions', () => {
          sent()
          return HttpResponse.json(partyInSessionFixture)
        }),
      )
      await openSection()
      await waitFor(() => copiesField('Força'))
      fireEvent.change(copiesField('Força'), { target: { value } })
      fireEvent.click(inSection('Salvar build'))
      expect(copiesField('Força')).toHaveAccessibleDescription(
        'Use um número inteiro a partir de 0.',
      )
      expect(copiesField('Resistência')).not.toHaveAccessibleDescription(
        'Use um número inteiro a partir de 0.',
      )
      expect(sent).not.toHaveBeenCalled()
    },
  )

  it('REQ-42: "Salvar build" envia só as linhas ≥ 1 em ordem de cardId, com tudo desabilitado no pedido', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyInSessionFixture)
      }),
    )
    await openSection()
    await waitFor(() => copiesField('Força'))
    fireEvent.change(copiesField('Resistência'), { target: { value: '0' } })
    fireEvent.change(copiesField('Força'), { target: { value: '60' } })
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() => expect(inSection('Salvar build')).toBeDisabled())
    expect(backToMap()).toBeDisabled()
    expect(
      within(turnRegion()).getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeDisabled()
    await openHere()
    expect(screen.getByRole('button', { name: 'Recuperar' })).toBeDisabled()
    // Sem confirmação: só a tela cheia e o popover aberto acima.
    expect(screen.getAllByRole('dialog')).toHaveLength(2)
    expect(body).toEqual({
      type: 'adjustDeck',
      build: [{ cardId: 'fixture.strength-basic', copies: 60 }],
    })
    release()
    await waitFor(() => expect(section()).toBeNull())
  })

  it('REQ-42: com 200 fecha a seção, mostra o Party devolvido e "Build salva: {buildSize} cartas."', async () => {
    await openSection()
    await waitFor(() => copiesField('Força'))
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(status()).toHaveTextContent('Build salva: 60 cartas.'),
    )
    expect(section()).toBeNull()
    expect(
      within(openMenu()).getByText('Salvo em 14/11/2026 18:44'),
    ).toBeInTheDocument()
    fireEvent.click(within(openMenu()).getByRole('button', { name: 'Fechar' }))
  })

  it.each([
    [
      { reason: 'buildBelowMinimum' },
      'A build ficou abaixo do mínimo de cartas.',
    ],
    [
      { reason: 'notOwned', cardId: 'fixture.strength-basic' },
      'Você não tem cópias suficientes de Força.',
    ],
    [
      { reason: 'copyLimitExceeded', cardId: 'fixture.strength-basic' },
      'Força passou do limite de cópias no deck.',
    ],
    [
      { reason: 'tcgFolderFull' },
      'Não há espaço na pasta de TCG para as cartas que saíram da build.',
    ],
  ])(
    'REQ-42: 409 %o mantém a seção com o digitado e mostra a message e "%s"',
    async (details, text) => {
      rejectWith(details)
      await openSection()
      await waitFor(() => copiesField('Força'))
      fireEvent.change(copiesField('Força'), { target: { value: '29' } })
      fireEvent.click(inSection('Salvar build'))
      await waitFor(() => expect(section()).toHaveTextContent(text))
      expect(section()).toHaveTextContent(
        `Esta ação não é permitida agora. ${text}`,
      )
      expect(copiesField('Força')).toHaveValue(29)
      expect(status()).not.toHaveTextContent('Build salva')
    },
  )

  it('REQ-42: 409 com outro motivo (noActionPoints) mostra só a message', async () => {
    rejectWith({ reason: 'noActionPoints' })
    await openSection()
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(section()).toHaveTextContent('Esta ação não é permitida agora.'),
    )
    expect(section()).not.toHaveTextContent('mínimo')
  })

  it('REQ-195: 409 paymentRestricted no Ajustar deck mostra a message uma vez', async () => {
    rejectWith({ reason: 'paymentRestricted' })
    await openSection()
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(section()).toHaveTextContent('Esta ação não é permitida agora.'),
    )
    expect(
      section()!.textContent!.split('Esta ação não é permitida agora.'),
    ).toHaveLength(2)
  })

  it('REQ-42: pelo MSW, a build com 29 de Força é recusada com buildBelowMinimum', async () => {
    await openSection()
    await waitFor(() => copiesField('Força'))
    fireEvent.change(copiesField('Força'), { target: { value: '29' } })
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'A build ficou abaixo do mínimo de cartas.',
      ),
    )
  })

  it('REQ-42: outro erro §1.4 mantém a seção e mostra a message', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(partySessionNotActiveFixture, { status: 409 }),
      ),
    )
    await openSection()
    await waitFor(() => copiesField('Força'))
    fireEvent.change(copiesField('Força'), { target: { value: '31' } })
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'Não há sessão em andamento neste grupo.',
      ),
    )
    expect(copiesField('Força')).toHaveValue(31)
  })

  it('REQ-42: falha de rede mantém a seção e mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await openSection()
    fireEvent.click(inSection('Salvar build'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-45: Preparar (equipar e guardar)', () => {
  const blade = 'fixture.blade-of-dusk'
  const bladeName = 'Lâmina do Crepúsculo'
  const [gear] = partyGearInSessionFixture.members
  const lia = () => openPanel('Inventário')
  const equipButton = (name: string) =>
    screen.getByRole('button', { name: `Equipar ${name}` })

  function sessionWith(party: Party): void {
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.json(party)),
    )
  }

  async function openGear(): Promise<void> {
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    await screen.findByRole('button', { name: `Equipar ${bladeName}` })
  }

  it('REQ-45: com prepare, só os slots com carta de equipamento têm "Equipar {nome}"; sem nada equipado, não há "Guardar"', async () => {
    await openGear()
    const section = await lia()
    await waitFor(() =>
      expect(
        within(section)
          .getAllByRole('button', { name: /^Equipar / })
          .map((b) => b.textContent),
      ).toEqual([
        'Equipar Lâmina do Crepúsculo',
        'Equipar Escudo de Carvalho',
        'Equipar Elmo de Ferro',
        'Equipar Varinha Arcana',
      ]),
    )
    fireEvent.click(inUse('Arma: vazio'))
    expect(
      screen.queryByRole('button', { name: /^Guardar / }),
    ).not.toBeInTheDocument()
  })

  it('REQ-309: "Guardar {nome}" fica no menu da carta em uso, fora do "Inventário", sem destaque de ação', async () => {
    sessionWith(partyBladeEquippedFixture)
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    await screen.findByRole('list', { name: /^Inventário \(/ })
    expect(
      screen.queryByRole('button', { name: /^Guardar / }),
    ).not.toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Inventário' }), {
      key: 'Escape',
    })
    const button = await unequipButton('Arma', bladeName)
    expect(
      within(screen.getByRole('dialog', { name: bladeName })).getByRole(
        'button',
        { name: `Guardar ${bladeName}` },
      ),
    ).toBe(button)
    // REQ-296: o destaque continua só para efeito ou habilidade.
    expect(inUse(`Arma: ${bladeName}`)).not.toHaveAttribute('data-interaction')
  })

  it('REQ-45: sem prepare em availableActions não há "Equipar" nem "Guardar"', async () => {
    const [equipped] = partyBladeEquippedFixture.members
    sessionWith({
      ...partyBladeEquippedFixture,
      members: [
        {
          ...equipped,
          player: { ...equipped.player, availableActions: ['move', 'endTurn'] },
        },
      ],
    })
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    await within(screen.getByRole('dialog', { name: 'Inventário' })).findByText(
      '1× Escudo de Carvalho, Principal: Defesa',
    )
    fireEvent.click(inUse(`Arma: ${bladeName}`))
    expect(
      screen.queryByRole('button', { name: /^(Equipar|Guardar) / }),
    ).not.toBeInTheDocument()
  })

  it('REQ-45: outros membros nunca têm os botões', async () => {
    sessionWith({
      ...partyGearInSessionFixture,
      members: [
        gear,
        {
          ...gear,
          id: 'member-bo',
          characterName: 'Bo',
          isHost: false,
          kind: 'aiHelper',
        },
      ],
      turnOrder: ['member-lia', 'member-bo'],
    })
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    const bo = await openSheet('Bo')
    await within(await lia()).findByRole('button', {
      name: `Equipar ${bladeName}`,
    })
    expect(
      within(bo).queryByRole('button', { name: /^(Equipar|Guardar) / }),
    ).not.toBeInTheDocument()
  })

  it('REQ-45: com 0 pontos de ação e prepare presente, os botões ficam habilitados', async () => {
    sessionWith({
      ...partyGearInSessionFixture,
      turn: { ...partyGearInSessionFixture.turn, actionPoints: 0 },
      members: [
        {
          ...gear,
          player: { ...gear.player, availableActions: ['prepare', 'endTurn'] },
        },
      ],
    })
    renderParty(partyGearInSessionFixture.id)
    await openInventory()
    expect(
      await screen.findByRole('button', { name: `Equipar ${bladeName}` }),
    ).toBeEnabled()
  })

  it('REQ-45: "Equipar" envia { prepare, equip, cardId } sem confirmação, desabilita todos os botões de ação durante o pedido e, com 200, mostra o Party e "Equipou {nome}."', async () => {
    let body: unknown
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyBladeEquippedFixture)
      }),
    )
    await openGear()
    await openHere()
    fireEvent.click(equipButton(bladeName))
    await waitFor(() => expect(equipButton(bladeName)).toBeDisabled())
    expect(equipButton('Escudo de Carvalho')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Recuperar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Ajustar deck' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeDisabled()
    expect(body).toEqual({ type: 'prepare', operation: 'equip', cardId: blade })
    release()
    await waitFor(() =>
      expect(status()).toHaveTextContent(`Equipou ${bladeName}.`),
    )
    expect(await unequipButton('Arma', bladeName)).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: `Equipar ${bladeName}` }),
    ).not.toBeInTheDocument()
  })

  it('REQ-45: "Guardar" envia { prepare, unequip, slot } e, com 200, mostra "Guardou {nome}."', async () => {
    let body: unknown
    sessionWith(partyBladeEquippedFixture)
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(partyBladeUnequippedFixture)
      }),
    )
    renderParty(partyGearInSessionFixture.id)
    fireEvent.click(await unequipButton('Arma', bladeName))
    await waitFor(() =>
      expect(status()).toHaveTextContent(`Guardou ${bladeName}.`),
    )
    expect(body).toEqual({
      type: 'prepare',
      operation: 'unequip',
      slot: 'weapon',
    })
    expect(inUse('Arma: vazio')).toBeInTheDocument()
  })

  for (const [cardName, reason, text] of [
    [
      'Escudo de Carvalho',
      'shieldBlocked',
      'A arma em uso não deixa usar escudo.',
    ],
    [
      'Elmo de Ferro',
      'peakRequirementNotMet',
      'Seu Pico não alcança o requisito de Elmo de Ferro.',
    ],
    [
      'Varinha Arcana',
      'classRestricted',
      'Nenhuma das suas classes pode usar Varinha Arcana.',
    ],
    [
      bladeName,
      'inventoryFull',
      'Não há espaço no inventário para o que sairia do equipamento.',
    ],
  ] as const) {
    it(`REQ-45: 409 ${reason} mostra a message e o texto do motivo; nada muda`, async () => {
      server.use(
        http.post('*/parties/:partyId/actions', () =>
          HttpResponse.json(actionPrepareNotAllowedFixture(reason), {
            status: 409,
          }),
        ),
      )
      await openGear()
      fireEvent.click(equipButton(cardName))
      await waitFor(() =>
        expect(status().textContent).toBe(
          `Esta ação não é permitida agora. ${text}`,
        ),
      )
      expect(equipButton(cardName)).toBeEnabled()
      expect(inUse('Arma: vazio')).toBeInTheDocument()
    })
  }

  it('REQ-45: recusa depois de um equipar com sucesso mantém o Party devolvido pelo sucesso', async () => {
    await openGear()
    fireEvent.click(equipButton(bladeName))
    await waitFor(() => inUse(`Arma: ${bladeName}`))
    fireEvent.click(equipButton('Escudo de Carvalho'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'A arma em uso não deixa usar escudo.',
      ),
    )
    expect(inUse(`Arma: ${bladeName}`)).toBeInTheDocument()
  })

  it('REQ-45: 409 com outro motivo mostra só a message', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(actionPrepareNotAllowedFixture('slotEmpty'), {
          status: 409,
        }),
      ),
    )
    await openGear()
    fireEvent.click(equipButton(bladeName))
    await waitFor(() =>
      expect(status().textContent).toBe('Esta ação não é permitida agora.'),
    )
  })

  it('REQ-45: outro erro §1.4 mostra a message e falha de rede o texto genérico (REQ-35)', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    await openGear()
    fireEvent.click(equipButton(bladeName))
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    fireEvent.click(equipButton(bladeName))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(inUse('Arma: vazio')).toBeInTheDocument()
  })
})

describe('REQ-50: cofre na tela do grupo', () => {
  const [base] = partyInSessionFixture.members
  /** REQ-149: o conteúdo do cofre fica no modal "Cofre", aberto por "Usar cofre". */
  const lia = async () => {
    await screen.findByRole('region', { name: 'A vez' })
    await openHere()
    fireEvent.click(await screen.findByRole('button', { name: 'Usar cofre' }))
    return screen.findByRole('dialog', { name: 'Cofre' })
  }
  const follows = (a: Node, b: Node) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
  const texts = (list: HTMLElement) =>
    within(list)
      .getAllByRole('listitem')
      .map((li) => li.firstElementChild?.textContent)

  function sessionWithVault(
    vault: Party['members'][number]['player']['vault'],
  ): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [{ ...base, player: { ...base.player, vault } }],
        }),
      ),
    )
  }

  it('REQ-50: cofre vazio mostra "Cofre vazio.", o ouro com a capacidade e "Nenhum deck guardado.", nesta ordem', async () => {
    renderParty()
    const section = await lia()
    const vaultTitle = await within(section).findByRole('heading', {
      name: 'Cofre (0 de 30 slots)',
    })
    const gold = within(section).getByText('Ouro no cofre 0 (capacidade 2000)')
    const decksTitle = within(section).getByRole('heading', {
      name: 'Decks guardados (até 10 slots de deck, contando a build em uso)',
    })
    expect(within(section).getByText('Cofre vazio.')).toBeInTheDocument()
    expect(
      within(section).getByText('Nenhum deck guardado.'),
    ).toBeInTheDocument()
    // Inventário e build do host ficam nos modais do HUD (REQ-146).
    expect(follows(vaultTitle, gold)).toBeTruthy()
    expect(follows(gold, decksTitle)).toBeTruthy()
  })

  it('REQ-50: slots e decks na ordem recebida, com "{quantity}× {nome}", "Deck {n}" e "{copies}× {nome}"', async () => {
    sessionWithVault({
      slots: [
        { cardId: 'fixture.silver-fish', quantity: 2 },
        { cardId: 'fixture.healing-potion', quantity: 1 },
      ],
      decks: [
        [
          { cardId: 'fixture.strength-basic', copies: 30 },
          { cardId: 'fixture.endurance-basic', copies: 30 },
        ],
        [{ cardId: 'fixture.endurance-basic', copies: 60 }],
      ],
      gold: 60,
    })
    renderParty()
    const section = await lia()
    const slots = await within(section).findByRole('list', {
      name: 'Cofre (2 de 30 slots)',
    })
    await waitFor(() =>
      expect(texts(slots)).toEqual(['2× Peixe Prateado', '1× Poção de Cura']),
    )
    expect(
      within(section).getByText('Ouro no cofre 60 (capacidade 2000)'),
    ).toBeInTheDocument()
    const decks = within(section).getByRole('list', {
      name: 'Decks guardados (até 10 slots de deck, contando a build em uso)',
    })
    expect(texts(within(decks).getByRole('list', { name: 'Deck 1' }))).toEqual([
      '30× Força',
      '30× Resistência',
    ])
    expect(texts(within(decks).getByRole('list', { name: 'Deck 2' }))).toEqual([
      '60× Resistência',
    ])
    expect(
      within(decks).getAllByRole('article', { name: 'Atributo Básico' }),
    ).toHaveLength(3)
    expect(within(section).queryByText('Cofre vazio.')).not.toBeInTheDocument()
    expect(
      within(section).queryByText('Nenhum deck guardado.'),
    ).not.toBeInTheDocument()
  })

  it('REQ-50: o nome mostra "…" até a carta chegar', async () => {
    sessionWithVault({
      slots: [{ cardId: 'fixture.silver-fish', quantity: 1 }],
      decks: [],
      gold: 0,
    })
    server.use(
      http.get('*/catalog/cards/fixture.silver-fish', async () => {
        await new Promise(() => {})
      }),
    )
    renderParty()
    const slots = await within(await lia()).findByRole('list', {
      name: 'Cofre (1 de 30 slots)',
    })
    expect(within(slots).getByRole('listitem')).toHaveTextContent('1× …')
  })
})

describe('REQ-149: cofre só dentro do cofre', () => {
  it('REQ-149: a ficha do host não mostra o conteúdo do cofre', async () => {
    renderParty()
    const sheet = await openSheet('Lia')
    expect(
      within(sheet).queryByRole('heading', { name: /^Cofre/ }),
    ).not.toBeInTheDocument()
    expect(within(sheet).queryByText(/Ouro no cofre/)).not.toBeInTheDocument()
    expect(within(sheet).queryByText(/Decks guardados/)).not.toBeInTheDocument()
  })

  it('REQ-149/REQ-359: "Usar cofre" abre a tela "Cofre" com o conteúdo e a seção "Usar cofre"; "Voltar ao mapa" fecha', async () => {
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    await openHere()
    fireEvent.click(screen.getByRole('button', { name: 'Usar cofre' }))
    const modal = await screen.findByRole('dialog', { name: 'Cofre' })
    expect(
      within(modal).getByRole('heading', { name: 'Cofre (0 de 30 slots)' }),
    ).toBeInTheDocument()
    expect(
      within(modal).getByRole('region', { name: 'Usar cofre' }),
    ).toBeInTheDocument()
    fireEvent.click(backToMap())
    expect(screen.queryByRole('dialog', { name: 'Cofre' })).toBeNull()
  })
})

describe('REQ-51: Vasculhar', () => {
  const fish = 'fixture.silver-fish'
  const fishName = 'Peixe Prateado'
  const [rod] = partyFishingRodInSessionFixture.members
  const scavengeButton = (name = fishName) =>
    screen.getByRole('button', { name: `Vasculhar ${name}` })

  function sessionWithTargets(scavengeTargets: string[]): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyFishingRodInSessionFixture,
          members: [{ ...rod, player: { ...rod.player, scavengeTargets } }],
        }),
      ),
    )
  }

  async function openRod(): Promise<void> {
    renderParty(partyFishingRodInSessionFixture.id)
    await openScavenge()
    await screen.findByRole('button', { name: `Vasculhar ${fishName}` })
  }

  it('REQ-51: com scavenge, "Vasculhar" fica no popover da zona (REQ-139), depois de "Ajustar deck", e abre o modal (REQ-353) com um botão por carta de scavengeTargets, na ordem recebida', async () => {
    sessionWithTargets([fish, 'fixture.healing-potion'])
    renderParty(partyFishingRodInSessionFixture.id)
    const here = await openHere()
    const button = within(here).getByRole('button', { name: 'Vasculhar' })
    const adjust = screen.getByRole('button', { name: 'Ajustar deck' })
    expect(
      adjust.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    fireEvent.click(button)
    const group = screen.getByRole('group', { name: 'Vasculhar' })
    await waitFor(() =>
      expect(
        within(group)
          .getAllByRole('button')
          .map((b) => b.getAttribute('aria-label')),
      ).toEqual([`Vasculhar ${fishName}`, 'Vasculhar Poção de Cura']),
    )
  })

  it('REQ-51: sem scavenge não há o grupo', async () => {
    renderParty()
    await openHere()
    await screen.findByRole('button', { name: 'Ajustar deck' })
    expect(
      screen.queryByRole('button', { name: 'Vasculhar' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-51: envia { scavenge, cardId } sem confirmação, desabilita os botões de ação e, com 200, mostra o Party e "Você achou {nome}."', async () => {
    let body: unknown
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyScavengedFixture)
      }),
    )
    await openRod()
    fireEvent.click(scavengeButton())
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Encerrar a vez' }),
      ).toBeDisabled(),
    )
    await openHere()
    expect(screen.getByRole('button', { name: 'Ajustar deck' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Vasculhar' })).toBeDisabled()
    expect(body).toEqual({ type: 'scavenge', cardId: fish })
    release()
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('status')
          .some(({ textContent }) => textContent === `Você achou ${fishName}.`),
      ).toBe(true),
    )
    await openInventory()
    expect(
      within(screen.getByRole('list', { name: /^Inventário/ }))
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['1× Vara de Pesca', `1× ${fishName}`])
    expect(screen.getByRole('region', { name: 'A vez' })).toHaveTextContent(
      '2 pontos de ação',
    )
  })

  it('REQ-51: com found false, "{nome} não estava no deck de recompensas."', async () => {
    const [scavenged] = partyScavengedFixture.members
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({
          ...partyScavengedFixture,
          members: [
            {
              ...scavenged,
              player: {
                ...scavenged.player,
                inventory: [{ cardId: 'fixture.fishing-rod', quantity: 1 }],
                lastScavenge: { cardId: fish, found: false, delivery: 'none' },
              },
            },
          ],
        }),
      ),
    )
    await openRod()
    fireEvent.click(scavengeButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        `${fishName} não estava no deck de recompensas.`,
      ),
    )
  })

  it('REQ-51: 409 inventoryFull mostra a message e "Não há espaço no inventário."; nada muda', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(actionPrepareNotAllowedFixture('inventoryFull'), {
          status: 409,
        }),
      ),
    )
    await openRod()
    fireEvent.click(scavengeButton())
    await waitFor(() =>
      expect(status().textContent).toBe(
        'Esta ação não é permitida agora. Não há espaço no inventário.',
      ),
    )
    await openHere()
    expect(screen.getByRole('button', { name: 'Vasculhar' })).toBeEnabled()
    expect(screen.getByRole('region', { name: 'A vez' })).toHaveTextContent(
      '3 pontos de ação',
    )
  })

  it('REQ-51: 409 com outro motivo (notScavengeable, pelo MSW) mostra só a message', async () => {
    sessionWithTargets(['fixture.healing-potion'])
    renderParty(partyFishingRodInSessionFixture.id)
    await openScavenge()
    fireEvent.click(
      await screen.findByRole('button', { name: 'Vasculhar Poção de Cura' }),
    )
    await waitFor(() =>
      expect(status().textContent).toBe('Esta ação não é permitida agora.'),
    )
  })

  it('REQ-51: outro erro §1.4 mostra a message e falha de rede o texto genérico (REQ-35)', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    await openRod()
    fireEvent.click(scavengeButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await openScavenge()
    fireEvent.click(scavengeButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-52: Usar cofre', () => {
  const [base] = partyInSessionFixture.members
  const potion = 'fixture.healing-potion'
  const strength = 'fixture.strength-basic'
  const endurance = 'fixture.endurance-basic'
  const turnRegion = () => screen.getByRole('region', { name: 'A vez' })
  const vaultButton = () => screen.queryByRole('button', { name: 'Usar cofre' })
  const section = () => screen.queryByRole('region', { name: 'Usar cofre' })
  const form = (name: string) => within(section()!).getByRole('group', { name })
  const opsList = () =>
    within(section()!).getByRole('list', { name: 'Operações' })
  const opTexts = () =>
    within(opsList())
      .queryAllByRole('listitem')
      .map((li) => li.firstChild?.textContent)
  const inSection = (name: string) =>
    within(section()!).getByRole('button', { name })

  /** Lia com inventário, pasta, cofre com slots, um deck e ouro. */
  function richSession(): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyInSessionFixture,
          members: [
            {
              ...base,
              player: {
                ...base.player,
                inventory: [{ cardId: potion, quantity: 3 }],
                tcgFolder: [{ cardId: 'fixture.dexterity-basic', copies: 2 }],
                vault: {
                  slots: [
                    { cardId: potion, quantity: 1 },
                    { cardId: strength, quantity: 10 },
                  ],
                  decks: [[{ cardId: endurance, copies: 60 }]],
                  gold: 100,
                },
              },
            },
          ],
        }),
      ),
    )
  }

  async function openSection(): Promise<void> {
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    await openHere()
    fireEvent.click(vaultButton()!)
    await screen.findByRole('region', { name: 'Usar cofre' })
  }

  function addGold(button: 'Guardar ouro' | 'Retirar ouro', amount: string) {
    const gold = form('Ouro')
    fireEvent.change(
      within(gold).getByRole('spinbutton', { name: 'Quantidade de ouro' }),
      { target: { value: amount } },
    )
    fireEvent.click(within(gold).getByRole('button', { name: button }))
  }

  async function addCard(
    formName: string,
    cardName: string,
    quantity: string,
  ): Promise<void> {
    const group = form(formName)
    const select = within(group).getByRole('combobox', { name: 'Carta' })
    const option = await within(select).findByRole('option', { name: cardName })
    fireEvent.change(select, {
      target: { value: (option as HTMLOptionElement).value },
    })
    fireEvent.change(
      within(group).getByRole('spinbutton', { name: 'Quantidade' }),
      { target: { value: quantity } },
    )
    fireEvent.click(within(group).getByRole('button', { name: 'Acrescentar' }))
  }

  function rejectWith(details: Record<string, unknown>): void {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Esta ação não é permitida agora.',
              details,
            },
          },
          { status: 409 },
        ),
      ),
    )
  }

  it('REQ-52: com useVault, "Usar cofre" fica no popover da zona (REQ-139), depois de "Vasculhar"', async () => {
    renderParty(partyFishingRodInSessionFixture.id)
    await openHere()
    const button = await screen.findByRole('button', { name: 'Vasculhar' })
    expect(
      button.compareDocumentPosition(vaultButton()!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('REQ-52: sem useVault não há botão', async () => {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json(partyMovedToStoneBendFixture),
      ),
    )
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    expect(vaultButton()).toBeNull()
  })

  it('REQ-52: abre a seção abaixo de "A vez" com "Nenhuma operação.", desabilita o botão e o Confirmar', async () => {
    await openSection()
    await openHere()
    expect(vaultButton()).toBeDisabled()
    // REQ-149: a seção abre no modal "Cofre".
    expect(screen.getByRole('dialog', { name: 'Cofre' })).toContainElement(
      section()!,
    )

    expect(section()).toHaveTextContent('Nenhuma operação.')
    expect(inSection('Confirmar (1 ponto de ação)')).toBeDisabled()
    for (const name of [
      'Guardar no cofre',
      'Retirar do cofre',
      'Descartar do cofre',
      'Ouro',
      'Guardar deck',
      'Editar build',
    ]) {
      expect(form(name)).toBeInTheDocument()
    }
  })

  it('REQ-52: as seleções mostram o estado recebido; sem carta escolhida, "Acrescentar" fica desabilitado', async () => {
    richSession()
    await openSection()
    const options = (name: string) =>
      within(within(form(name)).getByRole('combobox', { name: 'Carta' }))
        .getAllByRole('option')
        .slice(1)
        .map((o) => o.textContent)
    await waitFor(() =>
      expect(options('Guardar no cofre')).toEqual([
        'Destreza',
        'Poção de Cura',
      ]),
    )
    expect(options('Retirar do cofre')).toEqual(['Poção de Cura', 'Força'])
    expect(options('Descartar do cofre')).toEqual(['Poção de Cura', 'Força'])
    expect(
      within(form('Guardar no cofre')).getByRole('spinbutton', {
        name: 'Quantidade',
      }),
    ).toHaveValue(1)
    expect(
      within(form('Guardar no cofre')).getByRole('button', {
        name: 'Acrescentar',
      }),
    ).toBeDisabled()
    expect(form('Descartar do cofre')).toHaveTextContent(
      'A carta descartada vai para o limbo e não volta.',
    )
  })

  it('REQ-52: cada formulário só acrescenta à lista, com a descrição da operação; nada é enviado', async () => {
    const sent = vi.fn()
    server.use(
      http.post('*/parties/:partyId/actions', () => {
        sent()
        return HttpResponse.json(partyVaultUsedFixture)
      }),
    )
    richSession()
    await openSection()
    await addCard('Guardar no cofre', 'Poção de Cura', '2')
    await addCard('Retirar do cofre', 'Força', '3')
    await addCard('Descartar do cofre', 'Poção de Cura', '1')
    addGold('Guardar ouro', '60')
    addGold('Retirar ouro', '5')
    const deck = form('Guardar deck')
    fireEvent.change(
      within(deck).getByRole('spinbutton', { name: 'Cópias de Força' }),
      { target: { value: '7' } },
    )
    fireEvent.click(within(deck).getByRole('button', { name: 'Acrescentar' }))
    fireEvent.click(inSection('Desmontar deck 1'))
    fireEvent.click(inSection('Usar deck 1 como build'))
    const build = form('Editar build')
    expect(build).toHaveTextContent('Na build: 30')
    expect(build).toHaveTextContent('No cofre: 10')
    fireEvent.change(
      within(build).getByRole('spinbutton', {
        name: 'Cópias na build de Resistência',
      }),
      { target: { value: '0' } },
    )
    fireEvent.click(within(build).getByRole('button', { name: 'Acrescentar' }))
    expect(opTexts()).toEqual([
      '1. Guardar 2× Poção de Cura',
      '2. Retirar 3× Força',
      '3. Descartar 1× Poção de Cura',
      '4. Guardar 60 de ouro',
      '5. Retirar 5 de ouro',
      '6. Guardar deck de 7 cartas',
      '7. Desmontar deck 1',
      '8. Usar deck 1 como build',
      '9. Editar a build (30 cartas)',
    ])
    expect(section()).not.toHaveTextContent('Nenhuma operação.')
    expect(sent).not.toHaveBeenCalled()
  })

  it.each([
    [
      'Guardar no cofre',
      'Quantidade',
      '0',
      'Use um número inteiro a partir de 1.',
    ],
    ['Ouro', 'Quantidade de ouro', '', 'Use um número inteiro a partir de 1.'],
    [
      'Guardar deck',
      'Cópias de Força',
      '-1',
      'Use um número inteiro a partir de 0.',
    ],
    [
      'Editar build',
      'Cópias na build de Força',
      '1.5',
      'Use um número inteiro a partir de 0.',
    ],
  ])(
    'REQ-52: em "%s", "%s" com "%s" não acrescenta e mostra "%s" por aria-describedby',
    async (formName, fieldName, value, message) => {
      richSession()
      await openSection()
      const group = form(formName)
      if (formName === 'Guardar no cofre') {
        const select = within(group).getByRole('combobox', { name: 'Carta' })
        await within(select).findByRole('option', { name: 'Poção de Cura' })
        fireEvent.change(select, { target: { value: potion } })
      }
      const field = await within(group).findByRole('spinbutton', {
        name: fieldName,
      })
      fireEvent.change(field, { target: { value } })
      fireEvent.click(
        within(group).getByRole('button', {
          name: formName === 'Ouro' ? 'Guardar ouro' : 'Acrescentar',
        }),
      )
      expect(field).toHaveAccessibleDescription(message)
      expect(opTexts()).toEqual([])
    },
  )

  it('REQ-52: "Remover", "Subir" e "Descer" mudam a lista; nas pontas, Subir/Descer ficam desabilitados', async () => {
    await openSection()
    addGold('Guardar ouro', '1')
    addGold('Guardar ouro', '2')
    addGold('Guardar ouro', '3')
    const item = (i: number) => within(opsList()).getAllByRole('listitem')[i]
    expect(
      within(item(0)).getByRole('button', { name: 'Subir' }),
    ).toBeDisabled()
    expect(
      within(item(2)).getByRole('button', { name: 'Descer' }),
    ).toBeDisabled()
    fireEvent.click(within(item(0)).getByRole('button', { name: 'Descer' }))
    expect(opTexts()).toEqual([
      '1. Guardar 2 de ouro',
      '2. Guardar 1 de ouro',
      '3. Guardar 3 de ouro',
    ])
    fireEvent.click(within(item(2)).getByRole('button', { name: 'Subir' }))
    expect(opTexts()).toEqual([
      '1. Guardar 2 de ouro',
      '2. Guardar 3 de ouro',
      '3. Guardar 1 de ouro',
    ])
    fireEvent.click(within(item(1)).getByRole('button', { name: 'Remover' }))
    expect(opTexts()).toEqual(['1. Guardar 2 de ouro', '2. Guardar 1 de ouro'])
  })

  it('REQ-52/REQ-359: "Voltar ao mapa" fecha a seção sem enviar; ao reabrir, a lista começa vazia', async () => {
    const sent = vi.fn()
    server.use(
      http.post('*/parties/:partyId/actions', () => {
        sent()
        return HttpResponse.json(partyVaultUsedFixture)
      }),
    )
    await openSection()
    addGold('Guardar ouro', '60')
    fireEvent.click(backToMap())
    expect(section()).toBeNull()
    await openHere()
    expect(vaultButton()).toBeEnabled()
    fireEvent.click(vaultButton()!)
    expect(section()).toHaveTextContent('Nenhuma operação.')
    expect(sent).not.toHaveBeenCalled()
  })

  it('REQ-52: "Confirmar" envia o lote na ordem da lista, com os botões desabilitados; com 200 fecha e mostra "Cofre: 3 operações feitas."', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyVaultUsedFixture)
      }),
    )
    richSession()
    await openSection()
    await addCard('Guardar no cofre', 'Poção de Cura', '2')
    addGold('Guardar ouro', '60')
    await addCard('Descartar do cofre', 'Poção de Cura', '1')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(inSection('Confirmar (1 ponto de ação)')).toBeDisabled(),
    )
    expect(backToMap()).toBeDisabled()
    expect(
      within(opsList()).getAllByRole('button', { name: 'Remover' })[0],
    ).toBeDisabled()
    expect(
      within(turnRegion()).getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeDisabled()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(body).toEqual({
      type: 'useVault',
      operations: [
        { operation: 'store', cardId: potion, quantity: 2 },
        { operation: 'storeGold', amount: 60 },
        { operation: 'discard', cardId: potion, quantity: 1 },
      ],
    })
    release()
    await waitFor(() =>
      expect(status()).toHaveTextContent('Cofre: 3 operações feitas.'),
    )
    expect(section()).toBeNull()
    await openHere()
    fireEvent.click(vaultButton()!)
    expect(
      await screen.findByText('Ouro no cofre 60 (capacidade 2000)'),
    ).toBeInTheDocument()
  })

  it('REQ-52: as operações de deck e de build vão no formato do contrato', async () => {
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(partyVaultUsedFixture)
      }),
    )
    richSession()
    await openSection()
    const deck = form('Guardar deck')
    fireEvent.change(
      await within(deck).findByRole('spinbutton', { name: 'Cópias de Força' }),
      { target: { value: '7' } },
    )
    fireEvent.click(within(deck).getByRole('button', { name: 'Acrescentar' }))
    fireEvent.click(inSection('Desmontar deck 1'))
    fireEvent.click(inSection('Usar deck 1 como build'))
    const build = form('Editar build')
    fireEvent.change(
      within(build).getByRole('spinbutton', {
        name: 'Cópias na build de Força',
      }),
      { target: { value: '40' } },
    )
    fireEvent.click(within(build).getByRole('button', { name: 'Acrescentar' }))
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(status()).toHaveTextContent('Cofre: 4 operações feitas.'),
    )
    expect(body).toEqual({
      type: 'useVault',
      operations: [
        { operation: 'saveDeck', cards: [{ cardId: strength, copies: 7 }] },
        { operation: 'unpackDeck', deckIndex: 0 },
        { operation: 'swapBuild', deckIndex: 0 },
        {
          operation: 'editBuild',
          build: [
            { cardId: endurance, copies: 30 },
            { cardId: strength, copies: 40 },
          ],
        },
      ],
    })
  })

  it('REQ-52: "1 operação feita" no singular', async () => {
    await openSection()
    addGold('Guardar ouro', '60')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(status()).toHaveTextContent('Cofre: 1 operação feita.'),
    )
  })

  it('REQ-52: pelo MSW, o take de 5 é recusado: a seção fica aberta, o item 2 marcado "Recusada" e o texto de notInVault', async () => {
    richSession()
    await openSection()
    addGold('Retirar ouro', '10')
    await addCard('Retirar do cofre', 'Poção de Cura', '5')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'Esta ação não é permitida agora. Não há essa quantidade de Poção de Cura no cofre.',
      ),
    )
    const items = within(opsList()).getAllByRole('listitem')
    expect(items[0]).not.toHaveTextContent('Recusada')
    expect(items[1]).toHaveTextContent('Recusada')
    expect(status()).not.toHaveTextContent('Cofre:')
    expect(status()).not.toHaveTextContent('Esta ação')
  })

  it.each([
    [
      'notInInventory',
      'Poção de Cura não está no inventário nessa quantidade.',
    ],
    ['notInTcgFolder', 'Não há essas cópias de Poção de Cura na pasta de TCG.'],
    ['notStorable', 'Poção de Cura não pode ir para o cofre.'],
    ['vaultFull', 'O cofre está cheio.'],
    ['notEnoughGold', 'Não há ouro suficiente na bolsa.'],
    ['vaultGoldFull', 'O ouro passaria da capacidade do cofre.'],
    ['notEnoughVaultGold', 'Não há ouro suficiente no cofre.'],
    ['purseFull', 'O ouro passaria da capacidade da bolsa.'],
    ['notAttribute', 'Poção de Cura não é carta de atributo.'],
    ['deckSlotsFull', 'Não há slot de deck livre.'],
    ['deckNotFound', 'Esse deck guardado não existe.'],
    ['inventoryFull', 'Não há espaço no inventário.'],
    [
      'tcgFolderFull',
      'Não há espaço na pasta de TCG para as cartas que saíram da build.',
    ],
    ['buildBelowMinimum', 'A build ficou abaixo do mínimo de cartas.'],
    ['notOwned', 'Você não tem cópias suficientes de Poção de Cura.'],
    ['copyLimitExceeded', 'Poção de Cura passou do limite de cópias no deck.'],
  ])(
    'REQ-52: 409 %s, sem cardId, usa a carta da operação recusada: "%s"',
    async (reason, text) => {
      rejectWith({ reason, operationIndex: 0 })
      richSession()
      await openSection()
      await addCard('Guardar no cofre', 'Poção de Cura', '1')
      fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
      await waitFor(() =>
        expect(section()).toHaveTextContent(
          `Esta ação não é permitida agora. ${text}`,
        ),
      )
    },
  )

  it('REQ-52: 409 com cardId usa a carta de details.cardId', async () => {
    rejectWith({ reason: 'notStorable', cardId: strength, operationIndex: 0 })
    richSession()
    await openSection()
    await addCard('Guardar no cofre', 'Poção de Cura', '1')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent('Força não pode ir para o cofre.'),
    )
  })

  it('REQ-52: 409 com outro motivo (noActionPoints) mostra só a message, sem marca', async () => {
    rejectWith({ reason: 'noActionPoints' })
    await openSection()
    addGold('Guardar ouro', '1')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent('Esta ação não é permitida agora.'),
    )
    expect(opsList()).not.toHaveTextContent('Recusada')
    expect(opTexts()).toEqual(['1. Guardar 1 de ouro'])
  })

  it('REQ-195: 409 paymentRestricted no cofre mostra a message uma vez', async () => {
    rejectWith({ reason: 'paymentRestricted' })
    await openSection()
    addGold('Guardar ouro', '1')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent('Esta ação não é permitida agora.'),
    )
    expect(
      section()!.textContent!.split('Esta ação não é permitida agora.'),
    ).toHaveLength(2)
  })

  it('REQ-52: editar a lista depois da recusa tira a marca e o texto', async () => {
    rejectWith({ reason: 'purseFull', operationIndex: 0 })
    await openSection()
    addGold('Retirar ouro', '1')
    addGold('Retirar ouro', '2')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() => expect(opsList()).toHaveTextContent('Recusada'))
    fireEvent.click(
      within(within(opsList()).getAllByRole('listitem')[1]).getByRole(
        'button',
        { name: 'Remover' },
      ),
    )
    expect(opsList()).not.toHaveTextContent('Recusada')
    expect(section()).not.toHaveTextContent('Esta ação não é permitida agora.')
  })

  it('REQ-52: outro erro §1.4 e falha de rede mantêm a seção com a lista', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(partySessionNotActiveFixture, { status: 409 }),
      ),
    )
    await openSection()
    addGold('Guardar ouro', '1')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'Não há sessão em andamento neste grupo.',
      ),
    )
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(section()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(opTexts()).toEqual(['1. Guardar 1 de ouro'])
  })
})
describe('REQ-62: escolha de efeitos disparados', () => {
  const choice = () =>
    screen.findByRole('region', { name: 'Efeitos disparados' })
  const snapshot = async (id: string) =>
    partySchema.parse(await getJson(`/parties/${id}`))
  const resolve = (
    id: string,
    choiceId: string,
    effectId: string,
    decision: 'pay' | 'decline',
  ) =>
    requestJson('POST', `/parties/${id}/actions`, {
      type: 'resolveTriggeredEffect',
      choiceId,
      effectId,
      decision,
    })

  it.each([
    ['party-trigger-anticipation-decline', 'Recusar', 1, 0],
    ['party-trigger-anticipation', 'Pagar', 0, 1],
  ])('confirma ouro e vida após %s', async (id, button, gold, healed) => {
    const before = (await snapshot(id)).members[0]!.player
    renderParty(id)
    const panel = await choice()
    expect(screen.queryByRole('button', { name: 'Revelar carta' })).toBeNull()
    fireEvent.click(within(panel).getByRole('button', { name: button }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    const after = await snapshot(id)
    expect(after.triggeredEffectChoice).toBeNull()
    expect(after.members[0]!.player).toMatchObject({
      gold,
      health: before.health + healed,
    })
    await openHostSheet()
    expect(screen.getByText(new RegExp(`Ouro ${gold} `))).toBeVisible()
  })

  it('recarrega a pausa inimiga e exibe somente o novo lote em ordem', async () => {
    const id = 'party-combat-reveal'
    const first = renderParty(id)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    await choice()
    const paused = (await snapshot(id)).triggeredEffectChoice
    expect(paused).toMatchObject({
      choiceId: 'choice-1',
      effects: [{ effectId: 'passive-gold' }],
    })
    first.unmount()
    renderParty(id)
    const panel = await choice()
    expect((await snapshot(id)).triggeredEffectChoice).toEqual(paused)
    // REQ-341: ao recarregar, nada é repetido.
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull()
    fireEvent.click(within(panel).getByRole('button', { name: 'Recusar' }))
    expect(await screen.findByText(/^Lobo Cinzento → Lia/)).toBeInTheDocument()
    expect(screen.queryByText(/Combate iniciado/)).toBeNull()
    await skipCombat()
    expect(await openAttack()).toBeEnabled()
  })

  it('resolve o automático primeiro e usa a próxima escolha sem opção de pagar', async () => {
    const id = 'party-trigger-simultaneous'
    renderParty(id)
    let panel = await choice()
    expect(within(panel).getByRole('button', { name: 'Pagar' })).toBeEnabled()
    fireEvent.click(within(panel).getByRole('button', { name: 'Resolver' }))
    await skipCombat()
    panel = await choice()
    expect(within(panel).queryByRole('button', { name: 'Pagar' })).toBeNull()
    expect(within(panel).queryByText('Pagar 1 ouro')).toBeNull()
    expect((await snapshot(id)).triggeredEffectChoice).toMatchObject({
      choiceId: 'choice-2',
      effects: [{ effectId: 'passive-gold', canPay: false }],
    })
    fireEvent.click(within(panel).getByRole('button', { name: 'Recusar' }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    expect((await snapshot(id)).members[0]!.player.gold).toBe(0)
  })

  it.each(['Pagar', 'Recusar'])(
    'resolve o opcional primeiro ao escolher %s',
    async (button) => {
      const id = 'party-trigger-simultaneous'
      renderParty(id)
      const panel = await choice()
      const before = (await snapshot(id)).members[0]!.player
      const optional = within(panel).getByRole('group', {
        name: /Pague 1 ouro/,
      })
      fireEvent.click(within(optional).getByRole('button', { name: button }))
      await waitFor(() => expect(panel).not.toBeInTheDocument())
      const after = await snapshot(id)
      expect(after.triggeredEffectChoice).toBeNull()
      expect(after.members[0]!.player).toMatchObject({
        gold: 0,
        health: before.health + Number(button === 'Pagar'),
      })
      await skipCombat()
      expect(await openAttack()).toBeEnabled()
    },
  )

  it('exibe a recusa de uma escolha consumida e preserva a última projeção confirmada', async () => {
    const id = 'party-trigger-simultaneous'
    renderParty(id)
    fireEvent.click(
      within(await choice()).getByRole('button', { name: 'Resolver' }),
    )
    await skipCombat()
    const panel = await choice()
    const decline = within(panel).getByRole('button', { name: 'Recusar' })
    const request = () => resolve(id, 'choice-2', 'passive-gold', 'decline')
    await request()
    const consumed = await snapshot(id)
    await expect(request()).rejects.toMatchObject({
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'staleTriggeredEffectChoice' },
    })
    fireEvent.click(decline)
    await waitFor(() =>
      expect(status()).toHaveTextContent(actionNotAllowedFixture.error.message),
    )
    expect(decline).toBeEnabled()
    expect(await snapshot(id)).toEqual(consumed)
  })

  it('mantém a tela e o save após pagamento inválido e permite tentar novamente', async () => {
    const id = 'party-trigger-invalid'
    renderParty(id)
    const panel = await choice()
    const pay = within(panel).getByRole('button', { name: 'Pagar' })
    expect(pay).toBeDisabled()
    fireEvent.click(within(panel).getByRole('checkbox', { name: /h1/ }))
    expect(pay).toBeEnabled()
    const initial = await snapshot(id)
    const details = { reason: 'paymentInvalid' }
    await expect(
      resolve(id, 'choice-2', 'passive-discard', 'pay'),
    ).rejects.toMatchObject({
      code: 'ACTION_NOT_ALLOWED',
      details,
    })
    const refusal = { error: { ...actionNotAllowedFixture.error, details } }
    server.use(
      http.post(
        `*/parties/${id}/actions`,
        () => HttpResponse.json(refusal, { status: 409 }),
        { once: true },
      ),
    )
    fireEvent.click(pay)
    await waitFor(() =>
      expect(status()).toHaveTextContent(refusal.error.message),
    )
    expect(pay).toBeEnabled()
    expect(await snapshot(id)).toEqual(initial)
    fireEvent.click(pay)
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    expect((await snapshot(id)).triggeredEffectChoice).toBeNull()
  })
})

describe('REQ-61: combate solo', () => {
  it('REQ-341: revela, apresenta o lote, ataca e restaura a recompensa após Reflexão fatal', async () => {
    const id = 'party-combat-solo'
    const first = renderParty(id)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    const combat = await screen.findByRole('region', { name: 'Lobo Cinzento' })
    expect(within(combat).getByText(/^Combate iniciado/)).toBeInTheDocument()
    expect(endButton()).toBeDisabled()
    await skipCombat()
    // REQ-357: a linha do tempo já diz de quem é o turno.
    expect(within(combat).queryByText(/Turno de Lia/)).toBeNull()
    fireEvent.click(await openAttack())
    // O fim só aparece depois da última transição.
    expect(await screen.findByText(/^Lia → Lobo Cinzento/)).toBeInTheDocument()
    expect(screen.queryByText(/Vitória.*caído/)).toBeNull()
    expect(
      screen.queryByRole('region', { name: 'Recompensa pendente' }),
    ).toBeNull()
    await skipCombat()
    expect(await screen.findByText(/Vitória.*caído/)).toBeInTheDocument()
    first.unmount()
    renderParty(id)
    const reward = await screen.findByRole('region', {
      name: 'Recompensa pendente',
    })
    // REQ-305: ao recarregar, o resultado não reabre; a escolha continua.
    expect(screen.getByRole('region', { name: 'Mapa' })).toBeInTheDocument()
    expect(screen.queryByText(/Vitória.*caído/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull()
    fireEvent.click(within(reward).getByRole('button', { name: 'Deixar' }))
    await waitFor(() => expect(reward).not.toBeInTheDocument())
  })

  it('REQ-341: o combate que termina na própria revelação também é apresentado', async () => {
    renderParty('party-combat-immediate')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    // A carta só é conhecida agora: a apresentação espera ela carregar.
    expect(
      await screen.findByText(/^Combate iniciado · Lobo Cinzento/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Vitória.*caído/)).toBeNull()
    expect(
      screen.getByRole('list', { name: 'Ordem de combate' }),
    ).toHaveTextContent('Lia')
    await skipCombat()
    expect(await screen.findByText(/Vitória.*caído/)).toBeInTheDocument()
  })

  it('restaura um combate em andamento sem repetir o lote anterior', async () => {
    const id = 'party-combat-active'
    const { unmount } = renderParty(id)
    fireEvent.click(
      within(await openFighter()).getByRole('button', { name: /^Usar strike/ }),
    )
    expect(await screen.findByText(/usou strike/)).toBeInTheDocument()
    unmount()
    renderParty(id)
    const combat = await screen.findByRole('region', { name: 'Lobo Cinzento' })
    expect(within(combat).queryByText(/Turno de Lia/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pular' })).toBeNull()
    expect(await openAttack()).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: /^Usar strike/ }),
    ).not.toBeInTheDocument()
  })

  it('REQ-270 preserva unidades e cópias após recusa e omite amplify ao voltar a zero', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties/:id/actions', async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          {
            error: {
              ...actionNotAllowedFixture.error,
              message: 'Custo recusado ' + bodies.length,
              details: { reason: 'notEnoughAmplifyCost' },
            },
          },
          { status: 409 },
        )
      }),
    )
    renderParty('party-combat-amplify')
    await openFighter()
    const units = await screen.findByLabelText('Unidades de Amplificar')
    const form = within(units.closest('fieldset')!)
    fireEvent.change(units, { target: { value: '1' } })
    fireEvent.click(form.getByLabelText(/s1/))
    const use = form.getByRole('button', { name: 'Confirmar' })
    fireEvent.click(use)
    await findToast('Custo recusado 1')
    expect(units).toHaveValue('1')
    expect(form.getByLabelText(/s1/)).toBeChecked()
    fireEvent.change(units, { target: { value: '0' } })
    fireEvent.click(use)
    await findToast('Custo recusado 2')
    expect(bodies[1]).not.toHaveProperty('amplify')
  })

  it('envia os custos manuais agregados de uma habilidade em Preparar com 0 PA', async () => {
    renderParty('party-combat-prepare')
    const ability = await screen.findByRole('group', {
      name: /Preparar habilidade/,
    })
    const use = within(ability).getByRole('button', { name: 'Usar habilidade' })
    expect(use).toBeDisabled()
    for (const quantity of within(ability).getAllByRole('spinbutton')) {
      fireEvent.change(quantity, { target: { value: '1' } })
    }
    fireEvent.click(within(ability).getByRole('checkbox', { name: /h1/ }))
    fireEvent.click(within(ability).getByRole('checkbox', { name: /weapon/ }))
    fireEvent.click(use)
    expect(await screen.findByText('Habilidade usada.')).toBeInTheDocument()
  })

  it.each([1, 2])(
    'envia habilidade de Área sem alvo individual com %i oponente(s)',
    async (count) => {
      const id = 'party-combat-active'
      const { party } = combatScenario(id)!
      const combat = party.combat!
      const [enemy] = combat.enemies
      const enemies =
        count === 1
          ? [enemy]
          : [enemy, { ...enemy, id: 'wolf-2', blockIndex: 1 }]
      const snapshot = {
        ...party,
        combat: {
          ...combat,
          card: {
            ...combat.card,
            enemies: enemies.flatMap(() => combat.card.enemies),
          },
          enemies,
          abilities: [
            { ...combat.abilities[0], targetIds: enemies.map(({ id }) => id) },
          ],
        },
      }
      const submit = vi.fn()
      server.use(
        http.post(`*/parties/${id}/session`, () => HttpResponse.json(snapshot)),
        http.get(`*/parties/${id}`, () => HttpResponse.json(snapshot)),
        http.get('*/catalog/cards/fixture.short-sword', () =>
          HttpResponse.json({
            ...shortSwordFixture,
            abilities: [
              {
                id: 'strike',
                name: 'Onda de Água',
                text: '',
                form: 'area',
                element: 'water',
                cost: [],
                power: 1,
                effects: [],
                cooldown: 0,
                timing: 'combat',
                classRestriction: [],
                usesPerTurn: 1,
                target: 'allOpponents',
                duration: null,
                channel: null,
              },
            ],
          }),
        ),
        http.post(`*/parties/${id}/actions`, async ({ request }) => {
          submit(await request.json())
          return HttpResponse.json(snapshot)
        }),
      )
      renderParty(id)
      const use = within(await openFighter()).getByRole('button', {
        name: /^Usar Onda de Água/,
      })
      expect(use).toBeEnabled()
      fireEvent.click(use)
      await waitFor(() =>
        expect(submit).toHaveBeenCalledExactlyOnceWith({
          type: 'useAbility',
          combatId: combat.id,
          turnId: combat.turn.id,
          abilityId: 'strike',
          equipmentSlot: 'weapon',
        }),
      )
    },
  )

  it('REQ-312 e REQ-262: inimigos iguais aparecem como "#1", "#2" e "#3" nos participantes', async () => {
    renderParty('party-combat-crowd')
    const enemies = await screen.findByRole('list', { name: 'Inimigos' })
    expect(
      within(enemies)
        .getAllByRole('listitem')
        .map((item) => item.textContent?.split(' PV')[0]),
    ).toEqual(['#1 Lobo Cinzento', '#2 Lobo Cinzento', '#3 Lobo Cinzento'])
  })

  it.each([
    ['Fugir', 'Fuga'],
    ['Encerrar turno', 'Derrota'],
  ])('mostra o desfecho ao escolher %s', async (name, result) => {
    renderParty('party-combat-active')
    fireEvent.click(await screen.findByRole('button', { name }))
    if (name === 'Fugir')
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    await skipCombat()
    expect(
      await screen.findByText(new RegExp(result + ' ·')),
    ).toBeInTheDocument()
  })

  it.each([
    ['Inimigos', /^Usar strike/, /usou strike/],
    ['Aliados', /^Usar efeito de/, /ativou Concentrar/],
  ] as const)(
    'REQ-340: envia os IDs projetados pelo menu em %s',
    async (list, button, message) => {
      renderParty('party-combat-active')
      fireEvent.click(
        within(await openFighter(list)).getByRole('button', { name: button }),
      )
      expect(await screen.findByText(message)).toBeInTheDocument()
      await skipCombat()
      await openFighter()
      expect(screen.queryByRole('button', { name: button })).toBeNull()
    },
  )

  it('preserva o turno e o menu aberto se o POST recusar a ação', async () => {
    renderParty('party-combat-solo')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    const attack = await openAttack()
    server.use(
      http.post(
        '*/parties/party-combat-solo/actions',
        () =>
          HttpResponse.json(
            {
              error: {
                code: 'ACTION_NOT_ALLOWED',
                message: 'Ação recusada.',
                details: { reason: 'combatTargetUnavailable' },
              },
            },
            { status: 409 },
          ),
        { once: true },
      ),
    )
    fireEvent.click(attack)
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Este inimigo não pode ser atacado agora.',
      ),
    )
    expect(attack).toBeEnabled()
    fireEvent.click(attack)
    await skipCombat()
    expect(await screen.findByText(/Vitória.*caído/)).toBeInTheDocument()
  })
})

it('REQ-66 accepts a zone offer and displays its destination', async () => {
  renderParty('fixture.quest-board')
  await openHostSheet()
  const board = await screen.findByRole('region', { name: 'Quadro de missões' })
  fireEvent.click(
    within(board).getByRole('button', { name: 'Aceitar Entrega · 1 PA' }),
  )
  const open = screen.getByRole('region', { name: 'Missões abertas' })
  expect(await within(open).findByText('Destino: Porto')).toBeVisible()
  expect(within(board).queryByText('Entrega')).not.toBeInTheDocument()
  expect(
    within(open).queryByRole('button', { name: /Finalizar/ }),
  ).not.toBeInTheDocument()
})

it('REQ-67 shows the granted specialization and its inactive lock', async () => {
  renderParty('fixture.quest-trial')
  await openHostSheet()
  const finish = await screen.findByRole('button', { name: /Finalizar/ })
  fireEvent.click(finish)
  expect(
    await screen.findByText(/Especialização: Cavaleiro.*trava não cumprida/),
  ).toBeVisible()
})

it.each([
  ['com texto', 'Em combate, você e seus aliados ganham +2 de Defesa.'],
  ['com description null', null],
])(
  'REQ-370: a ficha do host mostra o texto da especialização, %s',
  async (_, description) => {
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json(
          classesFixture.map((definition) => ({
            ...definition,
            specializations: definition.specializations.map((entry) => ({
              ...entry,
              description,
            })),
          })),
        ),
      ),
    )
    renderParty('fixture.quest-trial')
    await openHostSheet()
    fireEvent.click(await screen.findByRole('button', { name: /Finalizar/ }))
    const line = await screen.findByText(
      /Especialização: Cavaleiro.*trava não cumprida/,
    )
    // Sem texto, a linha seguinte é a da vida, sem parágrafo vazio.
    expect(line.nextElementSibling).toHaveTextContent(description ?? /^Vida /)
  },
)

it('REQ-68 and REQ-69 show mentor costs and allow abandonment at zero AP', async () => {
  renderParty('fixture.quest-mentor')
  await openHostSheet()
  const train = await screen.findByRole('button', {
    name: /Treinar com mentor.*2 PA.*150 ouro/,
  })
  fireEvent.click(train)
  const open = screen.getByRole('region', { name: 'Missões abertas' })
  expect(await within(open).findByText('Vitórias de pé: 0/5')).toBeVisible()
  fireEvent.click(
    within(open).getByRole('button', { name: 'Abandonar Mentor · 0 PA' }),
  )
  await waitFor(() =>
    expect(within(open).queryByText('Mentor')).not.toBeInTheDocument(),
  )
  expect(screen.getByText(/Ouro 50 \(bolsa/)).toBeVisible()
})

it('REQ-69 displays shared progress before reward delivery and keeps it on reload', async () => {
  const id = 'fixture.quest-progress'
  const view = renderParty(id)
  await openHostSheet()
  fireEvent.click(
    await screen.findByRole('button', { name: /Aceitar provação.*Cavaleiro/ }),
  )
  fireEvent.click(await screen.findByRole('button', { name: /Continuar/ }))
  fireEvent.click(await screen.findByRole('button', { name: 'Revelar carta' }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Pagar requisito' }),
  )
  const reward = await screen.findByRole('region', {
    name: 'Recompensa pendente',
  })
  await openHostSheet()
  const open = screen.getByRole('region', { name: 'Missões abertas' })
  expect(within(open).getAllByText('Êxitos em eventos: 1/3')).toHaveLength(2)
  expect(within(open).queryByRole('button')).not.toBeInTheDocument()
  fireEvent.click(within(reward).getByRole('button', { name: 'Deixar' }))
  await waitFor(() => expect(reward).not.toBeInTheDocument())
  view.unmount()
  queryClient.clear()
  renderParty(id)
  await openHostSheet()
  const restored = await screen.findByRole('region', {
    name: 'Missões abertas',
  })
  expect(within(restored).getAllByText('Êxitos em eventos: 1/3')).toHaveLength(
    2,
  )
})

describe('REQ-75: abrir booster (Preparar e Usar cofre)', () => {
  const booster = 'fixture.booster'
  const boosterName = 'Booster de Teste'
  const [base] = partyInSessionFixture.members
  const openButton = () =>
    screen.getByRole('button', { name: `Abrir ${boosterName}` })

  function sessionWith(party: Party): void {
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.json(party)),
    )
  }

  function actionReturns(response: () => Response): { body: () => unknown } {
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return response()
      }),
    )
    return { body: () => body }
  }

  it('REQ-75: com prepare, só o slot de booster do inventário tem "Abrir {nome}"', async () => {
    sessionWith(partyWithBoosterFixture)
    renderParty(partyWithBoosterFixture.id)
    await openInventory()
    await screen.findByRole('button', { name: `Abrir ${boosterName}` })
    expect(screen.getAllByRole('button', { name: /^Abrir / })).toHaveLength(1)
  })

  it('REQ-75: sem prepare em availableActions não há "Abrir {nome}"', async () => {
    const [member] = partyWithBoosterFixture.members
    sessionWith({
      ...partyWithBoosterFixture,
      members: [
        {
          ...member,
          player: { ...member.player, availableActions: ['move', 'endTurn'] },
        },
      ],
    })
    renderParty(partyWithBoosterFixture.id)
    await openInventory()
    await within(screen.getByRole('dialog', { name: 'Inventário' })).findByText(
      `1× ${boosterName}`,
    )
    expect(
      screen.queryByRole('button', { name: /^Abrir / }),
    ).not.toBeInTheDocument()
  })

  it('REQ-75: "Abrir {nome}" envia { prepare, openBooster, cardId } sem confirmação e, com 200, mostra "Abriu {nome}." e as cartas na ordem recebida', async () => {
    sessionWith(partyWithBoosterFixture)
    const sent = actionReturns(() =>
      HttpResponse.json(partyBoosterOpenedFixture),
    )
    renderParty(partyWithBoosterFixture.id)
    await openInventory()
    await screen.findByRole('button', { name: `Abrir ${boosterName}` })
    fireEvent.click(openButton())
    await waitFor(() =>
      expect(status()).toHaveTextContent(`Abriu ${boosterName}.`),
    )
    expect(sent.body()).toEqual({
      type: 'prepare',
      operation: 'openBooster',
      cardId: booster,
    })
    const list = screen.getByRole('list', {
      name: `Cartas do booster ${boosterName}`,
    })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.firstElementChild?.textContent),
    ).toEqual([
      'Força → pasta de TCG',
      'Resistência → pasta de TCG',
      'Poção de Cura → inventário',
      'Destreza → pasta de TCG',
      'Minério de Ferro → inventário',
      'Força → pasta de TCG',
      'Peixe Prateado → inventário',
      'Lâmina do Crepúsculo → inventário',
    ])
  })

  it('REQ-184: mostra no resultado do booster as sete exclusivas e a sinérgica', async () => {
    renderParty('party-feat38-prepare')
    await openInventory()
    fireEvent.click(
      await screen.findByRole('button', { name: `Abrir ${boosterName}` }),
    )
    const list = within(
      await screen.findByRole('list', {
        name: `Cartas do booster ${boosterName}`,
      }),
    )
    await waitFor(() =>
      expect(
        list
          .getAllByRole('listitem')
          .map((item) => item.firstElementChild?.textContent),
      ).toEqual([
        ...Array.from({ length: 7 }, () => 'Força Exclusiva → pasta de TCG'),
        'Força e Resistência → pasta de TCG',
      ]),
    )
  })

  it('REQ-75: durante o pedido o botão fica desabilitado', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    sessionWith(partyWithBoosterFixture)
    server.use(
      http.post('*/parties/:partyId/actions', async () => {
        await gate
        return HttpResponse.json(partyBoosterOpenedFixture)
      }),
    )
    renderParty(partyWithBoosterFixture.id)
    await openInventory()
    await screen.findByRole('button', { name: `Abrir ${boosterName}` })
    fireEvent.click(openButton())
    await waitFor(() => expect(openButton()).toBeDisabled())
    release()
    await waitFor(() =>
      expect(status()).toHaveTextContent(`Abriu ${boosterName}.`),
    )
  })

  for (const [reason, text] of [
    ['notBooster', `${boosterName} não é um booster.`],
    ['boosterEmpty', 'A coleção deste booster não tem cartas disponíveis.'],
    [
      'tcgFolderFull',
      'A pasta de TCG precisa de espaço para todas as cartas do booster.',
    ],
  ] as const) {
    it(`REQ-75: 409 ${reason} no Preparar mostra a mensagem e o texto próprio`, async () => {
      sessionWith(partyWithBoosterFixture)
      actionReturns(() =>
        HttpResponse.json(marketRefusalFixture({ reason, cardId: booster }), {
          status: 409,
        }),
      )
      renderParty(partyWithBoosterFixture.id)
      await openInventory()
      await screen.findByRole('button', { name: `Abrir ${boosterName}` })
      fireEvent.click(openButton())
      await waitFor(() =>
        expect(status()).toHaveTextContent(
          `Esta ação não é permitida agora. ${text}`,
        ),
      )
      expect(
        screen.queryByRole('list', {
          name: `Cartas do booster ${boosterName}`,
        }),
      ).not.toBeInTheDocument()
    })
  }

  function vaultSession(): void {
    sessionWith({
      ...partyInSessionFixture,
      members: [
        {
          ...base,
          player: {
            ...base.player,
            inventory: [],
            vault: {
              slots: [
                { cardId: 'fixture.healing-potion', quantity: 1 },
                { cardId: booster, quantity: 1 },
                { cardId: 'fixture.arrows', quantity: 2 },
              ],
              decks: [],
              gold: 0,
            },
          },
        },
      ],
    })
  }

  async function openVault(): Promise<HTMLElement> {
    renderParty()
    await screen.findByRole('region', { name: 'A vez' })
    await openHere()
    fireEvent.click(screen.getByRole('button', { name: 'Usar cofre' }))
    return screen.findByRole('region', { name: 'Usar cofre' })
  }

  function addOpenBooster(vault: HTMLElement): void {
    const form = within(vault).getByRole('group', { name: 'Abrir booster' })
    fireEvent.change(within(form).getByRole('combobox', { name: 'Booster' }), {
      target: { value: booster },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'Acrescentar' }))
  }

  it('REQ-75: o formulário "Abrir booster" lista só boosters do cofre e acrescenta "Abrir {nome}"', async () => {
    vaultSession()
    const vault = await openVault()
    const form = within(vault).getByRole('group', { name: 'Abrir booster' })
    const select = within(form).getByRole('combobox', { name: 'Booster' })
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Escolha um booster', boosterName])
    expect(
      within(form).getByRole('button', { name: 'Acrescentar' }),
    ).toBeDisabled()
    addOpenBooster(vault)
    const items = within(
      within(vault).getByRole('list', { name: 'Operações' }),
    ).getAllByRole('listitem')
    expect(items[0]?.firstChild?.textContent).toBe(`1. Abrir ${boosterName}`)
  })

  it('REQ-75: lote do cofre com openBooster envia { openBooster, cardId } e, com 200, mostra as cartas com destino cofre', async () => {
    vaultSession()
    const sent = actionReturns(() =>
      HttpResponse.json(partyVaultBoosterOpenedFixture),
    )
    const vault = await openVault()
    addOpenBooster(vault)
    fireEvent.click(
      within(vault).getByRole('button', {
        name: 'Confirmar (1 ponto de ação)',
      }),
    )
    await waitFor(() =>
      expect(status()).toHaveTextContent('Cofre: 1 operação feita.'),
    )
    expect(sent.body()).toEqual({
      type: 'useVault',
      operations: [{ operation: 'openBooster', cardId: booster }],
    })
    const list = screen.getByRole('list', {
      name: `Cartas do booster ${boosterName}`,
    })
    expect(within(list).getAllByRole('listitem')).toHaveLength(8)
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent(
      'Força → cofre',
    )
  })

  it('REQ-75: 409 boosterEmpty no cofre mostra a mensagem e o texto na seção', async () => {
    vaultSession()
    actionReturns(() =>
      HttpResponse.json(
        marketRefusalFixture({
          reason: 'boosterEmpty',
          cardId: booster,
          operationIndex: 0,
        }),
        { status: 409 },
      ),
    )
    const vault = await openVault()
    addOpenBooster(vault)
    fireEvent.click(
      within(vault).getByRole('button', {
        name: 'Confirmar (1 ponto de ação)',
      }),
    )
    await waitFor(() =>
      expect(vault).toHaveTextContent(
        'Esta ação não é permitida agora. A coleção deste booster não tem cartas disponíveis.',
      ),
    )
  })

  it('REQ-75: 409 notBooster no cofre mostra o texto com o nome', async () => {
    vaultSession()
    actionReturns(() =>
      HttpResponse.json(
        marketRefusalFixture({
          reason: 'notBooster',
          cardId: booster,
          operationIndex: 0,
        }),
        { status: 409 },
      ),
    )
    const vault = await openVault()
    addOpenBooster(vault)
    fireEvent.click(
      within(vault).getByRole('button', {
        name: 'Confirmar (1 ponto de ação)',
      }),
    )
    await waitFor(() =>
      expect(vault).toHaveTextContent(`${boosterName} não é um booster.`),
    )
  })

  it('REQ-75: entrega pendente com source booster mostra a origem "Booster {nome}"', async () => {
    const pending: Party = {
      ...partyInSessionFixture,
      pendingRewards: [
        {
          id: 'reward-1',
          memberId: base.id,
          cardId: 'fixture.iron-ore',
          origin: { type: 'fixed' },
          source: { type: 'booster', boosterCardId: booster },
          destination: 'inventory',
          discardOptions: [],
          decisionDeadlineAt: null,
        },
      ],
    }
    sessionWith(pending)
    server.use(http.get('*/parties/:partyId', () => HttpResponse.json(pending)))
    renderParty()
    const section = await screen.findByRole('region', {
      name: 'Recompensa pendente',
    })
    expect(section).toHaveTextContent(`Origem: Booster ${boosterName}`)
  })
})

describe('REQ-79: estado do equipamento na tela do grupo', () => {
  it('REQ-264: só a Lâmina equipada foi realinhada para Precisão', async () => {
    renderParty('party-realinhar-falha')
    await openInventory()
    await waitFor(() => inUse(/^Arma: Lâmina do Crepúsculo/))
    fireEvent.focus(inUse(/^Arma: Lâmina do Crepúsculo/))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Lâmina do Crepúsculo +1, Principal: Precisão, Realinhado',
    )
    fireEvent.blur(inUse(/^Arma: Lâmina do Crepúsculo/))
    const inventory = screen.getByRole('list', { name: /^Inventário/ })
    expect(inventory).toHaveTextContent(
      '1× Lâmina do Crepúsculo, Principal: Ataque',
    )
    expect(inventory).not.toHaveTextContent('Realinhado')
  })

  it('REQ-264/REQ-79: Equipamentos, Inventário e Cofre acrescentam ao nome o estado recebido, só o que difere do padrão', async () => {
    const [smith] = partyBlacksmithBatchFixture.members
    const broken = smith.player.equipmentStates.weapon!
    const repaired = {
      ...broken,
      broken: false,
      primaryModifierIndex: 0,
      realigned: false,
      repairMarks: 1,
      enchantments: broken.enchantments.map((e) => ({ ...e, active: true })),
    }
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyBlacksmithBatchFixture,
          members: [
            {
              ...smith,
              player: {
                ...smith.player,
                availableActions: ['endTurn', 'useVault'],
                inventory: [
                  {
                    cardId: 'fixture.short-sword',
                    quantity: 1,
                    equipmentState: repaired,
                  },
                  {
                    cardId: 'fixture.short-sword',
                    quantity: 1,
                    equipmentState: {
                      refinement: 0,
                      enchantments: [],
                      primaryModifierIndex: 0,
                      realigned: false,
                      repairMarks: 0,
                      broken: false,
                    },
                  },
                ],
                vault: {
                  ...smith.player.vault,
                  slots: [
                    {
                      cardId: 'fixture.short-sword',
                      quantity: 1,
                      equipmentState: { ...repaired, refinement: 0 },
                    },
                  ],
                },
              },
            },
          ],
        } satisfies Party),
      ),
    )
    renderParty(partyBlacksmithBatchFixture.id)
    await openInventory()
    const texts = (list: HTMLElement) =>
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    await waitFor(() => inUse(/^Arma: Espada Curta/))
    fireEvent.focus(inUse(/^Arma: Espada Curta/))
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Espada Curta +3, quebrado, encantamentos: Fio de Brasa (desligado), Principal: Ataque',
    )
    fireEvent.blur(inUse(/^Arma: Espada Curta/))
    expect(texts(screen.getByRole('list', { name: /^Inventário/ }))).toEqual([
      '1× Espada Curta +3, Reparado ×1, encantamentos: Fio de Brasa, Principal: Ataque',
      '1× Espada Curta, Principal: Ataque',
    ])
    // O cofre fica no modal "Cofre" (REQ-149).
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Inventário' }), {
      key: 'Escape',
    })
    await openHere()
    fireEvent.click(screen.getByRole('button', { name: 'Usar cofre' }))
    expect(texts(await screen.findByRole('list', { name: /^Cofre/ }))).toEqual([
      '1× Espada Curta, Reparado ×1, encantamentos: Fio de Brasa, Principal: Ataque',
    ])
  })
})

describe('REQ-84 e REQ-85: Montaria na tela do grupo e Transferir', () => {
  const mountedId = 'party-montaria'
  const button = (name: string) => screen.getByRole('button', { name })
  const noButton = (name: string) =>
    expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
  /** Inventário e montaria no modal "Inventário"; pastas no "Pasta TCG" (REQ-146). */
  const panel = (name: 'Inventário' | 'Pasta TCG') => {
    if (!screen.queryByRole('dialog', { name }))
      fireEvent.click(screen.getByRole('button', { name }))
    return within(screen.getByRole('dialog', { name }))
  }
  /** Escolhe uma divisória da pasta (REQ-310). */
  const divider = (name: 'Build' | 'Pasta' | 'Pasta extra') => {
    const dialog = panel('Pasta TCG')
    fireEvent.click(
      dialog.getByRole('button', { name: new RegExp(`^${name} \\(`) }),
    )
    return dialog
  }
  /** Escolhe a carta na divisória; o controle aparece junto dela. */
  const choose = (section: 'Pasta' | 'Pasta extra', card: string) => {
    const dialog = divider(section)
    fireEvent.click(dialog.getAllByRole('button', { name: card })[0]!)
    return dialog
  }
  const extraInventory = () =>
    panel('Inventário').getByRole('list', {
      name: 'Inventário extra (1 de 4 slots)',
    })
  const refusal = (reason: string) =>
    HttpResponse.json(
      {
        error: {
          code: 'ACTION_NOT_ALLOWED',
          message: 'Ação não permitida.',
          details: { reason },
        },
      },
      { status: 409 },
    )

  async function mountedParty(): Promise<Party> {
    const { partyMountedFixture } = await import('../../mocks/mountFixtures')
    return structuredClone(partyMountedFixture)
  }

  async function openMounted(): Promise<void> {
    renderParty(mountedId)
    await openInventory()
    await screen.findByText('Montaria: Pônei de Guerra')
  }

  function capture(response: () => Response) {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        bodies.push(await request.json())
        return response()
      }),
    )
    return bodies
  }

  it('REQ-84: depois do "Inventário", mostra "Montaria: {nome}" com o inventário extra; a "Pasta extra" vem depois da "Pasta" (REQ-310)', async () => {
    await openMounted()
    const titles = (name: 'Inventário') =>
      panel(name)
        .getAllByRole('heading')
        .map((h) => h.textContent ?? '')
    const inventory = titles('Inventário')
    const at = (list: string[], start: string) =>
      list.findIndex((t) => t.startsWith(start))
    expect(at(inventory, 'Montaria: Pônei de Guerra')).toBeGreaterThan(
      at(inventory, 'Inventário ('),
    )
    expect(
      within(extraInventory())
        .getAllByRole('listitem')
        .map((li) => li.querySelector('.inventory-grid__name')?.textContent),
    ).toEqual(['2× Poção de Cura'])
    expect(
      within(extraInventory()).getByRole('listitem').querySelector('img'),
    ).not.toBeNull()
    expect(
      extraInventory().querySelectorAll('.inventory-grid__empty'),
    ).toHaveLength(3)
    noButton('Equipar Poção de Cura')
    noButton('Abrir Poção de Cura')
    const dividers = within(
      panel('Pasta TCG').getByRole('group', { name: 'Divisórias' }),
    )
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(dividers).toEqual([
      'Build (60 cartas)',
      'Pasta (3 de 30)',
      'Pasta extra (1 de 10)',
    ])
    expect(
      divider('Pasta extra').getAllByRole('button', { name: 'Força' }),
    ).toHaveLength(1)
  })

  it('REQ-84: com a montaria vazia, mostra "Inventário extra vazio." e a "Pasta extra" só com bolsos vazios', async () => {
    const party = await mountedParty()
    party.members[0]!.player.mount = {
      ...party.members[0]!.player.mount!,
      inventory: [],
      tcgFolder: [],
    }
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.json(party)),
      http.get('*/parties/:partyId', () => HttpResponse.json(party)),
    )
    await openMounted()
    expect(screen.getByText('Inventário extra vazio.')).toBeInTheDocument()
    // REQ-309: mesmo formato do inventário, com blocos vazios.
    expect(
      screen
        .getByRole('list', { name: 'Inventário extra (0 de 4 slots)' })
        .querySelectorAll('.inventory-grid__empty'),
    ).toHaveLength(4)
    const extra = divider('Pasta extra')
    expect(
      extra.getByRole('button', { name: 'Pasta extra (0 de 10)' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(extra.queryByRole('button', { name: 'Força' })).toBeNull()
  })

  it('REQ-84: sem montaria, mostra "Sem montaria." e nenhuma das listas', async () => {
    renderParty(partyInSessionFixture.id)
    await openInventory()
    expect(await screen.findByText('Sem montaria.')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /^Inventário extra/ }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/^Montaria:/)).not.toBeInTheDocument()
  })

  it('REQ-84: o "Ajustar deck" inclui as cartas da pasta extra e "Na pasta extra: {copies}" depois de "Na pasta"', async () => {
    await openMounted()
    await openHere()
    fireEvent.click(button('Ajustar deck'))
    const section = await screen.findByRole('region', { name: 'Ajustar deck' })
    const row = (name: string) =>
      within(section)
        .getAllByRole('listitem')
        .find((li) => li.firstChild?.textContent === name)!
    expect(
      Array.from(row('Força').querySelectorAll('p')).map((p) => p.textContent),
    ).toEqual(['Força', 'Na build: 30', 'Na pasta: 2', 'Na pasta extra: 1'])
    expect(row('Destreza')).toHaveTextContent('Na pasta extra: 0')
  })

  it('REQ-84: sem montaria, o "Ajustar deck" não ganha "Na pasta extra"', async () => {
    renderParty(partyInSessionFixture.id)
    await openHere()
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustar deck' }))
    const section = await screen.findByRole('region', { name: 'Ajustar deck' })
    expect(section).not.toHaveTextContent('Na pasta extra')
  })

  it('REQ-85: com prepare e montaria, o inventário e a pasta ganham "Levar … para a montaria" e a montaria ganha "Trazer … da montaria"', async () => {
    await openMounted()
    panel('Inventário').getByRole('button', {
      name: 'Levar Espada Curta para a montaria',
    })
    panel('Inventário').getByRole('button', {
      name: 'Trazer Poção de Cura da montaria',
    })
    for (const [section, card, name] of [
      ['Pasta', 'Força', 'Levar Força para a montaria'],
      ['Pasta', 'Destreza', 'Levar Destreza para a montaria'],
      ['Pasta extra', 'Força', 'Trazer Força da montaria'],
    ] as const)
      choose(section, card).getByRole('button', { name })
  })

  it('REQ-85: "Quantidade de {nome}" só aparece com quantidade ou cópias acima de 1 e começa no total', async () => {
    await openMounted()
    expect(
      choose('Pasta', 'Força').getByLabelText('Quantidade de Força'),
    ).toHaveValue(2)
    expect(
      choose('Pasta', 'Destreza').queryByLabelText('Quantidade de Destreza'),
    ).not.toBeInTheDocument()
    expect(
      within(extraInventory()).getByLabelText('Quantidade de Poção de Cura'),
    ).toHaveValue(2)
    expect(
      screen.queryByLabelText('Quantidade de Espada Curta'),
    ).not.toBeInTheDocument()
    expect(
      choose('Pasta extra', 'Força').queryByLabelText('Quantidade de Força'),
    ).not.toBeInTheDocument()
  })

  it('REQ-85: sem montaria, não há os controles', async () => {
    renderParty(partyInSessionFixture.id)
    await openInventory()
    await screen.findByText('Sem montaria.')
    expect(screen.queryByRole('button', { name: /montaria$/ })).toBeNull()
  })

  it('REQ-85: sem prepare em availableActions, não há os controles', async () => {
    const party = await mountedParty()
    const player = party.members[0]!.player
    player.availableActions = player.availableActions.filter(
      (action) => action !== 'prepare',
    )
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.json(party)),
      http.get('*/parties/:partyId', () => HttpResponse.json(party)),
    )
    await openMounted()
    expect(screen.queryByRole('button', { name: /montaria$/ })).toBeNull()
    expect(screen.queryByLabelText(/^Quantidade de/)).toBeNull()
  })

  it('REQ-85: "Levar" da pasta envia o pedido com a quantidade do campo e, com 200, mostra o Party e "Levou {quantity}× {nome} para a montaria."', async () => {
    const { partyMountTransferredFixture } =
      await import('../../mocks/mountFixtures')
    const bodies = capture(() =>
      HttpResponse.json(partyMountTransferredFixture),
    )
    await openMounted()
    fireEvent.change(
      choose('Pasta', 'Força').getByLabelText('Quantidade de Força'),
      { target: { value: '2' } },
    )
    fireEvent.click(button('Levar Força para a montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent('Levou 2× Força para a montaria.'),
    )
    expect(bodies).toEqual([
      {
        type: 'prepare',
        operation: 'transferMount',
        direction: 'toMount',
        space: 'tcgFolder',
        cardId: 'fixture.strength-basic',
        quantity: 2,
      },
    ])
    expect(
      divider('Pasta extra').getAllByRole('button', { name: 'Força' }),
    ).toHaveLength(2)
  })

  it('REQ-85: "Trazer" do inventário extra envia direction fromMount e space inventory', async () => {
    const { partyMountTransferredFixture } =
      await import('../../mocks/mountFixtures')
    const bodies = capture(() =>
      HttpResponse.json(partyMountTransferredFixture),
    )
    await openMounted()
    fireEvent.change(
      within(extraInventory()).getByLabelText('Quantidade de Poção de Cura'),
      { target: { value: '1' } },
    )
    fireEvent.click(button('Trazer Poção de Cura da montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Trouxe 1× Poção de Cura da montaria.',
      ),
    )
    expect(bodies).toEqual([
      {
        type: 'prepare',
        operation: 'transferMount',
        direction: 'fromMount',
        space: 'inventory',
        cardId: 'fixture.healing-potion',
        quantity: 1,
      },
    ])
  })

  it('REQ-85: um slot com equipmentState envia inventorySlotIndex e quantity 1, sem campo', async () => {
    const { partyMountTransferredFixture } =
      await import('../../mocks/mountFixtures')
    const bodies = capture(() =>
      HttpResponse.json(partyMountTransferredFixture),
    )
    await openMounted()
    fireEvent.click(button('Levar Espada Curta para a montaria'))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({
      type: 'prepare',
      operation: 'transferMount',
      direction: 'toMount',
      space: 'inventory',
      cardId: 'fixture.short-sword',
      quantity: 1,
      inventorySlotIndex: 0,
    })
  })

  it.each(['', '0', '1.5', '-1'])(
    'REQ-85: quantidade "%s" não envia nada e o campo mostra "Use um número inteiro a partir de 1."',
    async (value) => {
      const bodies = capture(() => HttpResponse.json({}))
      await openMounted()
      const field = choose('Pasta', 'Força').getByLabelText(
        'Quantidade de Força',
      )
      fireEvent.change(field, { target: { value } })
      fireEvent.click(button('Levar Força para a montaria'))
      expect(
        await screen.findByText('Use um número inteiro a partir de 1.'),
      ).toBeInTheDocument()
      expect(field).toHaveAttribute('aria-invalid', 'true')
      expect(bodies).toEqual([])
    },
  )

  it('REQ-85: durante o pedido os botões de transferir e de ação ficam desabilitados', async () => {
    const { partyMountTransferredFixture } =
      await import('../../mocks/mountFixtures')
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/actions', async () => {
        await gate
        return HttpResponse.json(partyMountTransferredFixture)
      }),
    )
    await openMounted()
    choose('Pasta', 'Força')
    fireEvent.click(button('Levar Força para a montaria'))
    await waitFor(() =>
      expect(button('Levar Força para a montaria')).toBeDisabled(),
    )
    choose('Pasta extra', 'Força')
    expect(button('Trazer Força da montaria')).toBeDisabled()
    panel('Inventário')
    expect(button('Levar Espada Curta para a montaria')).toBeDisabled()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Inventário' }), {
      key: 'Escape',
    })
    await openHere()
    expect(button('Recuperar')).toBeDisabled()
    release()
    await waitFor(() => expect(status()).toHaveTextContent('Levou'))
  })

  it.each([
    ['noMount', 'Você não tem montaria.'],
    ['notOwned', 'Não há essas cópias de Força ali.'],
    ['inventoryFull', 'Não há espaço no inventário extra.'],
    ['tcgFolderFull', 'Não há espaço na pasta extra.'],
  ])(
    'REQ-85: 409 %s em "Levar" mostra a message seguida do texto do motivo e nada muda',
    async (reason, text) => {
      server.use(http.post('*/parties/:partyId/actions', () => refusal(reason)))
      await openMounted()
      choose('Pasta', 'Força')
      fireEvent.click(button('Levar Força para a montaria'))
      await waitFor(() =>
        expect(status()).toHaveTextContent(`Ação não permitida. ${text}`),
      )
      expect(
        divider('Pasta extra').getAllByRole('button', { name: 'Força' }),
      ).toHaveLength(1)
    },
  )

  it('REQ-85: 409 em "Trazer" diz "Não há espaço no inventário." (inventoryFull) e "Não há espaço na pasta de TCG." (tcgFolderFull)', async () => {
    let reason = 'inventoryFull'
    server.use(http.post('*/parties/:partyId/actions', () => refusal(reason)))
    await openMounted()
    fireEvent.click(button('Trazer Poção de Cura da montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Ação não permitida. Não há espaço no inventário.',
      ),
    )
    reason = 'tcgFolderFull'
    choose('Pasta extra', 'Força')
    fireEvent.click(button('Trazer Força da montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Ação não permitida. Não há espaço na pasta de TCG.',
      ),
    )
  })

  it('REQ-85: outro motivo mostra só a message', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => refusal('noActionPoints')),
    )
    await openMounted()
    choose('Pasta', 'Força')
    fireEvent.click(button('Levar Força para a montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(/^Ação não permitida\.$/),
    )
  })

  it('REQ-85: falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await openMounted()
    choose('Pasta', 'Força')
    fireEvent.click(button('Levar Força para a montaria'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-86: Movimentar com montaria', () => {
  const mapRegion = () => screen.getByRole('region', { name: 'Mapa' })
  const zoneButton = (title: string) =>
    within(mapRegion()).getByRole('button', { name: new RegExp(`^${title}`) })
  const button = (name: string) => screen.getByRole('button', { name })
  const via = 'Movimentar para Porto Cinzento passando por Curva de Pedra'

  async function openMounted(): Promise<void> {
    renderParty('party-montaria')
    await openInventory()
    await screen.findByText('Montaria: Pônei de Guerra')
  }

  function capture(response: () => Response) {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        bodies.push(await request.json())
        return response()
      }),
    )
    return bodies
  }

  it('REQ-86: direct mostra o botão simples; cada zona de via ganha "passando por", sem o simples quando direct é false', async () => {
    await openMounted()
    fireEvent.click(zoneButton('Curva de Pedra'))
    expect(button('Movimentar para Curva de Pedra')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /passando por/ }),
    ).not.toBeInTheDocument()
    fireEvent.click(zoneButton('Porto Cinzento'))
    expect(button(via)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Movimentar para Porto Cinzento' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-86: "passando por" envia viaZoneId; o simples não envia', async () => {
    const { partyMountMovedFixture, partyMountMovedToBendFixture } =
      await import('../../mocks/mountFixtures')
    let next: Party = partyMountMovedFixture
    const bodies = capture(() => HttpResponse.json(next))
    await openMounted()
    fireEvent.click(zoneButton('Porto Cinzento'))
    fireEvent.click(button(via))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toEqual({
      type: 'move',
      zoneId: 'fixture.gray-harbor',
      viaZoneId: 'fixture.stone-bend',
    })
    await waitFor(() =>
      expect(
        within(mapRegion()).getByRole('button', {
          name: /^Porto Cinzento.*Lia está aqui/,
        }),
      ).toBeInTheDocument(),
    )
    next = partyMountMovedToBendFixture
    fireEvent.click(zoneButton('Curva de Pedra'))
    fireEvent.click(button('Movimentar para Curva de Pedra'))
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toEqual({ type: 'move', zoneId: 'fixture.stone-bend' })
  })

  it('REQ-86: sem entrada em moveRoutes, só o botão simples', async () => {
    const { partyMountedFixture } = await import('../../mocks/mountFixtures')
    const party = structuredClone(partyMountedFixture)
    const host = party.members.find((m) => m.isHost)
    if (host) host.player.moveRoutes = []
    server.use(
      http.post('*/parties/:partyId/session/start', () =>
        HttpResponse.json(party),
      ),
      http.get('*/parties/:partyId', () => HttpResponse.json(party)),
    )
    await openMounted()
    fireEvent.click(zoneButton('Porto Cinzento'))
    expect(button('Movimentar para Porto Cinzento')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /passando por/ }),
    ).not.toBeInTheDocument()
  })

  it('REQ-86: durante o pedido os botões de Movimentar ficam desabilitados', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties/:partyId/actions', async () => {
        await gate
        return HttpResponse.error()
      }),
    )
    await openMounted()
    fireEvent.click(zoneButton('Porto Cinzento'))
    fireEvent.click(button(via))
    await waitFor(() => expect(button(via)).toBeDisabled())
    release()
    await waitFor(() => expect(button(via)).toBeEnabled())
  })

  it.each([
    ['noMount', 'Ação não permitida. Você não tem montaria.'],
    ['notConnected', 'Ação não permitida.'],
    ['noActionPoints', 'Ação não permitida.'],
  ])('REQ-86: 409 %s mostra "%s"', async (reason, text) => {
    capture(() =>
      HttpResponse.json(
        {
          error: {
            code: 'ACTION_NOT_ALLOWED',
            message: 'Ação não permitida.',
            details: { reason },
          },
        },
        { status: 409 },
      ),
    )
    await openMounted()
    fireEvent.click(zoneButton('Porto Cinzento'))
    fireEvent.click(button(via))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        new RegExp(`^${text.replace(/\./g, '\\.')}$`),
      ),
    )
  })
})

describe('REQ-88: Destino pronto e descarte com montaria', () => {
  it('REQ-88: Manter com o descarte do inventário extra envia o espaço e mostra "{nome} foi para o inventário extra."', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        bodies.push(await request.json())
        const { partyMountRewardKeptFixture } =
          await import('../../mocks/mountFixtures')
        return HttpResponse.json(partyMountRewardKeptFixture)
      }),
    )
    renderParty('party-montaria')
    const reward = await screen.findByRole('region', {
      name: 'Recompensa pendente',
    })
    expect(reward).toHaveTextContent(
      '1× Minério de Ferro para o inventário extra.',
    )
    fireEvent.change(
      within(reward).getByLabelText(
        'Descartar Poção de Cura (Inventário extra)',
      ),
      { target: { value: '1' } },
    )
    expect(within(reward).getByRole('button', { name: 'Manter' })).toBeEnabled()
    fireEvent.click(within(reward).getByRole('button', { name: 'Manter' }))
    expect(
      await findToast('Minério de Ferro foi para o inventário extra.'),
    ).toBeInTheDocument()
    expect(bodies).toEqual([
      {
        type: 'resolveReward',
        rewardId: 'reward-montaria',
        choice: 'keep',
        discard: [
          {
            cardId: 'fixture.healing-potion',
            space: 'mountInventory',
            copies: 1,
          },
        ],
      },
    ])
  })
})

describe('REQ-89: Efeitos e habilidades da montaria', () => {
  const button = (name: string) => screen.getByRole('button', { name })

  async function openMounted(): Promise<void> {
    renderParty('party-montaria')
    await openHostSheet()
    await screen.findByText(/^Zona atual: /)
  }

  function capture(response: () => Response) {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        bodies.push(await request.json())
        return response()
      }),
    )
    return bodies
  }

  const noMount = () =>
    HttpResponse.json(
      {
        error: {
          code: 'ACTION_NOT_ALLOWED',
          message: 'Ação não permitida.',
          details: { reason: 'noMount' },
        },
      },
      { status: 409 },
    )

  it('REQ-89: o efeito da montaria mostra "Montaria · {nome}" e "Ativar" envia o cardId', async () => {
    const bodies = capture(noMount)
    await openMounted()
    const section = screen.getByRole('region', { name: 'Ativar efeitos' })
    expect(section).toHaveTextContent('Montaria · Pônei de Guerra')
    fireEvent.click(button('Ativar Pônei de Guerra — efeito 1'))
    fireEvent.click(screen.getByRole('button', { name: 'Sim' }))
    await waitFor(() =>
      expect(bodies).toEqual([
        {
          type: 'prepare',
          operation: 'activate',
          cardId: 'fixture.war-pony',
          effectIndex: 0,
        },
      ]),
    )
  })

  it('REQ-89: a habilidade da montaria leva o nome da carta e envia mountAbility; 409 noMount mostra a message e o motivo', async () => {
    const bodies = capture(noMount)
    await openMounted()
    expect(
      screen.getByRole('group', { name: /Preparar habilidade · Trote/ }),
    ).toBeInTheDocument()
    fireEvent.click(button('Usar habilidade'))
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        /^Ação não permitida\. Você não tem montaria\.$/,
      ),
    )
    expect(bodies).toEqual([
      {
        type: 'prepare',
        operation: 'useAbility',
        mountAbility: true,
        abilityId: 'pony-trot',
      },
    ])
  })
})

describe('T-110 — recrutamento em grupo', () => {
  beforeEach(resetGroupCombatScenarios)

  it('REQ-110: convida os elegíveis, apresenta aceite e recusa e confirma o desempate', async () => {
    renderParty('fixture.group-combat-roster')
    const candidate = await screen.findByRole('checkbox', {
      name: 'Ajudante 1',
    })
    expect(
      screen.queryByRole('checkbox', { name: 'Ajudante 3' }),
    ).not.toBeInTheDocument()
    fireEvent.click(candidate)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ajudante 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar elenco' }))
    expect(
      await screen.findByText(/Elenco confirmado.*Lia, Ajudante 1/),
    ).toHaveTextContent('Recusaram: Ajudante 2')
    expect(
      screen.queryByRole('list', { name: 'Inimigos' }),
    ).not.toBeInTheDocument()
    const alternative = await screen.findByRole('button', {
      name: 'Lia → Ajudante 1',
    })
    expect(
      screen.getByRole('button', { name: 'Ajudante 1 → Lia (padrão)' }),
    ).toBeEnabled()
    fireEvent.click(alternative)
    await skipCombat()
    expect(await openAttack()).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: 'Confirmar elenco' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-111 e REQ-114: aceita na vez da IA e recupera o turno humano ao recarregar', async () => {
    const id = 'fixture.group-combat-invite'
    const first = renderParty(id)
    const campaignOrder = await screen.findByRole('list', {
      name: 'Membros',
    })
    expect(
      within(campaignOrder).getByRole('listitem', { current: true }),
    ).toHaveTextContent('Ajudante 1')
    const accept = await screen.findByRole('button', {
      name: 'Aceitar convite',
    })
    expect(
      screen.queryByRole('button', { name: 'Retomar sessão' }),
    ).not.toBeInTheDocument()
    expect(endButton()).toBeDisabled()
    fireEvent.click(accept)
    await skipCombat()
    expect(await openAttack()).toBeEnabled()
    first.unmount()
    queryClient.clear()
    renderParty(id)
    // Em combate o tambor não aparece; o avatar diz de quem é a vez (T-393).
    expect(
      await screen.findByRole('button', { name: 'Ficha de Ajudante 1' }),
    ).toBeVisible()
    expect(screen.queryByRole('list', { name: 'Membros' })).toBeNull()
    expect(await openAttack()).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: 'Aceitar convite' }),
    ).not.toBeInTheDocument()
    fireEvent.click(await openAttack())
    await skipCombat()
    await screen.findByText(/Vitória · inimigos derrotados/)
    expect(screen.getByRole('button', { name: 'Deixar' })).toBeEnabled()
  })

  it('REQ-110: confirma elenco vazio e segue solo sem desempate', async () => {
    renderParty('fixture.group-combat-roster')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Confirmar elenco' }),
    )
    await skipCombat()
    expect(
      within(screen.getByRole('list', { name: 'Aliados' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(1)
    expect(await openAttack()).toBeEnabled()
    expect(
      screen.queryByRole('button', { name: /padrão/ }),
    ).not.toBeInTheDocument()
  })

  it('REQ-111 e REQ-114: recupera o convite ao recarregar e recusa', async () => {
    const id = 'fixture.group-combat-decline'
    const first = renderParty(id)
    expect(
      await screen.findByRole('button', { name: 'Recusar convite' }),
    ).toBeEnabled()
    first.unmount()
    queryClient.clear()
    renderParty(id)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Recusar convite' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Recusar convite' }),
      ).not.toBeInTheDocument(),
    )
    expect(await screen.findByRole('region', { name: 'Mapa' })).toBeVisible()
    expect(
      screen.queryByRole('button', { name: /Lobo Cinzento.*PV/ }),
    ).not.toBeInTheDocument()
  })
})

describe('T-336 — palco do combate e convite', () => {
  beforeEach(resetGroupCombatScenarios)

  const stage = () => screen.findByRole('region', { name: 'Palco' })
  const title = combatFixture.card.title
  const card = (region: HTMLElement) => region.querySelector('.detail-card')

  it.each([
    ['fixture.group-combat-roster', 'Confirmar elenco'],
    ['fixture.group-combat-invite', 'Recusar convite'],
  ])(
    'REQ-311: %s mostra a carta revelada e a decisão no palco, sem o mapa',
    async (id, name) => {
      renderParty(id)
      expect(await screen.findByRole('button', { name })).toBeEnabled()
      const region = within(await stage()).getByRole('region', { name: title })
      await waitFor(() => expect(card(region)).toHaveAccessibleName(title))
      expect(within(region).getByRole('button', { name })).toBeInTheDocument()
      expect(
        screen.queryByRole('region', { name: 'Mapa' }),
      ).not.toBeInTheDocument()
    },
  )

  it('REQ-311: o desempate mantém a carta ao lado da decisão', async () => {
    renderParty('fixture.group-combat-roster')
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Ajudante 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar elenco' }))
    await screen.findByRole('button', { name: /padrão/ })
    const region = within(await stage()).getByRole('region', { name: title })
    expect(within(region).getByRole('button', { name: /padrão/ })).toBeEnabled()
    expect(card(region)).toHaveAccessibleName(title)
  })

  it('REQ-311: aliados e inimigos separados, vida em número e barra, na ordem da coluna', async () => {
    renderParty('fixture.group-combat-invite')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Aceitar convite' }),
    )
    await skipCombat()
    const participants = await screen.findByRole('group', {
      name: 'Participantes',
    })
    const allies = within(participants).getByRole('list', { name: 'Aliados' })
    const enemies = within(participants).getByRole('list', { name: 'Inimigos' })
    for (const item of within(allies).getAllByRole('listitem'))
      expect(item.dataset.side).toBe('ally')
    for (const item of within(enemies).getAllByRole('listitem'))
      expect(item.dataset.side).toBe('enemy')
    const enemy = within(enemies).getAllByRole('listitem')[0]!
    expect(enemy).toHaveTextContent('PV 8/8')
    expect(
      enemy.querySelector<HTMLElement>('.combat-health > span')?.style
        .inlineSize,
    ).toBe('100%')

    const ally = within(allies).getAllByRole('listitem')[0]!
    expect(ally).toHaveTextContent(/PV \d+\/\d+/)
    expect(ally.querySelector('.combat-health > span')).toBeInTheDocument()

    const follows = (before: Element, after: Element) =>
      !!(
        before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING
      )
    const turn = await openAttack()
    const order = screen.getByRole('list', { name: 'Ordem de combate' })
    // REQ-339: a linha do tempo no alto; o turno e as ações embaixo.
    expect(follows(order, participants)).toBe(true)
    expect(follows(participants, turn)).toBe(true)
  })
})

describe('T-111 — combate e recompensas em grupo', () => {
  beforeEach(resetGroupCombatScenarios)

  it('REQ-113: apresenta a entrega automática antes da escolha humana na segunda posição', async () => {
    renderParty('fixture.group-combat-rotation')
    fireEvent.click(await openAttack())
    await skipCombat()
    expect(await screen.findByText('Lia · posição 2 no rodízio')).toBeVisible()
    expect(
      screen.getByText(/Ajudante 2 · De pé.*Cartas recebidas: 1/),
    ).toBeVisible()
    expect(screen.getByText(/Lia · De pé.*Cartas recebidas: 0/)).toBeVisible()
  })

  it('REQ-133: destaca inimigos e o combatente da vez entre os participantes', async () => {
    renderParty('fixture.group-combat-invite')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Aceitar convite' }),
    )
    await skipCombat()
    const participants = await screen.findByRole('group', {
      name: 'Participantes',
    })
    const items = within(participants).getAllByRole('listitem')
    expect(
      items.filter((item) => item.dataset.side === 'enemy').length,
    ).toBeGreaterThan(0)
    expect(
      items.filter((item) => item.dataset.side === 'ally').length,
    ).toBeGreaterThan(1)
    const current = items.filter((item) => item.hasAttribute('aria-current'))
    expect(current).toHaveLength(1)
    const actor = within(screen.getByRole('list', { name: 'Ordem de combate' }))
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step')
    expect(current[0].textContent).toContain(
      actor?.querySelector('.combat-order__name')?.textContent,
    )
  })

  it('REQ-112 e REQ-113: apresenta combatentes, missão do iniciador caído e recompensa pendente', async () => {
    renderParty('fixture.group-combat-invite')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Aceitar convite' }),
    )
    await skipCombat()
    const participants = await screen.findByRole('group', {
      name: 'Participantes',
    })
    const allies = within(participants).getByRole('list', { name: 'Aliados' })
    expect(allies).toHaveTextContent(/Lia PV \d/)
    expect(allies).toHaveTextContent(/Ajudante 1 PV \d/)
    expect(allies).not.toHaveTextContent('Caído')
    fireEvent.click(await openAttack())
    await skipCombat()
    const result = await screen.findByRole('list', {
      name: 'Desfecho por participante',
    })
    expect(within(result).getByText(/Ajudante 1 · Caído/)).toBeVisible()
    expect(within(result).getByText(/Lia · De pé.*Ouro 5/)).toBeVisible()
    expect(
      screen.getByText(/Ajudante 1 · Patrulha em grupo.*Concluída/),
    ).toBeVisible()
    expect(screen.getByText('Lia · posição 1 no rodízio')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Manter' }))
    expect(
      await screen.findByText(
        /Ajudante 1 · Caído.*Renasceu.*Perde a próxima vez/,
      ),
    ).toBeVisible()
    expect(screen.getByText(/Lia · De pé.*Cartas recebidas: 1/)).toBeVisible()
  })

  it('REQ-114: reenvia a chave persistida e preserva a recompensa após receber o recibo antigo', async () => {
    const id = 'fixture.group-combat-recovery'
    const requests: { key: string | null; body: string }[] = []
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/actions')) {
        requests.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().text(),
        })
      }
    })
    const first = renderParty(id)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Aceitar convite' }),
    )
    const resend = await screen.findByRole('button', { name: 'Reenviar ação' })
    await waitFor(() => expect(resend).toBeEnabled())
    const storageKey = 'party-action:http://localhost:3000:' + id
    const saved = sessionStorage.getItem(storageKey)!
    fireEvent.click(resend)
    await skipCombat()
    fireEvent.click(await openAttack())
    await skipCombat()
    await screen.findByRole('heading', { name: 'Recompensa pendente' })
    first.unmount()
    queryClient.clear()
    sessionStorage.setItem(storageKey, saved)
    renderParty(id)
    fireEvent.click(
      await screen.findByRole('button', { name: 'Reenviar ação' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Manter' })).toBeEnabled(),
    )
    expect(requests).toHaveLength(4)
    expect(requests[1]).toEqual(requests[0])
    expect(requests[3]).toEqual(requests[0])
    expect(
      screen.queryByRole('button', { name: /^Pular/ }),
    ).not.toBeInTheDocument()
    expect(sessionStorage.getItem(storageKey)).toBeNull()
  })
})

describe('T-124 — mesa, detalhe da carta e inventário', () => {
  beforeEach(() => localStorage.clear())

  it('REQ-128: a mão fica numa região própria e os contadores têm nome acessível', async () => {
    renderParty()
    const hand = await screen.findByRole('region', { name: 'Mão (7)' })
    expect(
      within(hand).getByRole('img', { name: 'Deck: 53 cartas' }),
    ).toBeVisible()
    expect(
      within(hand).getByRole('img', { name: 'Descarte: 0 cartas' }),
    ).toBeVisible()
  })

  it('REQ-129: clique direito numa carta da mão abre o detalhe e Esc devolve o foco', async () => {
    renderParty()
    const hand = await screen.findByRole('region', { name: 'Mão (7)' })
    const [card] = await within(hand).findAllByRole('group')
    expect(fireEvent.contextMenu(card)).toBe(false)
    const dialog = screen.getByRole('dialog', { name: /^Detalhe: / })
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card).toHaveFocus()
  })

  it('REQ-129: clique direito numa zona do mapa abre o detalhe da carta', async () => {
    renderParty()
    const map = await screen.findByRole('region', { name: 'Mapa' })
    const zone = within(map).getAllByRole('button')[0]
    await waitFor(() => {
      fireEvent.contextMenu(zone)
      expect(screen.getByRole('dialog', { name: /^Detalhe: / })).toBeVisible()
    })
  })
})

describe('T-137 — botões de painel', () => {
  const [lia] = partyGearInSessionFixture.members
  const bo = {
    ...lia,
    id: 'member-bo',
    characterName: 'Bo',
    isHost: false,
    kind: 'aiHelper' as const,
  }

  function sessionWithHelper(): void {
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyGearInSessionFixture,
          members: [lia, bo],
          turnOrder: ['member-lia', 'member-bo'],
        } satisfies Party),
      ),
    )
  }

  it('REQ-146: abaixo do cabeçalho, a Pasta TCG vem antes dos equipamentos e o inventário fica à vista', async () => {
    renderParty()
    const header = await screen.findByRole('banner')
    const inventory = await screen.findByRole('button', { name: 'Inventário' })
    const folder = screen.getByRole('button', { name: 'Pasta TCG' })
    expect(header).not.toContainElement(inventory)
    expect(
      header.compareDocumentPosition(inventory) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    const equipment = screen.getByRole('complementary', {
      name: 'Equipamentos em uso',
    })
    for (const later of [equipment, inventory])
      expect(
        folder.compareDocumentPosition(later) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    const side = screen.getByRole('region', { name: 'Inventário do jogador' })
    expect(side).toContainElement(inventory)
    expect(side.querySelectorAll('.inventory-grid__empty')).toHaveLength(10)
  })

  it('REQ-146: "Inventário" abre o modal com inventário (com Preparar) e montaria; Esc fecha e devolve o foco', async () => {
    renderParty(partyGearInSessionFixture.id)
    const opener = await screen.findByRole('button', { name: 'Inventário' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'Inventário' })
    expect(
      within(dialog).getByRole('heading', { name: /^Inventário \(/ }),
    ).toBeVisible()
    expect(
      await within(dialog).findByRole('button', {
        name: 'Equipar Lâmina do Crepúsculo',
      }),
    ).toBeVisible()
    expect(within(dialog).getByText('Sem montaria.')).toBeVisible()
    expect(within(dialog).queryByRole('heading', { name: /^Build/ })).toBeNull()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('REQ-146: "Pasta TCG" abre o modal com a build e a pasta de TCG; "Fechar" fecha', async () => {
    renderParty()
    fireEvent.click(await screen.findByRole('button', { name: 'Pasta TCG' }))
    const dialog = screen.getByRole('dialog', { name: 'Pasta TCG' })
    expect(
      await within(dialog).findByRole('button', { name: 'Build (60 cartas)' }),
    ).toBeVisible()
    expect(
      within(dialog).getByRole('button', { name: 'Pasta (0 de 30)' }),
    ).toBeVisible()
    expect(
      within(dialog).queryByRole('list', { name: 'Equipamentos' }),
    ).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('REQ-146: a ficha do host não repete equipamentos, inventário, montaria, build nem pasta; a de um ajudante mostra', async () => {
    sessionWithHelper()
    renderParty(partyGearInSessionFixture.id)
    const host = await openSheet('Lia')
    await within(host).findByText(/^Zona atual: /)
    for (const name of [
      'Equipamentos',
      /^Inventário \(/,
      /^Build \(/,
      /^Pasta de TCG/,
    ]) {
      expect(within(host).queryByRole('heading', { name })).toBeNull()
    }
    expect(within(host).queryByText('Sem montaria.')).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Lia' }), {
      key: 'Escape',
    })
    const helper = await openSheet('Bo')
    for (const name of [
      'Equipamentos',
      /^Inventário \(/,
      /^Build \(/,
      /^Pasta de TCG/,
    ]) {
      expect(within(helper).getByRole('heading', { name })).toBeVisible()
    }
    expect(within(helper).getByText('Sem montaria.')).toBeVisible()
  })

  it('REQ-44/REQ-79: a ficha de um ajudante lista as 8 categorias em ordem, "vazio" e o estado recebido', async () => {
    const [armed] = partyBladeEquippedFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyGearInSessionFixture,
          members: [
            lia,
            {
              ...bo,
              player: {
                ...bo.player,
                equipment: armed.player.equipment,
                equipmentStates: armed.player.equipmentStates,
              },
            },
          ],
          turnOrder: ['member-lia', 'member-bo'],
        } satisfies Party),
      ),
    )
    renderParty(partyGearInSessionFixture.id)
    const helper = await openSheet('Bo')
    const viewer = within(helper).getByRole('complementary', {
      name: 'Equipamentos de Bo',
    })
    await waitFor(() =>
      expect(
        within(viewer)
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label')),
      ).toEqual([
        'Cabeça: vazio',
        'Tronco: vazio',
        'Inferior: vazio',
        'Calçado: vazio',
        'Capa: vazio',
        'Arma: Lâmina do Crepúsculo',
        'Escudo: vazio',
        'Acessório: vazio',
      ]),
    )
    // Só consulta: a carta em uso não oferece ação (T-399).
    fireEvent.click(
      within(viewer).getByRole('button', {
        name: 'Arma: Lâmina do Crepúsculo',
      }),
    )
    expect(screen.queryByRole('button', { name: /^Guardar/ })).toBeNull()
  })

  it('REQ-336: em combate o inventário fica à vista, sem os botões de painel nem os controles do Preparar', async () => {
    renderParty('fixture.group-combat-rotation')
    await openAttack()
    const inventory = screen.getByRole('region', {
      name: 'Inventário do encontro',
    })
    expect(
      within(inventory).queryByRole('button', { name: /^(Equipar|Guardar) / }),
    ).toBeNull()
    for (const name of ['Inventário', 'Pasta TCG'])
      expect(screen.queryByRole('button', { name })).toBeNull()
  })
})

describe('REQ-309: largura dos modais', () => {
  it('REQ-309: "Inventário", "Pasta TCG" e a ficha são largos; "Menu" é estreito', async () => {
    renderParty()
    for (const name of ['Inventário', 'Pasta TCG']) {
      fireEvent.click(await screen.findByRole('button', { name }))
      const dialog = screen.getByRole('dialog', { name })
      expect(dialog).toHaveClass('overlay-modal--wide')
      fireEvent.keyDown(dialog, { key: 'Escape' })
    }
    await openHostSheet()
    const sheet = screen.getByRole('dialog')
    expect(sheet).toHaveClass('overlay-modal--wide')
    fireEvent.keyDown(sheet, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.getByRole('dialog', { name: 'Menu' })).toHaveClass(
      'overlay-modal--narrow',
    )
  })

  it('REQ-359: o "Cofre" ocupa a tela inteira', async () => {
    renderParty(partyBlacksmithBatchFixture.id)
    await openHere()
    fireEvent.click(await screen.findByRole('button', { name: 'Usar cofre' }))
    expect(screen.getByRole('dialog', { name: 'Cofre' })).toHaveClass(
      'overlay-modal--bare',
    )
  })
})

describe('T-136 — ficha do jogador', () => {
  it('REQ-145 e REQ-362: o avatar mostra o glifo da classe; o nome do host na lista do grupo abre a ficha "{nome}"', async () => {
    renderParty()
    const avatar = await screen.findByRole('button', { name: 'Resumo de Lia' })
    await waitFor(() => expect(avatar).toHaveTextContent('G'))
    expect(screen.queryByRole('region', { name: 'Lia' })).toBeNull()
    const opener = within(
      screen.getByRole('list', { name: 'Membros' }),
    ).getByRole('button', { name: 'Lia' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'Lia' })
    const section = within(dialog).getByRole('region', { name: 'Lia' })
    await within(section).findByText('Zona atual: Porto Cinzento')
    expect(
      within(section).getByText('Classe: Guerreiro (trava cumprida)'),
    ).toBeInTheDocument()
    expect(
      within(section).getByText('Ponto de respawn: Porto Cinzento'),
    ).toBeVisible()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('REQ-144 e REQ-145: o nome de um membro na lista do grupo abre a ficha desse membro', async () => {
    renderParty()
    const belt = await screen.findByRole('list', {
      name: 'Membros',
    })
    const [other] = within(belt).getAllByRole('listitem')
    const button = within(other).getByRole('button')
    const name = button.textContent ?? ''
    fireEvent.click(button)
    expect(
      within(screen.getByRole('dialog', { name })).getByRole('region', {
        name,
      }),
    ).toBeVisible()
  })

  it('REQ-145: as seções dos membros saem da gaveta provisória', async () => {
    renderParty()
    const drawer = await screen.findByRole('region', {
      name: 'Painéis provisórios',
    })
    await screen.findByRole('button', { name: 'Resumo de Lia' })
    expect(
      within(drawer).queryByRole('heading', { name: 'Lia', level: 2 }),
    ).toBeNull()
  })
})

describe('T-125 — criação e vezes dos ajudantes', () => {
  it('REQ-131: o membro da vez fica marcado em "Membros", além da lista de ordem', async () => {
    renderParty('fixture.party-helper-presentation')
    fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    const members = await screen.findByRole('list', { name: 'Membros' })
    const current = within(members)
      .getAllByRole('listitem')
      .filter((item) => item.getAttribute('aria-current') === 'true')
    expect(current).toHaveLength(1)
    expect(current[0]).toHaveTextContent('Lia (host)')
  })

  it('REQ-348: ao pular, um aviso resume o que faltava de cada ajudante', async () => {
    renderParty('fixture.party-helper-presentation')
    fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    expect(
      await screen.findByText('Enquanto isso, na vez dos outros:'),
    ).toBeVisible()
    expect(
      screen
        .getAllByRole('listitem')
        .some(
          ({ textContent }) =>
            textContent ===
            'Ajudante 1 iniciou um evento aleatório, não conseguiu resolver o evento aleatório, iniciou um combate, venceu o combate.',
        ),
    ).toBe(true)
  })

  it('REQ-132: a vez do ajudante passa no mapa, sem ações e com a câmera presa nele', async () => {
    renderParty('fixture.party-helper-presentation')
    const controls = await screen.findByRole('group', {
      name: 'Vez dos ajudantes',
    })
    expect(screen.queryByText(/Passo \d/)).toBeNull()
    expect(
      within(screen.getByRole('list', { name: 'Membros' })).getByRole(
        'listitem',
        { current: true },
      ),
    ).toHaveTextContent('Ajudante 1')
    const map = screen.getByRole('region', { name: 'Mapa' })
    expect(map.querySelectorAll('[data-watched-token]')).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: 'Centralizar em mim' }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'Encerrar a vez' })).toBeNull()
    // Consultar continua valendo.
    fireEvent.click(screen.getByRole('button', { name: 'Objetivos' }))
    expect(screen.getByRole('dialog', { name: 'Objetivos' })).toBeVisible()
    const speed = within(controls).getByRole('button', { name: /Velocidade/ })
    expect(speed).toHaveTextContent('Velocidade: normal')
    fireEvent.click(speed)
    expect(speed).toHaveTextContent('Velocidade: dobro')
    fireEvent.click(within(controls).getByRole('button', { name: 'Pular' }))
    expect(
      await screen.findByRole('button', { name: 'Encerrar a vez' }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Centralizar em mim' }),
    ).toBeVisible()
  })
})

describe('T-133 — estrutura do HUD e faixa de status', () => {
  const hostPlayer = partyCreatedFixture.members.find((m) => m.isHost)!.player

  it('REQ-141: cabeçalho com quem joga e o nome do grupo; palco, mão e deck à parte', async () => {
    renderParty()
    const header = await screen.findByRole('banner')
    expect(
      within(header).getByRole('heading', {
        level: 1,
        name: partyCreatedFixture.name,
      }),
    ).toBeVisible()
    expect(within(header).getByText('Seus recursos')).toBeVisible()
    expect(within(header).getByText('Seus modificadores')).toBeVisible()
    expect(within(header).queryByText(/^Dimensão: /)).toBeNull()
    // REQ-333: recursos e modificadores do host também ficam no cabeçalho.
    expect(within(header).getByRole('list', { name: 'Status' })).toBeVisible()
    expect(
      within(header).getByRole('complementary', {
        name: 'Modificadores do host',
      }),
    ).toBeVisible()
    const stage = screen.getByRole('region', { name: 'Palco' })
    expect(within(stage).getByRole('region', { name: 'Mapa' })).toBeVisible()
    const hand = screen.getByRole('region', { name: /^Mão \(/ })
    expect(stage).not.toContainElement(hand)
    expect(within(hand).getByRole('img', { name: /^Deck: / })).toBeVisible()
  })

  it('REQ-143: "Menu" abre o modal com dimensão, cidade inicial, situação, "Salvo em" e "Encerrar sessão"; sem "Configurações" (REQ-146)', async () => {
    renderParty()
    await screen.findByRole('heading', { level: 1, name: 'Os Teimosos' })
    expect(screen.queryByText(/^Cidade inicial: /)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Encerrar sessão' })).toBeNull()
    const menu = openMenu()
    expect(
      await within(menu).findByText('Dimensão: Dimensão de Teste'),
    ).toBeVisible()
    expect(within(menu).getByText(/^Cidade inicial: /)).toBeVisible()
    expect(within(menu).getByText('Em sessão')).toBeVisible()
    expect(within(menu).getByText(/^Salvo em /)).toBeVisible()
    expect(
      within(menu).getByRole('link', { name: 'Configurações' }),
    ).toHaveAttribute('href', '/configuracoes')
    expect(
      within(menu).getByRole('button', { name: 'Encerrar sessão' }),
    ).toBeVisible()
  })

  it('REQ-143: "Fechar" fecha o "Menu" e devolve o foco', async () => {
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    const opener = screen.getByRole('button', { name: 'Menu' })
    opener.focus()
    const menu = openMenu()
    fireEvent.click(within(menu).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('REQ-142: ouro, vida, pico e vigor do host, nesta ordem, com nome acessível "{nome}: {valor}"', async () => {
    renderParty()
    const strip = await screen.findByRole('list', { name: 'Status' })
    const items = within(strip).getAllByRole('listitem')
    expect(
      items.map((item) =>
        within(item).getByRole('img').getAttribute('aria-label'),
      ),
    ).toEqual([
      `Ouro: ${hostPlayer.gold}`,
      `Vida: ${hostPlayer.health}/${hostPlayer.maxHealth}`,
      `Pico: ${hostPlayer.peak}`,
      `Vigor: ${hostPlayer.vigor}`,
    ])
  })

  it('REQ-142: o foco num item mostra o tooltip com o nome; Esc fecha', async () => {
    renderParty()
    const strip = await screen.findByRole('list', { name: 'Status' })
    const health = within(strip).getByRole('img', { name: /^Vida: / })
    fireEvent.focus(health)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Vida')
    // REQ-249: a descrição acessível é o tooltip, com as quatro partes.
    expect(health).toHaveAccessibleDescription(/^Vida O que é /)
    fireEvent.keyDown(health, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-147: à esquerda, os 7 modificadores efetivos do host, na ordem do glossário, com nome acessível "{nome}: {valor}"', async () => {
    renderParty()
    const rail = await screen.findByRole('complementary', {
      name: 'Modificadores do host',
    })
    expect(
      within(rail)
        .getAllByRole('img')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual([
      'Ataque: 6',
      'Defesa: 5',
      'Precisão: 49',
      'Esquiva: 16',
      'Celeridade: 8',
      'Perfuração: 0',
      'Reflexão: 0',
    ])
  })

  it('REQ-147: o foco num modificador mostra o nome, a descrição do catálogo e "Valor final: {n}"; Esc fecha', async () => {
    renderParty()
    const rail = await screen.findByRole('complementary', {
      name: 'Modificadores do host',
    })
    const attack = within(rail).getByRole('img', { name: 'Ataque: 6' })
    fireEvent.focus(attack)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('Ataque')
    expect(tip).toHaveTextContent(termCatalog.attack.description)
    expect(tip).toHaveTextContent('Valor final: 6')
    fireEvent.keyDown(attack, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('REQ-207: os equipamentos em uso ficam na gaveta, no lugar do antigo card de membros, com os 8 espaços', async () => {
    const [gear] = partyGearInSessionFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyGearInSessionFixture,
          members: [
            {
              ...gear,
              player: {
                ...gear.player,
                equipment: {
                  ...gear.player.equipment,
                  weapon: 'fixture.short-sword',
                },
              },
            },
          ],
        } satisfies Party),
      ),
    )
    renderParty(partyGearInSessionFixture.id)
    const drawer = await screen.findByRole('region', {
      name: 'Painéis provisórios',
    })
    const viewer = await within(drawer).findByRole('complementary', {
      name: 'Equipamentos em uso',
    })
    expect(within(viewer).getAllByRole('button')).toHaveLength(8)
    expect(
      await within(viewer).findByRole('button', { name: 'Arma: Espada Curta' }),
    ).toBeInTheDocument()
  })
})

describe('T-142 — composição e avatar', () => {
  it('REQ-151: o popover do modificador mostra cada parcela recebida, na ordem, e "Valor final: {n}"', async () => {
    const [lia] = partyCreatedFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyCreatedFixture,
          status: 'inSession',
          members: [
            {
              ...lia,
              player: {
                ...lia!.player,
                effectiveModifiers: {
                  ...lia!.player.effectiveModifiers,
                  attack: 9,
                },
                modifierBreakdown: {
                  ...lia!.player.modifierBreakdown,
                  attack: [
                    { label: 'Base da classe', operation: 'add', amount: 6 },
                    {
                      label: 'Lâmina do Crepúsculo',
                      operation: 'add',
                      amount: 3.15,
                    },
                    { label: 'Maldição', operation: 'add', amount: -2 },
                    { label: 'Pico', operation: 'multiply', amount: 1.1 },
                  ],
                },
              },
            },
          ],
        }),
      ),
    )
    renderParty()
    const rail = await screen.findByRole('complementary', {
      name: 'Modificadores do host',
    })
    fireEvent.focus(within(rail).getByRole('img', { name: 'Ataque: 9' }))
    const tip = screen.getByRole('tooltip')
    expect(
      within(tip)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'Base da classe +6',
      'Lâmina do Crepúsculo +3,15',
      'Maldição −2',
      'Pico ×1,10',
    ])
    expect(tip).toHaveTextContent('Valor final: 9')
  })

  function sessionWithAvatar(avatarId: string | null) {
    const [lia] = partyCreatedFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyCreatedFixture,
          status: 'inSession',
          members: [{ ...lia, avatarId }],
        }),
      ),
      // Só o avatar A chega com imagem (REQ-155).
      http.get('*/catalog/avatars', () =>
        HttpResponse.json([
          {
            id: 'test-avatar-a',
            name: 'Avatar A',
            assetId: 'a.webp',
            imageUrl: '/avatar-a.webp',
          },
          {
            id: 'test-avatar-b',
            name: 'Avatar B',
            assetId: null,
            imageUrl: null,
          },
        ]),
      ),
    )
  }

  it('REQ-155: membro com avatar → o cabeçalho e a ficha mostram a imageUrl', async () => {
    sessionWithAvatar('test-avatar-a')
    renderParty()
    const avatar = await screen.findByRole('button', { name: 'Resumo de Lia' })
    await waitFor(() =>
      expect(avatar.querySelector('img')).toHaveAttribute(
        'src',
        '/avatar-a.webp',
      ),
    )
    expect(avatar).not.toHaveTextContent('G')
    await openHostSheet()
    const dialog = screen.getByRole('dialog', { name: 'Lia' })
    expect(dialog.querySelector('img[src="/avatar-a.webp"]')).not.toBeNull()
  })

  it('REQ-155: avatar com imageUrl null → o glifo da classe (REQ-145)', async () => {
    sessionWithAvatar('test-avatar-b')
    renderParty()
    const avatar = await screen.findByRole('button', { name: 'Resumo de Lia' })
    await waitFor(() => expect(avatar).toHaveTextContent('G'))
    expect(avatar.querySelector('img')).toBeNull()
  })

  it('REQ-155: imagem do avatar que não carrega → o glifo da classe', async () => {
    sessionWithAvatar('test-avatar-a')
    renderParty()
    const avatar = await screen.findByRole('button', { name: 'Resumo de Lia' })
    await waitFor(() => expect(avatar.querySelector('img')).not.toBeNull())
    fireEvent.error(avatar.querySelector('img')!)
    expect(avatar).toHaveTextContent('G')
    expect(avatar.querySelector('img')).toBeNull()
  })
})

describe('REQ-184: oferta de atributos nos formulários', () => {
  it.each([
    ['adjustDeck', 'Ajustar deck', 'Ajustar deck'],
    ['editBuild', 'Usar cofre', 'Editar build'],
  ] as const)(
    'mostra a oferta da API em %s',
    async (mode, action, formName) => {
      renderParty(`party-feat38-${mode}`)
      await screen.findByRole('region', { name: 'A vez' })
      await openHere()
      fireEvent.click(screen.getByRole('button', { name: action }))
      const form = within(
        await screen.findByRole(mode === 'adjustDeck' ? 'region' : 'group', {
          name: formName,
        }),
      )
      expect(
        await form.findByRole('spinbutton', {
          name: 'Cópias na build de Destreza',
        }),
      ).toHaveValue(0)
      expect(form.getAllByText('Oferta ilimitada')).toHaveLength(3)
      expect(
        await form.findByRole('spinbutton', {
          name: 'Cópias na build de Força Exclusiva',
        }),
      ).toHaveValue(0)
      expect(form.getByText('Disponíveis para a build: 7')).toBeVisible()
    },
  )
})

describe('T-204 — cabeçalho e controles da partida', () => {
  it('REQ-206: o centro do cabeçalho mostra a rodada e, depois, os pontos de ação; sem "Vez de"', async () => {
    renderParty()
    const clock = await screen.findByRole('region', { name: 'A vez' })
    const points = within(clock).getByText('3', {
      selector: '.hud-clock__digits',
    })
    const round = within(clock).getByText('Rodada 1', { exact: true })
    expect(points.closest('p')).toHaveTextContent('3 pontos de ação')
    expect(
      points.compareDocumentPosition(round) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy()
    expect(round).toHaveClass('hud-clock__round')
    expect(clock).not.toHaveTextContent('Vez de')
  })

  it('REQ-206: os membros ficam no tambor, com quem joga marcado', async () => {
    renderParty('fixture.party-helper-presentation')
    fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    const header = await screen.findByRole('banner')
    expect(screen.queryByRole('heading', { name: 'Membros' })).toBeNull()
    const list = within(header).getByRole('list', { name: 'Membros' })
    expect(list).toBeVisible()
    expect(list).toHaveTextContent('Lia (host)')
    expect(list).toHaveTextContent('(IA)')
    const current = within(list)
      .getAllByRole('listitem')
      .filter((item) => item.getAttribute('aria-current') === 'true')
    expect(current).toHaveLength(1)
    expect(current[0]).toHaveTextContent('Lia')
  })

  it('REQ-206 e REQ-215: os modificadores usam o ícone próprio, com o valor, em linha no cabeçalho', async () => {
    renderParty()
    const rail = await screen.findByRole('complementary', {
      name: 'Modificadores do host',
    })
    expect(rail.querySelectorAll('.modifier-icon')).toHaveLength(7)
    const attack = within(rail).getByRole('img', { name: 'Ataque: 6' })
    expect(attack).toHaveTextContent('6')
    expect(attack.querySelector('img.modifier-icon__glyph')).not.toBeNull()
  })

  it('REQ-206 e REQ-304: a Pasta TCG fica na lateral dos equipamentos e o inventário, na outra', async () => {
    renderParty()
    const strip = await screen.findByRole('list', { name: 'Status' })
    const inventory = screen.getByRole('button', { name: 'Inventário' })
    const folder = screen.getByRole('button', { name: 'Pasta TCG' })
    expect(strip.parentElement).not.toContainElement(inventory)
    const drawer = screen.getByRole('region', { name: 'Painéis provisórios' })
    expect(drawer).toContainElement(folder)
    expect(drawer).not.toContainElement(inventory)
  })
})

it('REQ-299: a fuga do evento mostra "Fuga!" uma vez, que some com uma tecla; a faixa diz "Fuga"', async () => {
  renderParty('party-evento-fuga-ok')
  fireEvent.click(await screen.findByRole('button', { name: 'Fugir' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
  const banner = await screen.findByText('Fuga!')
  expect(banner.closest('[role="status"]')).not.toBeNull()
  fireEvent.keyDown(document.body, { key: 'a' })
  expect(screen.queryByText('Fuga!')).toBeNull()
  const phases = screen.getByRole('list', { name: 'Fases do evento' })
  expect(phases.querySelector('[aria-current="step"]')).toHaveTextContent(
    'Fuga',
  )
  expect(screen.queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
})

it('REQ-210: o evento abre em sobreposição no lugar do mapa, com a fase acesa vinda do backend', async () => {
  renderParty('party-evento-aleatorio')
  await openHere()
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar evento' }))
  const overlay = await screen.findByRole('region', {
    name: 'Evento em andamento',
  })
  expect(screen.queryByRole('region', { name: 'Mapa' })).toBeNull()
  const timeline = within(overlay).getByRole('list', {
    name: 'Fases do evento',
  })
  expect(
    within(timeline)
      .getAllByRole('listitem')
      .map((li) => li.textContent),
  ).toEqual(['Antecipação', 'Encontro', 'Desfecho'])
  expect(timeline.querySelector('[aria-current="step"]')).toHaveTextContent(
    'Antecipação',
  )
  // REQ-304: equipamentos só na lateral, sem segunda cópia; REQ-336: inventário à vista, sem botão.
  const viewers = screen.getAllByRole('complementary', {
    name: 'Equipamentos em uso',
  })
  expect(viewers).toHaveLength(1)
  expect(
    screen.getByRole('region', { name: 'Painéis provisórios' }),
  ).toContainElement(viewers[0]!)
  expect(
    screen.getByRole('region', { name: 'Inventário do encontro' }),
  ).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Inventário' })).toBeNull()
  const reveal = within(overlay).getByRole('button', { name: 'Revelar carta' })
  expect(reveal).toHaveClass('event-card-back')
  fireEvent.click(reveal)
  expect(
    await within(overlay).findByRole('heading', { name: 'Carroça na estrada' }),
  ).toBeInTheDocument()
  expect(timeline.querySelector('[aria-current="step"]')).toHaveTextContent(
    'Encontro',
  )
})

describe('REQ-299: desfecho no encontro', () => {
  const outcome = () =>
    screen.queryByRole('region', { name: 'Resultado do último evento' })
  const backToMap = () =>
    screen.queryByRole('button', { name: 'Voltar ao mapa' })

  it('REQ-299: o desfecho fica no palco, volta ao mapa sem pedir nada e a atualização não o reabre', async () => {
    renderParty('party-evento-minimo-ok')
    const resolve = await screen.findByRole('button', {
      name: 'Resolver evento',
    })
    let posts = 0
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') posts += 1
    })
    fireEvent.click(resolve)

    const result = await screen.findByRole('region', {
      name: 'Resultado do último evento',
    })
    expect(
      screen.getByRole('region', { name: 'Evento em andamento' }),
    ).toContainElement(result)
    expect(screen.queryByRole('region', { name: 'Mapa' })).toBeNull()

    const sent = posts
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))

    expect(
      await screen.findByRole('region', { name: 'Mapa' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Evento em andamento' }),
    ).toBeNull()
    expect(outcome()).toBeNull()
    expect(posts).toBe(sent)
    await queryClient.refetchQueries()
    expect(outcome()).toBeNull()
  })

  it('REQ-299: o registro antigo de um evento não aparece ao abrir a partida', async () => {
    const party = { ...partyEventSuccessFixture, id: 'party-registro-antigo' }
    server.use(
      http.get('*/parties/party-registro-antigo', () =>
        HttpResponse.json(party),
      ),
      http.post('*/parties/party-registro-antigo/session', () =>
        HttpResponse.json(party),
      ),
    )
    renderParty(party.id)
    expect(
      await screen.findByRole('region', { name: 'Mapa' }),
    ).toBeInTheDocument()
    expect(outcome()).toBeNull()
    expect(backToMap()).toBeNull()
  })

  it('REQ-299: eventos seguidos da mesma carta mostram só o desfecho do encontro atual', async () => {
    const member = partyRandomEventReadyFixture.members[0]!
    /** Estado do backend após o desfecho, ainda podendo iniciar outro evento. */
    const concluded = (base: Party, encounterId: string): Party => {
      const player = base.members[0]!.player
      return {
        ...base,
        members: [
          {
            ...member,
            player: {
              ...player,
              availableActions: member.player.availableActions,
              lastRandomEvent: { ...player.lastRandomEvent!, encounterId },
            },
          },
        ],
      }
    }
    const first = concluded(partyEventSuccessFixture, 'e1')
    const responses: Party[] = [
      partyAnticipationFixture,
      first,
      {
        ...partyAnticipationFixture,
        members: [
          {
            ...member,
            player: {
              ...partyAnticipationFixture.members[0]!.player,
              lastRandomEvent: first.members[0]!.player.lastRandomEvent,
            },
          },
        ],
        randomEventEncounter: {
          ...partyAnticipationFixture.randomEventEncounter!,
          id: 'e2',
        },
      },
      concluded(partyEventSetbackFixture, 'e2'),
    ]
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(responses.shift()),
      ),
    )
    renderParty(partyRandomEventReadyFixture.id)
    async function startAndReveal(): Promise<void> {
      await openHere()
      fireEvent.click(
        await screen.findByRole('button', { name: 'Iniciar evento' }),
      )
      const reveal = await screen.findByRole('button', {
        name: 'Revelar carta',
      })
      expect(outcome()).toBeNull()
      fireEvent.click(reveal)
    }

    await startAndReveal()
    expect(
      await screen.findByRole('heading', { name: 'Êxito' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))

    await startAndReveal()
    expect(
      await screen.findByRole('heading', { name: 'Revés por desistência' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Êxito' })).toBeNull()
    expect(backToMap()).toBeInTheDocument()
  })
})

describe('REQ-304 e REQ-305: resultado do combate no palco', () => {
  const stage = () => screen.getByRole('region', { name: 'Palco' })
  const side = () => screen.getByRole('region', { name: 'Painéis provisórios' })
  const report = () =>
    screen.queryByRole('region', { name: 'Relatório de combate' })

  async function winSolo(): Promise<void> {
    renderParty('party-combat-solo')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    fireEvent.click(await openAttack())
    await skipCombat()
    await screen.findByRole('region', { name: 'Relatório de combate' })
  }

  it('REQ-304: durante o combate, a arena fica no palco e a lateral só tem os equipamentos', async () => {
    renderParty('party-combat-solo')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    expect(stage()).toContainElement(
      screen.getByRole('list', { name: 'Ordem de combate' }),
    )
    expect(
      within(side()).getByRole('complementary', {
        name: 'Equipamentos em uso',
      }),
    ).toBeInTheDocument()
    expect(within(side()).queryByRole('article')).toBeNull()
  })

  it('REQ-305: o resultado ocupa o palco com a carta, sem transições, e escolha obrigatória no alto', async () => {
    await winSolo()
    expect(stage()).toContainElement(report())
    expect(screen.queryByRole('region', { name: 'Mapa' })).toBeNull()
    expect(within(report()!).getByText(/Vitória.*caído/)).toBeInTheDocument()
    expect(await within(report()!).findByRole('article')).toBeInTheDocument()
    expect(report()).not.toHaveTextContent('Combate encerrado')

    const reward = within(stage()).getByRole('region', {
      name: 'Recompensa pendente',
    })
    expect(
      reward.compareDocumentPosition(report()!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    // A escolha seguinte não apaga o resultado.
    fireEvent.click(within(reward).getByRole('button', { name: 'Deixar' }))
    await waitFor(() => expect(reward).not.toBeInTheDocument())
    expect(within(report()!).getByText(/Vitória.*caído/)).toBeInTheDocument()
  })

  it('REQ-305: "Voltar ao mapa" não envia ação e a atualização não reabre o resultado', async () => {
    await winSolo()
    let posts = 0
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') posts += 1
    })
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))
    expect(
      await screen.findByRole('region', { name: 'Mapa' }),
    ).toBeInTheDocument()
    expect(report()).toBeNull()
    expect(posts).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Deixar' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Deixar' })).toBeNull(),
    )
    await queryClient.refetchQueries()
    expect(report()).toBeNull()
    expect(screen.getByRole('region', { name: 'Mapa' })).toBeInTheDocument()
  })

  it('REQ-305: o combate de um ajudante sem o host só aparece na apresentação', async () => {
    renderParty('fixture.party-helper-presentation')
    fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    expect(
      await screen.findByRole('region', { name: 'Mapa' }),
    ).toBeInTheDocument()
    expect(report()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar a vez' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Pular' }))
    expect(
      await screen.findByRole('region', { name: 'Mapa' }),
    ).toBeInTheDocument()
    expect(report()).toBeNull()
  })

  it('REQ-362: aberto durante a apresentação do combate, o resumo mostra a vida do cabeçalho, sem adiantar o resultado', async () => {
    renderParty('party-combat-solo')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    const life = () =>
      within(screen.getByRole('list', { name: 'Status' }))
        .getByRole('img', { name: /^Vida/ })
        .getAttribute('aria-label')!
    const before = life()
    fireEvent.click(await openAttack())
    await screen.findByRole('button', { name: 'Pular' })
    fireEvent.click(screen.getByRole('button', { name: /^Resumo de / }))
    const shown = () =>
      within(screen.getByRole('dialog', { name: /^Resumo de / }))
        .getByRole('img', { name: /^Vida/ })
        .getAttribute('aria-label')
    expect(shown()).toBe(before)
    await skipCombat()
    await waitFor(() => expect(life()).not.toBe(before))
    expect(shown()).toBe(life())
  })

  it('REQ-305: o combate de um ajudante no mesmo lote não apaga o resultado do host', async () => {
    renderParty('party-combat-solo')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Revelar carta' }),
    )
    await skipCombat()
    const attack = await openAttack()
    const final =
      combatScenario('party-combat-solo')!.actions['combatAttack:wolf-1']!
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({
          ...final,
          lastCombatResult: {
            ...final.lastCombatResult!,
            combatId: 'combate-do-ajudante',
            memberId: 'ajudante',
            resolution: 'defeat',
          },
        }),
      ),
    )
    fireEvent.click(attack)
    await skipCombat()
    expect(await screen.findByText(/Vitória.*caído/)).toBeInTheDocument()
    expect(screen.queryByText(/Derrota/)).toBeNull()
  })

  it('REQ-361: "Reforçar ataque" acende só as cartas válidas da mão e gasta as escolhidas', async () => {
    renderParty('party-combat-boost')
    fireEvent.click(
      within(await openFighter()).getByRole('button', {
        name: 'Reforçar ataque',
      }),
    )
    const hand = screen.getByRole('region', { name: 'Mão (5)' })
    const card = (name: string | RegExp) =>
      within(hand).getAllByRole('group', { name })
    expect(card(/do Reforço/)).toHaveLength(4)
    expect(card('Sorte')[0]!.closest('[data-boost]')).toHaveAttribute(
      'data-boost',
      'off',
    )
    const ready = 'Força, carta principal do Reforço, não escolhida'
    expect(card(ready)[0]).toHaveFocus()
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Carta principal do Reforço',
    )
    fireEvent.click(card(ready)[0]!)
    fireEvent.keyDown(card(ready)[0]!, { key: 'Enter' })
    expect(card('Força, carta principal do Reforço, escolhida')).toHaveLength(2)
    fireEvent.click(
      card('Sabedoria, carta secundária do Reforço, não escolhida')[0]!,
    )
    fireEvent.keyDown(
      card('Sabedoria, carta secundária do Reforço, escolhida')[0]!,
      { key: ' ' },
    )
    const strip = screen.getByRole('group', { name: 'Reforçar ataque' })
    await waitFor(() => expect(strip).toHaveTextContent('Ataque 6 → 10'))
    fireEvent.click(within(strip).getByRole('button', { name: 'Atacar' }))
    await skipCombat()
    expect(
      await screen.findByRole('region', { name: 'Mão (3)' }),
    ).toBeInTheDocument()
    expect(document.querySelector('[data-boost]')).toBeNull()
  })

  it.each([
    [
      'boostCardNotInHand',
      'Uma das cartas escolhidas não está mais na sua mão.',
    ],
    ['motivoNovo', 'Esta ação não é permitida agora.'],
  ])(
    'REQ-361: ataque recusado por %s mostra o motivo e não gasta a mão',
    async (reason, text) => {
      renderParty('party-combat-solo')
      fireEvent.click(
        await screen.findByRole('button', { name: 'Revelar carta' }),
      )
      await skipCombat()
      const attack = await openAttack()
      server.use(
        http.post('*/parties/:partyId/actions', () =>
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
      fireEvent.click(attack)
      expect((await screen.findAllByText(text)).length).toBeGreaterThan(0)
      expect(await openAttack()).toBeEnabled()
    },
  )

  it('REQ-305: chefe final vencido oferece "Ver conclusão da dimensão" e "Voltar ao mapa" também leva ao resumo', async () => {
    // jsdom não implementa showModal.
    HTMLDialogElement.prototype.showModal ??= function () {
      this.open = true
    }
    renderParty('party-chefe-final')
    await openHere()
    fireEvent.click(screen.getByRole('button', { name: /^Concluir dimensão/ }))
    await skipCombat()
    fireEvent.click(await openAttack())
    await skipCombat()
    expect(
      await screen.findByRole('button', { name: 'Ver conclusão da dimensão' }),
    ).toBeEnabled()
    const summary = { name: /^Dimensão concluída:/, hidden: true }
    expect(screen.queryByRole('dialog', summary)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao mapa' }))
    expect(await screen.findByRole('dialog', summary)).toBeInTheDocument()
    expect(report()).toBeNull()
  })
})

describe('REQ-209: Configurações pelo Menu da partida', () => {
  it('REQ-209: o Menu tem o link "Configurações" e a partida mostra o fundo do mapa do backend', async () => {
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    const map = await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() =>
      expect(map.querySelector('[data-map-backdrop] img')).toHaveAttribute(
        'src',
        '/test-assets/cover-costa-velha.webp',
      ),
    )
    expect(
      within(openMenu()).getByRole('link', { name: 'Configurações' }),
    ).toHaveAttribute('href', '/configuracoes')
  })
})

describe('REQ-226: Regras pelo Menu da partida', () => {
  it('REQ-226: o Menu tem o link "Regras" para /regras', async () => {
    renderParty()
    await screen.findByText('Os Teimosos', { selector: 'h1' })
    expect(
      within(openMenu()).getByRole('link', { name: 'Regras' }),
    ).toHaveAttribute('href', '/regras')
  })
})

describe('REQ-296: destaque de interação e mini menu', () => {
  const hasAction = /, tem ação$/

  it('REQ-296: só as zonas com Movimentar ou com ações do host têm o contorno e ", tem ação"', async () => {
    renderParty()
    const map = await screen.findByRole('region', { name: 'Mapa' })
    await waitFor(() => expect(status()).toHaveTextContent(''))
    const zones = within(map).getAllByRole('button')
    const marked = zones.filter((z) => z.hasAttribute('data-interaction'))
    expect(marked.map((z) => z.textContent?.split(' ')[0])).toHaveLength(3)
    for (const zone of zones)
      if (zone.hasAttribute('data-interaction'))
        expect(zone).toHaveAccessibleName(hasAction)
      else expect(zone).not.toHaveAccessibleName(hasAction)
    expect(
      within(map).getByRole('button', { name: /^Curva de Pedra/ }),
    ).toHaveAccessibleName(hasAction)
    expect(
      within(map).getByRole('button', { current: 'location' }),
    ).toHaveAccessibleName(hasAction)
  })

  it('REQ-296: a carta do inventário com efeito abre o mini menu; "Ativar efeito 1" envia a mesma intenção, fecha e devolve o foco', async () => {
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(partyEffectsReadyFixture)
      }),
    )
    renderParty(partyEffectsReadyFixture.id)
    const panel = await openPanel('Inventário')
    const row = await within(panel).findByRole('listitem', {
      name: /^2× Poção de Cura/,
    })
    expect(row).toHaveAccessibleName(hasAction)
    expect(row).toHaveAttribute('data-interaction')
    fireEvent.click(row)
    const menu = await screen.findByRole('dialog', { name: 'Poção de Cura' })
    fireEvent.click(
      within(menu).getByRole('button', { name: 'Ativar efeito 1' }),
    )
    fireEvent.click(within(menu).getByRole('button', { name: 'Sim' }))
    await waitFor(() =>
      expect(body).toEqual({
        type: 'prepare',
        operation: 'activate',
        cardId: 'fixture.healing-potion',
        effectIndex: 0,
      }),
    )
    expect(
      screen.queryByRole('dialog', { name: 'Poção de Cura' }),
    ).not.toBeInTheDocument()
    expect(row).toHaveFocus()
  })

  it.each([
    [
      'attributeNotInDiscard',
      'Ação não permitida. Nenhuma carta do atributo pedido no descarte.',
    ],
    ['notEnoughVigor', 'Ação não permitida.'],
  ])('REQ-54: ativação recusada com %s mostra "%s"', async (reason, text) => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Ação não permitida.',
              details: { reason },
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderParty(partyEffectsReadyFixture.id)
    const panel = await openPanel('Inventário')
    fireEvent.click(
      await within(panel).findByRole('listitem', { name: /^2× Poção de Cura/ }),
    )
    const menu = await screen.findByRole('dialog', { name: 'Poção de Cura' })
    fireEvent.click(
      within(menu).getByRole('button', { name: 'Ativar efeito 1' }),
    )
    fireEvent.click(within(menu).getByRole('button', { name: 'Sim' }))
    await waitFor(() => expect(status().textContent).toBe(text))
  })

  it('REQ-296: Enter na carta abre o mini menu e Esc fecha devolvendo o foco', async () => {
    renderParty(partyEffectsReadyFixture.id)
    const panel = await openPanel('Inventário')
    const row = await within(panel).findByRole('listitem', {
      name: /^1× Tônico de Força/,
    })
    row.focus()
    fireEvent.keyDown(row, { key: 'Enter' })
    const menu = await screen.findByRole('dialog', {
      name: 'Tônico de Força',
    })
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(
      screen.queryByRole('dialog', { name: 'Tônico de Força' }),
    ).not.toBeInTheDocument()
    expect(row).toHaveFocus()
  })

  it('REQ-296: a montaria tem o mini menu com o efeito e a habilidade, na ordem; "Usar Trote" envia useAbility', async () => {
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({})
      }),
    )
    renderParty('party-montaria')
    const panel = await openPanel('Inventário')
    const mount = await within(panel).findByRole('heading', {
      name: 'Montaria: Pônei de Guerra, tem ação',
    })
    // O item equipável sem efeito não tem destaque nem mini menu.
    const plain = within(panel)
      .getAllByRole('listitem')
      .find((item) => item.hasAttribute('tabindex'))
    expect(plain).not.toHaveAttribute('data-interaction')
    fireEvent.click(plain!)
    expect(
      screen.queryByRole('dialog', { name: /Pônei de Guerra/ }),
    ).not.toBeInTheDocument()
    fireEvent.click(mount)
    const menu = await screen.findByRole('dialog', { name: 'Pônei de Guerra' })
    const names = within(menu)
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(names.indexOf('Ativar efeito 1')).toBeLessThan(
      names.indexOf('Usar Trote'),
    )
    fireEvent.click(within(menu).getByRole('button', { name: 'Usar Trote' }))
    await waitFor(() =>
      expect(body).toEqual({
        type: 'prepare',
        operation: 'useAbility',
        mountAbility: true,
        abilityId: 'pony-trot',
      }),
    )
  })

  it('REQ-296: a arma em uso com habilidade tem o contorno e "Usar {nome}"; os outros espaços não', async () => {
    const player = partyBladeEquippedFixture.members[0]!.player
    const party: Party = {
      ...partyBladeEquippedFixture,
      members: [
        {
          ...partyBladeEquippedFixture.members[0]!,
          player: {
            ...player,
            equipment: { ...player.equipment, weapon: 'fixture.rune-axe' },
            availableActions: ['prepare', 'endTurn'],
            usableAbilities: [
              {
                equipmentSlot: 'weapon',
                abilityId: 'cleave',
                targetIds: [],
                vigorCost: 2,
                paymentCosts: [],
                amplify: null,
              },
            ],
          },
        },
      ],
    }
    server.use(
      http.post('*/parties/:partyId/session', () => HttpResponse.json(party)),
    )
    renderParty(party.id)
    const viewer = await screen.findByRole('complementary', {
      name: 'Equipamentos em uso',
    })
    const weapon = await within(viewer).findByRole('button', {
      name: /^Arma: Machado Rúnico, tem ação$/,
    })
    expect(
      within(viewer)
        .getAllByRole('button')
        .filter((b) => b.hasAttribute('data-interaction')),
    ).toEqual([weapon])
    fireEvent.click(weapon)
    const menu = await screen.findByRole('dialog', { name: 'Machado Rúnico' })
    expect(
      within(menu).getByRole('button', { name: 'Usar Golpe Rúnico' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(weapon).toHaveFocus()
  })
})

describe('REQ-297: destaque nas cartas da mão', () => {
  it('REQ-297: só a carta da mão com efeito source "hand" tem o contorno; "Ativar efeito 1" envia activate, fecha e devolve o foco', async () => {
    let body: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(partyHandEffectReadyFixture)
      }),
    )
    renderParty(partyHandEffectReadyFixture.id)
    const hand = await screen.findByRole('region', { name: /^Mão/ })
    const card = await within(hand).findByRole('group', {
      name: 'Força Aprimorada, tem ação',
    })
    expect(card).toHaveAttribute('data-interaction')
    const marked = within(hand)
      .getAllByRole('group')
      .filter((g) => g.hasAttribute('data-interaction'))
    expect(marked).toEqual([card])
    fireEvent.click(card)
    const menu = await screen.findByRole('dialog', { name: 'Força Aprimorada' })
    fireEvent.click(
      within(menu).getByRole('button', { name: 'Ativar efeito 1' }),
    )
    fireEvent.click(within(menu).getByRole('button', { name: 'Sim' }))
    await waitFor(() =>
      expect(body).toEqual({
        type: 'prepare',
        operation: 'activate',
        cardId: 'fixture.strength-enhanced',
        effectIndex: 0,
      }),
    )
    expect(
      screen.queryByRole('dialog', { name: 'Força Aprimorada' }),
    ).not.toBeInTheDocument()
    expect(card).toHaveFocus()
  })

  it('REQ-297: Enter na carta da mão abre o mini menu e Esc fecha devolvendo o foco', async () => {
    renderParty(partyHandEffectReadyFixture.id)
    const hand = await screen.findByRole('region', { name: /^Mão/ })
    const card = await within(hand).findByRole('group', {
      name: 'Força Aprimorada, tem ação',
    })
    card.focus()
    fireEvent.keyDown(card, { key: 'Enter' })
    const menu = await screen.findByRole('dialog', { name: 'Força Aprimorada' })
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(
      screen.queryByRole('dialog', { name: 'Força Aprimorada' }),
    ).not.toBeInTheDocument()
    expect(card).toHaveFocus()
  })

  it('REQ-297: efeitos só do inventário não destacam nenhuma carta da mão', async () => {
    renderParty(partyEffectsReadyFixture.id)
    const hand = await screen.findByRole('region', { name: /^Mão/ })
    await waitFor(() =>
      expect(within(hand).getAllByRole('group').length).toBeGreaterThan(0),
    )
    expect(hand.querySelector('[data-interaction]')).toBeNull()
  })
})

describe('REQ-301 — Objetivos da coleção', () => {
  type Objectives = NonNullable<Party['objectives']>
  type Current = NonNullable<Objectives['current']>
  type Step = Current['steps'][number]
  type Gather = Extract<Step, { type: 'gatherItems' }>

  const [lia] = partyInSessionFixture.members
  const shard = 'fixture.shard'

  const gather = (
    status: Gather['status'],
    members: Gather['members'] = [
      {
        memberId: lia.id,
        items: [{ cardId: shard, quantity: 1, missing: 2 }],
      },
    ],
  ): Step => ({
    type: 'gatherItems',
    status,
    items: [{ cardId: shard, required: 3, hint: null }],
    members,
  })
  const complete = (
    finalBoss: { title: string; noEscape: boolean } | null = null,
  ): Step => ({
    type: 'completeDimension',
    status: 'current',
    zoneTitle: 'Mina Velha',
    finalBoss,
  })
  const current = (steps: Step[], name = 'Dimensão de Teste'): Current => ({
    dimensionCardId: 'fixture.test-dimension',
    name,
    steps,
  })
  const done = (name: string, completedAt: string) => ({
    dimensionCardId: `fixture.${name}`,
    name,
    completedAt,
  })
  const initial: Objectives = {
    completedDimensions: [],
    current: current([gather('current')]),
  }

  /** Estado pronto: a mesma partida, com os objetivos recebidos. */
  function serveObjectives(
    objectives: Objectives | undefined,
    party: Party = partyInSessionFixture,
  ) {
    const snapshot = () => HttpResponse.json({ ...party, objectives })
    server.use(
      http.get('*/parties/:partyId', snapshot),
      http.post('*/parties/:partyId/session', snapshot),
    )
  }

  async function render301(party: Party = partyInSessionFixture) {
    renderParty(party.id)
    await screen.findByText(party.name, { selector: 'h1' })
  }

  const directItems = (list: HTMLElement) =>
    within(list)
      .getAllByRole('listitem')
      .filter((item) => item.parentElement === list)

  const progression = (dialog: HTMLElement) =>
    directItems(within(dialog).getByRole('list', { name: 'Progressão' }))

  /** Passos da dimensão atual: a lista aninhada no primeiro item. */
  const stepsOf = (dialog: HTMLElement) =>
    directItems(within(progression(dialog)[0]).getAllByRole('list')[0])

  it('REQ-301: o botão "Objetivos" substitui "Objetivo", o modal e a "Conclusão da dimensão"', async () => {
    serveObjectives(initial)
    await render301()
    const header = screen.getByRole('banner')
    expect(
      within(header).getByRole('button', { name: 'Objetivos' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Objetivo' })).toBeNull()
    expect(screen.queryByRole('dialog', { name: 'Objetivos' })).toBeNull()
    const dialog = openObjectives()
    expect(dialog).not.toHaveAttribute('aria-modal', 'true')
    expect(screen.queryByRole('dialog', { name: 'Objetivo' })).toBeNull()
    expect(
      screen.queryByRole('heading', { name: 'Conclusão da dimensão' }),
    ).toBeNull()
  })

  it.each(['Escape', 'Fechar'])(
    'REQ-301: %s fecha o popover e devolve o foco ao botão',
    async (way) => {
      serveObjectives(initial)
      await render301()
      const opener = screen.getByRole('button', { name: 'Objetivos' })
      opener.focus()
      const dialog = openObjectives()
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
      if (way === 'Escape')
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
      else
        fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
      expect(screen.queryByRole('dialog', { name: 'Objetivos' })).toBeNull()
      expect(opener).toHaveFocus()
    },
  )

  it('REQ-301: mostra a dimensão atual e, por último, as concluídas na ordem recebida, sem numerar nem deduzir', async () => {
    serveObjectives({
      // Datas fora de ordem e lacuna no histórico: a tela não reordena.
      completedDimensions: [
        done('Pântano', '2026-12-20T10:00:00.000Z'),
        done('Deserto', '2026-12-01T10:00:00.000Z'),
      ],
      current: current([gather('current')], 'Geleira'),
    })
    await render301()
    const dialog = openObjectives()
    const items = progression(dialog)
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent(/^Geleira\W*Atual/)
    expect(items[1]).toHaveTextContent(/^Pântano\W*Concluído$/)
    expect(items[2]).toHaveTextContent(/^Deserto\W*Concluído$/)
  })

  it('REQ-301: reunir os itens como passo atual mostra o requisito e a contagem recebida, sem zona nem chefe', async () => {
    const boss = partyWithHelpersFixture(1)
    const [host, helper] = boss.members
    serveObjectives(
      {
        completedDimensions: [],
        current: current([
          gather('current', [
            {
              memberId: host.id,
              // Valores que não fecham a conta: a tela só repete o contrato.
              items: [{ cardId: shard, quantity: 1, missing: 7 }],
            },
            {
              memberId: helper.id,
              items: [{ cardId: shard, quantity: 0, missing: 3 }],
            },
          ]),
        ]),
      },
      // A Carta de Dimensão tem zona e chefe: o popover não os lê dela.
      {
        ...boss,
        dimension: {
          ...boss.dimension,
          dimensionCardId: 'fixture.boss-dimension',
        },
      },
    )
    await render301(boss)
    const dialog = openObjectives()
    const steps = stepsOf(dialog)
    expect(steps).toHaveLength(1)
    expect(steps[0]).toHaveTextContent(/^Reunir os itens\W*Atual/)
    // O nome vem do catálogo: o id dos objetivos entra nas consultas.
    expect(
      await within(steps[0]).findByText('3× Fragmento'),
    ).toBeInTheDocument()
    // REQ-326
    const groups = within(dialog).getAllByRole('region')
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
      host.characterName,
      helper.characterName,
    ])
    expect(groups[0]).toHaveTextContent('Fragmento — tem 1, falta 7')
    expect(groups[1]).toHaveTextContent('Fragmento — tem 0, falta 3')
    expect(
      groups[1].compareDocumentPosition(steps[0]) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy()
    // A barra só repete o recebido; o sinal de concluído, só sem falta.
    expect(groups[0].querySelector('progress')).toHaveValue(1)
    expect(dialog.querySelector('[data-done]')).toBeNull()
    // REQ-343: a dica flutua fora do popover, que não cresce.
    const requirement = within(steps[0]).getByText('3× Fragmento')
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.focus(requirement)
    expect(requirement).toHaveAccessibleDescription(/mesmo membro/)
    expect(dialog).not.toContainElement(screen.getByRole('tooltip'))
    fireEvent.blur(requirement)
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(dialog).not.toHaveTextContent('Concluir a dimensão')
    expect(dialog).not.toHaveTextContent('Mina Velha')
    expect(dialog).not.toHaveTextContent('Chefe final')
  })

  it('REQ-301: não deduz o cumprimento pelos itens em posse do membro', async () => {
    serveObjectives(initial, {
      ...partyInSessionFixture,
      members: [
        {
          ...lia,
          player: {
            ...lia.player,
            completionItems: [{ cardId: shard, quantity: 3 }],
          },
        },
      ],
    })
    await render301()
    const steps = stepsOf(openObjectives())
    expect(steps).toHaveLength(1)
    expect(steps[0]).toHaveTextContent(/^Reunir os itens\W*Atual/)
  })

  it('REQ-301: com os itens reunidos, o passo atual é concluir na zona, sem requisito nem contagem', async () => {
    serveObjectives({
      completedDimensions: [],
      current: current([gather('completed'), complete()]),
    })
    await render301()
    const dialog = openObjectives()
    const steps = stepsOf(dialog)
    expect(steps).toHaveLength(2)
    expect(steps[0]).toHaveTextContent(/^Reunir os itens\W*Concluído$/)
    expect(steps[1]).toHaveTextContent(
      /^Concluir a dimensão em Mina Velha.*Atual$/,
    )
    expect(dialog).not.toHaveTextContent('3×')
    expect(dialog).not.toHaveTextContent('falta')
    expect(dialog).not.toHaveTextContent('Chefe final')
  })

  it.each([
    [true, 'Chefe final: Guardião da Mina · Sem fuga'],
    [false, 'Chefe final: Guardião da Mina'],
  ])(
    'REQ-301: o chefe final aparece no passo de concluir (noEscape %s)',
    async (noEscape, text) => {
      serveObjectives({
        completedDimensions: [],
        current: current([
          gather('completed'),
          complete({ title: 'Guardião da Mina', noEscape }),
        ]),
      })
      await render301()
      const steps = stepsOf(openObjectives())
      expect(within(steps[1]).getByText(text)).toBeInTheDocument()
    },
  )

  it('REQ-301: "steps" vazio informa que a dimensão não tem conclusão cadastrada', async () => {
    serveObjectives({ completedDimensions: [], current: current([]) })
    await render301()
    const dialog = openObjectives()
    expect(
      within(dialog).getByText('Esta dimensão não tem conclusão cadastrada.'),
    ).toBeInTheDocument()
    const items = progression(dialog)
    expect(items).toHaveLength(1)
    expect(items[0]).toHaveTextContent(/^Dimensão de Teste\W*Atual/)
  })

  it('REQ-301: "current" nulo informa que não há dimensão em andamento e mantém o histórico', async () => {
    serveObjectives({
      completedDimensions: [done('Pântano', '2026-12-20T10:00:00.000Z')],
      current: null,
    })
    await render301()
    const dialog = openObjectives()
    expect(
      within(dialog).getByText('Nenhuma dimensão em andamento.'),
    ).toBeInTheDocument()
    const items = progression(dialog)
    expect(items).toHaveLength(1)
    expect(items[0]).toHaveTextContent(/^Pântano\W*Concluído$/)
    expect(dialog).not.toHaveTextContent('Atual')
  })

  it('REQ-301: sem "objectives" o popover informa que o save não os tem', async () => {
    serveObjectives(undefined)
    await render301()
    const dialog = openObjectives()
    expect(
      within(dialog).getByText('Objetivos indisponíveis neste save.'),
    ).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('list', { name: 'Progressão' }),
    ).toBeNull()
  })

  it('REQ-301: depois de um avanço confirmado, reabrir mostra o progresso recebido', async () => {
    serveObjectives(initial)
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({
          ...partyNextRoundFixture,
          objectives: {
            completedDimensions: [],
            current: current([gather('completed'), complete()]),
          },
        }),
      ),
    )
    await render301()
    let dialog = openObjectives()
    expect(stepsOf(dialog)).toHaveLength(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    const turn = screen.getByRole('region', { name: 'A vez' })
    fireEvent.click(
      within(turn).getByRole('button', { name: 'Encerrar a vez' }),
    )
    await waitFor(() => expect(turn).toHaveTextContent('Rodada 2'))
    dialog = openObjectives()
    const steps = stepsOf(dialog)
    expect(steps).toHaveLength(2)
    expect(steps[0]).toHaveTextContent(/^Reunir os itens\W*Concluído$/)
    expect(steps[1]).toHaveTextContent(/^Concluir a dimensão em Mina Velha/)
  })
})

describe('REQ-318 e REQ-319: tempo da partida na tela', () => {
  const summary = { name: /^Dimensão concluída:/, hidden: true }

  /** Pedidos da sessão e do tempo, na ordem em que saem. */
  function watchPlayTime(): string[] {
    const log: string[] = []
    server.events.on('request:start', async ({ request }) => {
      const path = new URL(request.url).pathname
      if (path.endsWith('/play-time')) {
        const body = (await request.clone().json()) as { state: string }
        // O `paused` da tela desmontada no teste anterior chega atrasado.
        if (body.state === 'active' || log.includes('active'))
          log.push(body.state)
      } else if (path.endsWith('/acknowledge')) log.push('acknowledge')
    })
    server.events.on('response:mocked', ({ request }) => {
      if (new URL(request.url).pathname.endsWith('/session'))
        log.push('session')
    })
    return log
  }

  // jsdom não implementa showModal.
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.open = true
    }
  })

  it('REQ-318: avisa "active" depois da abertura, "paused" ao sair, e não mostra o tempo', async () => {
    const log = watchPlayTime()
    const view = renderParty()
    await waitFor(() => expect(log).toEqual(['session', 'active']))
    await screen.findByRole('region', { name: 'Mapa' })
    expect(screen.queryByText(/\d+ min|Tempo/)).toBeNull()
    view.unmount()
    await waitFor(() => expect(log).toEqual(['session', 'active', 'paused']))
  })

  it('REQ-319: mostra o tempo; "Continuar" envia o visto e recomeça os avisos', async () => {
    const log = watchPlayTime()
    renderParty('party-dimensao-concluida')
    const dialog = await screen.findByRole('dialog', summary)
    expect(dialog).toHaveTextContent('Tempo na dimensão: menos de 1 min')
    expect(log).toEqual(['session'])
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Continuar', hidden: true }),
    )
    expect(screen.queryByRole('dialog', summary)).toBeNull()
    await waitFor(() =>
      expect([...log].sort()).toEqual(['acknowledge', 'active', 'session']),
    )
  })

  it('REQ-319: uma falha no visto não aparece na tela', async () => {
    server.use(
      http.post('*/parties/:partyId/dimension-completion/acknowledge', () =>
        HttpResponse.error(),
      ),
    )
    const log = watchPlayTime()
    renderParty('party-dimensao-concluida')
    const dialog = await screen.findByRole('dialog', summary)
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Continuar', hidden: true }),
    )
    await waitFor(() => expect(log).toContain('acknowledge'))
    expect(screen.queryByRole('dialog', summary)).toBeNull()
    expect(screen.queryByText(/Servidor indisponível/)).toBeNull()
  })

  it('REQ-319: com playTimeSeconds null não há linha nem envio', async () => {
    const completed = completionParty('party-dimensao-concluida')!
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...completed,
          lastDimensionCompletion: {
            ...completed.lastDimensionCompletion,
            playTimeSeconds: null,
          },
        }),
      ),
    )
    const log = watchPlayTime()
    renderParty('party-dimensao-concluida')
    const dialog = await screen.findByRole('dialog', summary)
    expect(dialog).not.toHaveTextContent('Tempo na dimensão')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Continuar', hidden: true }),
    )
    await waitFor(() => expect(log).toContain('active'))
    expect(log).not.toContain('acknowledge')
  })

  it('REQ-319: no save congelado, "Continuar" envia o visto e volta ao início sem aviso de tempo', async () => {
    const log = watchPlayTime()
    renderParty('party-congelado')
    const dialog = await screen.findByRole('dialog', summary)
    expect(dialog).toHaveTextContent('Tempo na dimensão:')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Continuar', hidden: true }),
    )
    expect(await screen.findByText('Save congelado.')).toBeInTheDocument()
    await waitFor(() => expect(log).toContain('acknowledge'))
    expect(log).not.toContain('active')
  })
})

describe('REQ-371 e REQ-372: escolhas das especializações na partida', () => {
  const choiceDialog = (name: string) => screen.findByRole('dialog', { name })
  beforeEach(() =>
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json(publishedClassesFixture),
      ),
    ),
  )
  const track = () => {
    const bodies: unknown[] = []
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/actions'))
        bodies.push(await request.clone().json())
    })
    return bodies
  }

  it('REQ-371: reabrir o save mostra a janela; escolher envia e fecha', async () => {
    const bodies = track()
    renderParty('party-escolha-trapaceiro')
    const dialog = await choiceDialog('Trapaceiro')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Dado 1: 12' }))
    await findToast('Escolha confirmada.')
    expect(screen.queryByRole('dialog', { name: 'Trapaceiro' })).toBeNull()
    expect(bodies).toEqual([
      {
        type: 'resolveEffectChoice',
        choiceId: tricksterChoiceFixture.effectChoice!.choiceId,
        decision: 'choose',
        optionIds: ['first'],
      },
    ])
  })

  it('REQ-371: recusar avisa e fecha', async () => {
    renderParty('party-escolha-transmutador')
    const dialog = await choiceDialog('Transmutador')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Recusar' }))
    await findToast('Escolha recusada.')
    expect(screen.queryByRole('dialog', { name: 'Transmutador' })).toBeNull()
  })

  it('REQ-371: recusada pelo backend, mostra a message e a janela continua', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              ...actionNotAllowedFixture.error,
              details: { reason: 'effectChoiceInvalid' },
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderParty('party-escolha-trapaceiro')
    const dialog = await choiceDialog('Trapaceiro')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Dado 2: 12' }))
    await findToast(new RegExp(actionNotAllowedFixture.error.message))
    expect(await choiceDialog('Trapaceiro')).toBeInTheDocument()
  })

  it('REQ-372: "Rolar dois dados" abre a janela com a resposta', async () => {
    renderParty('party-acoes-especializacao')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Rolar dois dados' }),
    )
    expect(await choiceDialog('Trapaceiro')).toBeInTheDocument()
  })

  it('REQ-372: o Vasculhar grátis muda o botão e a carta extra entra no aviso', async () => {
    const [scavenged] = partyScavengedFixture.members
    const fish = scavenged.player.lastScavenge!.cardId
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({
          ...partyScavengedFixture,
          members: [
            {
              ...scavenged,
              player: {
                ...scavenged.player,
                lastScavenge: {
                  cardId: fish,
                  found: true,
                  delivery: 'inventory',
                  extra: { cardId: fish, delivery: 'returned' },
                },
              },
            },
          ],
        }),
      ),
    )
    const [ready] = partyFishingRodInSessionFixture.members
    server.use(
      http.post('*/parties/:partyId/session', () =>
        HttpResponse.json({
          ...partyFishingRodInSessionFixture,
          members: [
            { ...ready, player: { ...ready!.player, freeScavenge: true } },
          ],
        }),
      ),
    )
    renderParty(partyFishingRodInSessionFixture.id)
    const map = await screen.findByRole('region', { name: 'Mapa' })
    fireEvent.click(within(map).getByRole('button', { current: 'location' }))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Vasculhar (sem gastar ponto)',
      }),
    )
    const found = await screen.findByRole('group', { name: 'Vasculhar' })
    fireEvent.click(
      await within(found).findByRole('button', { name: /^Vasculhar / }),
    )
    // O aviso é o da carta achada, no centro da mesa (T-404).
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('status')
          .some(({ textContent }) =>
            /^Você achou .+\. Carta extra: .+ voltou ao fundo do deck\.$/.test(
              textContent,
            ),
          ),
      ).toBe(true),
    )
  })
})
