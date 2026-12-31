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
import App from '../../App'
import { handlers } from '../../mocks/handlers'
import { partyEncounterFixture } from '../../mocks/randomEventFixtures'
import { techniquePartyFixture } from '../../mocks/techniqueFixtures'

const server = setupServer(...handlers)
let sent: unknown[]
let queryClient: QueryClient

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
beforeEach(() => {
  sent = []
  server.events.on('request:start', ({ request }) => {
    if (request.url.endsWith('/actions'))
      void request
        .clone()
        .json()
        .then((body) => sent.push(body))
  })
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})
afterEach(() => {
  sessionStorage.clear()
  server.resetHandlers()
  server.events.removeAllListeners()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

type Player = Party['members'][number]['player']

/** A mesma partida com outro estado do host. */
function serve(
  player: Partial<Player>,
  party: Party = techniquePartyFixture,
): void {
  const [host, ...others] = party.members
  server.use(
    http.post('*/parties/:partyId/session', () =>
      HttpResponse.json({
        ...party,
        id: techniquePartyFixture.id,
        members: [
          { ...host, player: { ...host!.player, ...player } },
          ...others,
        ],
      }),
    ),
  )
}

function renderGame(): void {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/grupo/${techniquePartyFixture.id}`]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Abre a escolha da Técnica pela barra acima da mão (T-408). */
async function openTechnique(name = 'Técnica de Força'): Promise<HTMLElement> {
  renderGame()
  const button = await screen.findByRole('button', { name })
  await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled'))
  fireEvent.click(button)
  return screen.getByRole('dialog', { name })
}

async function openSummary(): Promise<HTMLElement> {
  renderGame()
  const avatar = await screen.findByRole('button', { name: 'Resumo de Lia' })
  // O jsdom não foca no clique, como o navegador faz.
  avatar.focus()
  fireEvent.click(avatar)
  const dialog = screen.getByRole('dialog', { name: 'Resumo de Lia' })
  await within(dialog).findByText('Guerreiro')
  return dialog
}

const technique = (dialog: HTMLElement) =>
  within(dialog).getByRole('region', { name: 'Técnica de classe' })
const useButton = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: 'Usar Técnica de Força' })

describe('REQ-362: resumo do jogador', () => {
  it('REQ-362: o meu avatar abre o resumo com as cinco seções separadas por divisórias; Esc fecha e devolve o foco', async () => {
    const dialog = await openSummary()
    expect(
      within(dialog)
        .getAllByRole('region')
        .map(
          (section) =>
            within(section).getByRole('heading', { level: 3 }).textContent,
        ),
    ).toEqual([
      'Classe',
      'Energia',
      'Modificadores',
      'Técnica de classe',
      'Travas',
    ])
    expect(within(dialog).getAllByRole('separator')).toHaveLength(4)
    for (const name of ['Vida: 22/22', 'Pico: 10', 'Vigor: 10', 'Ataque: 6'])
      expect(within(dialog).getByRole('img', { name })).toBeInTheDocument()
    expect(
      within(dialog).getByText('Guerreiro: trava cumprida'),
    ).toBeInTheDocument()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Resumo de Lia' })).toHaveFocus()
  })

  it('REQ-362: especialização e trava não cumprida aparecem com o nome recebido', async () => {
    serve({
      playerClasses: [{ playerClass: 'warrior', deckLockMet: false }],
      specializations: [
        { classId: 'warrior', specializationId: 'knight', deckLockMet: true },
      ],
    })
    const dialog = await openSummary()
    const locks = within(dialog).getByRole('region', { name: 'Travas' })
    expect(locks).toHaveTextContent('Guerreiro: trava não cumprida')
    expect(locks).toHaveTextContent('Cavaleiro: trava cumprida')
    expect(
      within(dialog).getByRole('region', { name: 'Classe' }),
    ).toHaveTextContent('Cavaleiro')
  })

  it('REQ-372: os meus status aparecem com o texto recebido e o que resta', async () => {
    const status = {
      sourceCardId: null,
      effectIndex: 0,
      mark: 'buff' as const,
      activation: [{ kind: 'rollCombatBonus' as const }],
      duration: { kind: 'untilEndOfTurn' as const },
    }
    serve({
      statuses: [
        {
          ...status,
          statusId: 'a',
          text: 'Artista · D20 15',
          remaining: null,
        },
        { ...status, statusId: 'b', text: 'Outro efeito.', remaining: 2 },
      ] as unknown as Player['statuses'],
    })
    const dialog = await openSummary()
    const items = within(
      within(dialog).getByRole('region', { name: 'Status' }),
    ).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Buff: Artista · D20 15',
      'Buff: Outro efeito. (restantes: 2)',
    ])
  })

  it('REQ-362: a Técnica só é enviada com a quantidade pedida de cartas; depois o modal fecha e o aviso diz o que foi usado', async () => {
    const dialog = await openTechnique()
    const section = dialog
    expect(section).toHaveTextContent('Técnica de Força')
    expect(section).toHaveTextContent(/busque 1 carta básica de Força/)
    expect(section).toHaveTextContent('Custo: 2 cartas da mão e 1 de Vigor')
    const cards = await within(section).findAllByRole('checkbox')
    expect(cards).toHaveLength(7)
    expect(useButton(dialog)).toBeDisabled()
    fireEvent.click(cards[1]!)
    expect(section).toHaveTextContent('1 de 2 escolhidas')
    expect(useButton(dialog)).toBeDisabled()
    fireEvent.click(cards[4]!)
    expect(useButton(dialog)).toBeEnabled()
    // Com o custo completo, só dá para desmarcar.
    expect(cards[0]).toBeDisabled()
    expect(cards[1]).toBeEnabled()
    fireEvent.click(useButton(dialog))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(sent).toEqual([
      {
        type: 'prepare',
        operation: 'useClassTechnique',
        playerClass: 'warrior',
        discardCopyIds: ['h2', 'h5'],
      },
    ])
    await waitFor(() =>
      expect(document.querySelector('.toast__text')).toHaveTextContent(
        'Técnica de Força usada.',
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Resumo de Lia' }))
    const again = technique(screen.getByRole('dialog'))
    expect(again).toHaveTextContent('Já usada nesta vez.')
    expect(within(again).queryByRole('checkbox')).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    const used = screen.getByRole('button', { name: 'Técnica de Força' })
    expect(used).toHaveAttribute('aria-disabled', 'true')
    fireEvent.focus(used)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Já usada nesta vez.')
    fireEvent.click(used)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('REQ-362: indisponível, mostra o motivo recebido e nada para escolher', async () => {
    serve({
      classTechniques: [
        {
          ...techniquePartyFixture.members[0]!.player.classTechniques[0]!,
          available: false,
          unavailableReason: 'Não há carta básica de Força no deck.',
        },
      ],
    })
    const section = technique(await openSummary())
    expect(section).toHaveTextContent('Não há carta básica de Força no deck.')
    expect(within(section).queryByRole('checkbox')).toBeNull()
    expect(within(section).queryByRole('button', { name: /^Usar/ })).toBeNull()
  })

  it('REQ-362: backend sem técnicas → o resumo não tem a seção', async () => {
    serve({ classTechniques: [] })
    const dialog = await openSummary()
    expect(
      within(dialog).queryByRole('region', { name: 'Técnica de classe' }),
    ).toBeNull()
    expect(
      screen.queryByRole('region', { name: 'Técnicas de classe' }),
    ).toBeNull()
  })

  it('REQ-362: recusa mostra a mensagem do backend uma vez e mantém o modal e a escolha', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'A Técnica não pode ser usada agora.',
              details: { reason: 'techniqueUnavailable' },
            },
          },
          { status: 409 },
        ),
      ),
    )
    const dialog = await openTechnique()
    const cards = await within(dialog).findAllByRole('checkbox')
    fireEvent.click(cards[0]!)
    fireEvent.click(cards[1]!)
    fireEvent.click(useButton(dialog))
    await waitFor(() =>
      expect(document.querySelector('.toast__text')?.textContent).toBe(
        'A Técnica não pode ser usada agora.',
      ),
    )
    expect(screen.getByRole('dialog')).toBe(dialog)
    expect(cards[0]).toBeChecked()
  })

  it('REQ-195: Técnica recusada por paymentRestricted mostra a mensagem do backend', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Um efeito impede gastar Vigor.',
              details: {
                reason: 'paymentRestricted',
                costKinds: ['spendVigor'],
                attributes: [],
              },
            },
          },
          { status: 409 },
        ),
      ),
    )
    const dialog = await openTechnique()
    const cards = await within(dialog).findAllByRole('checkbox')
    fireEvent.click(cards[0]!)
    fireEvent.click(cards[1]!)
    fireEvent.click(useButton(dialog))
    await waitFor(() =>
      expect(document.querySelector('.toast__text')?.textContent).toBe(
        'Um efeito impede gastar Vigor.',
      ),
    )
    expect(screen.getByRole('dialog')).toBe(dialog)
    expect(cards[0]).toBeChecked()
  })

  it('REQ-362: durante o encontro de um evento, a Técnica continua à mão', async () => {
    serve(
      {
        classTechniques:
          techniquePartyFixture.members[0]!.player.classTechniques,
      },
      partyEncounterFixture,
    )
    const dialog = await openTechnique()
    const cards = await within(dialog).findAllByRole('checkbox')
    fireEvent.click(cards[0]!)
    fireEvent.click(cards[1]!)
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json({
          ...partyEncounterFixture,
          id: techniquePartyFixture.id,
        }),
      ),
    )
    fireEvent.click(useButton(dialog))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ operation: 'useClassTechnique' })
    expect(screen.queryByRole('region', { name: 'Mapa' })).toBeNull()
  })

  it('REQ-362: com duas classes, cada Técnica tem a sua escolha e envia a sua classe', async () => {
    const [first] = techniquePartyFixture.members[0]!.player.classTechniques
    serve({
      playerClasses: [
        { playerClass: 'warrior', deckLockMet: true },
        { playerClass: 'rogue', deckLockMet: true },
      ],
      classTechniques: [
        first!,
        {
          ...first!,
          playerClass: 'rogue',
          attribute: 'dexterity',
          name: 'Técnica de Destreza',
        },
      ],
    })
    const dialog = await openTechnique('Técnica de Destreza')
    const cards = await within(dialog).findAllByRole('checkbox')
    expect(cards).toHaveLength(7)
    fireEvent.click(cards[0]!)
    fireEvent.click(cards[1]!)
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Usar Técnica de Destreza' }),
    )
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      playerClass: 'rogue',
      discardCopyIds: ['h1', 'h2'],
    })
  })
})
