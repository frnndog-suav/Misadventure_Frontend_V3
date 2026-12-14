import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { EditorRewards } from './EditorRewards'
import type { ReactElement } from 'react'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { RandomEventCard as RandomEventCardData } from '../../api/catalog'
import {
  executableEventFixture,
  plowHorseFixture,
  woundedTravelerFixture,
} from '../../mocks/catalogFixtures'
import { handlers } from '../../mocks/handlers'
import { FramedCard } from './FramedCard'
import { RandomEventFace } from './RandomEventFace'

if (woundedTravelerFixture.type !== 'randomEvent') throw new Error('fixture')
const traveler: RandomEventCardData = woundedTravelerFixture
const executable: RandomEventCardData = {
  ...executableEventFixture,
  flavorText: 'Uma carroça tombada bloqueia a estrada.',
  escapeThreshold: 12,
  requirements: [
    {
      id: 'attrs',
      text: 'Entregue duas Forças e um símbolo qualquer.',
      kind: 'attributes',
      specific: { strength: 2 },
      any: 1,
    },
    { id: 'gold', text: 'Pague 5 de ouro.', kind: 'payGold', amount: 5 },
  ],
  goodOutcome: {
    text: 'A passagem está livre.',
    steps: [
      { type: 'grantReward', cardId: 'fixture.plow-horse', copies: 1 },
      { type: 'drawRewards', count: 2 },
    ],
  },
  badOutcome: { text: 'Você precisa voltar.', steps: [] },
}

const server = setupServer(...handlers)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('RandomEventFace', () => {
  it('REQ-245: na moldura, sem caixa de texto inferior e com os blocos na ordem do layout', () => {
    const { container } = renderWithClient(<FramedCard card={executable} />)
    expect(container.querySelector('.ma-lower-third')).toBeNull()
    const body = screen.getByRole('region', { name: 'Texto da carta' })
    const order = [
      'Uma carroça tombada bloqueia a estrada.',
      'Requisitos',
      'Limiar de fuga: 12',
      'Coisa boa',
      'Coisa ruim',
    ].map((text) => within(body).getByText(text))
    for (let i = 1; i < order.length; i++)
      expect(
        order[i - 1].compareDocumentPosition(order[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
  })

  it('REQ-245/REQ-246: requisito de atributos vira ícones; os demais, texto', () => {
    renderWithClient(<RandomEventFace card={executable} view="edit" />)
    const reqs = screen.getByRole('list', { name: 'Requisitos' })
    expect(within(reqs).getByRole('img', { name: 'Força' })).toBeInTheDocument()
    expect(within(reqs).getByText('× 2')).toBeInTheDocument()
    expect(
      within(reqs).getByRole('img', { name: '1 símbolo qualquer' }),
    ).toBeInTheDocument()
    expect(within(reqs).getByText('Pague 5 de ouro.')).toBeInTheDocument()
  })

  it('REQ-245: evento sem regras executáveis mostra os requisitos em texto', () => {
    renderWithClient(<RandomEventFace card={traveler} view="edit" />)
    const reqs = screen.getByRole('list', { name: 'Requisitos' })
    expect(
      within(reqs).getByText('Possuir uma Poção de Cura.'),
    ).toBeInTheDocument()
  })

  it('REQ-245: no Editor, a arte abre o rascunho pelo ID sem acionar o evento', async () => {
    server.use(
      http.get('*/lab/content/cards/fixture.plow-horse', () =>
        HttpResponse.json({
          status: 'draft',
          card: {
            ...plowHorseFixture,
            name: 'Cavalo jovem',
            imageUrl: '/horse.png',
          },
        }),
      ),
    )
    const selectEvent = vi.fn()
    const { container } = renderWithClient(
      <EditorRewards.Provider value={true}>
        <div onClick={selectEvent}>
          <FramedCard card={executable} />
        </div>
      </EditorRewards.Provider>,
    )
    expect(await screen.findByText('Cavalo jovem')).toBeInTheDocument()
    expect(container.querySelector('.event-reward__art')).toHaveAttribute(
      'src',
      '/horse.png',
    )
    fireEvent.click(container.querySelector('.event-reward__art')!)
    const dialog = screen.getByRole('dialog', {
      name: 'Informações: Cavalo jovem',
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    expect(dialog).not.toBeInTheDocument()
    expect(selectEvent).not.toHaveBeenCalled()
  })

  it('REQ-245: fileira de passos acessível pelo teclado nos dois desfechos', () => {
    renderWithClient(
      <FramedCard
        card={{ ...executable, badOutcome: executable.goodOutcome }}
      />,
    )
    for (const title of ['Coisa boa', 'Coisa ruim']) {
      expect(
        screen.getByRole('list', { name: 'Recompensas: ' + title }),
      ).toHaveAttribute('tabindex', '0')
    }
  })

  it('REQ-245: recompensas como ícone com o nome abaixo', async () => {
    renderWithClient(<RandomEventFace card={executable} view="edit" />)
    const good = screen.getByRole('group', { name: 'Coisa boa' })
    expect(await within(good).findByText('Cavalo de Arado')).toBeInTheDocument()
    expect(within(good).getByText('2 recompensas')).toBeInTheDocument()
    expect(within(good).queryByRole('button')).toBeNull()
  })

  it('REQ-245: "Sem fuga" no lugar do limiar quando noEscape', () => {
    renderWithClient(
      <RandomEventFace card={{ ...traveler, noEscape: true }} view="edit" />,
    )
    expect(screen.getByText('Sem fuga')).toBeInTheDocument()
  })

  it.each(['Perca 6 de vida.', 'A prensa emperrou.'])(
    'REQ-245: mostra o efeito uma vez com a descrição "%s"',
    (text) => {
      const badOutcome = {
        text,
        steps: [
          {
            type: 'effect',
            effect: {
              text: 'Perca 6 de vida.',
              mark: null,
              duration: { kind: 'immediate' },
              activation: [{ kind: 'loseLife', amount: 6 }],
            },
          },
        ],
      } satisfies RandomEventCardData['badOutcome']
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const bad = within(screen.getByRole('group', { name: 'Coisa ruim' }))
      expect(bad.getByText(text)).toBeInTheDocument()
      expect(bad.getByText('Perca 6 de vida.')).toBeInTheDocument()
    },
  )

  it('REQ-245: visão de edição mostra os dois desfechos', () => {
    renderWithClient(<RandomEventFace card={traveler} view="edit" />)
    expect(screen.getByRole('group', { name: 'Coisa boa' })).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: 'Coisa ruim' }),
    ).toBeInTheDocument()
  })

  it('REQ-245: in-game sem resultado mostra ambientação e requisitos, sem desfechos', () => {
    renderWithClient(<RandomEventFace card={traveler} view="inGame" />)
    expect(
      screen.getByText('Um estranho jaz à beira da trilha.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Requisitos' })).toBeInTheDocument()
    expect(screen.queryByText('Coisa boa')).toBeNull()
    expect(screen.queryByText('Coisa ruim')).toBeNull()
  })

  it('REQ-245: in-game com êxito mostra só a coisa boa', () => {
    renderWithClient(
      <RandomEventFace card={traveler} view="inGame" resolution="success" />,
    )
    expect(
      screen.getByText('O viajante agradece e revela um atalho.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Coisa ruim')).toBeNull()
  })

  it('REQ-245: in-game com revés mostra só a coisa ruim', () => {
    renderWithClient(
      <RandomEventFace card={traveler} view="inGame" resolution="setback" />,
    )
    expect(
      screen.getByText('Era uma emboscada; o grupo perde suprimentos.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Coisa boa')).toBeNull()
  })

  it('REQ-245: in-game com fuga bem-sucedida não mostra desfecho', () => {
    renderWithClient(
      <RandomEventFace card={traveler} view="inGame" resolution="escaped" />,
    )
    expect(screen.queryByText('Coisa boa')).toBeNull()
    expect(screen.queryByText('Coisa ruim')).toBeNull()
  })
})
