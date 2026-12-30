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

type Step = Extract<
  RandomEventCardData['goodOutcome'],
  { steps: unknown }
>['steps'][number]
type Activation = Extract<Step, { type: 'effect' }>['effect']['activation']
const effectOutcome = (text: string, activation: Activation) =>
  ({
    text: 'Descrição do desfecho.',
    steps: [
      {
        type: 'effect',
        effect: {
          text,
          mark: null,
          duration: { kind: 'immediate' },
          activation,
        },
      },
    ],
  }) satisfies RandomEventCardData['badOutcome']

describe('RandomEventFace', () => {
  it('REQ-245: na moldura, sem caixa de texto inferior e com os blocos na ordem do layout', () => {
    const { container } = renderWithClient(<FramedCard card={executable} />)
    expect(container.querySelector('.ma-lower-third')).toBeNull()
    const body = screen.getByRole('region', { name: 'Texto da carta' })
    const order = [
      'Uma carroça tombada bloqueia a estrada.',
      'Requisitos',
      'Limiar de fuga',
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

  it('REQ-306: na partida, a recompensa listada abre as informações com clique e o detalhe com o botão direito, sem acionar a carta de origem', async () => {
    const origin = vi.fn()
    renderWithClient(
      <div onClick={origin} onContextMenu={origin}>
        <RandomEventFace
          card={{
            ...executable,
            goodOutcome: {
              text: 'Um cavalo.',
              steps: [
                { type: 'grantReward', cardId: plowHorseFixture.id, copies: 1 },
              ],
            } as (typeof executable)['goodOutcome'],
          }}
          view="inGame"
          resolution="success"
        />
      </div>,
    )
    const thumb = await screen.findByRole('button', {
      name: 'Informações: Cavalo de Arado',
    })
    fireEvent.click(thumb)
    const info = screen.getByRole('dialog', { name: /^Informações: / })
    fireEvent.keyDown(info, { key: 'Escape' })
    expect(thumb).toHaveFocus()
    fireEvent.contextMenu(thumb)
    const detail = screen.getByRole('dialog', { name: /^Detalhe: / })
    fireEvent.contextMenu(detail)
    fireEvent.keyDown(detail, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(thumb).toHaveFocus()
    expect(origin).not.toHaveBeenCalled()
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
    expect(good).toHaveTextContent('2 do deck de recompensas')
    expect(
      within(good).getByRole('button', {
        name: 'Informações: Cavalo de Arado',
      }),
    ).toBeInTheDocument()
  })

  it('REQ-250: "Limiar de fuga" em destaque com tooltip', async () => {
    renderWithClient(<RandomEventFace card={executable} view="edit" />)
    const term = screen.getByText('Limiar de fuga')
    expect(term).toHaveClass('term')
    expect(term.parentElement).toHaveTextContent(/^Limiar de fuga: 12$/)
    fireEvent.mouseEnter(term)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Valor que o total da rolagem de fuga precisa superar para escapar do evento.',
    )
  })

  it('REQ-245: "Sem fuga" no lugar do limiar quando noEscape', () => {
    renderWithClient(
      <RandomEventFace card={{ ...traveler, noEscape: true }} view="edit" />,
    )
    expect(screen.getByText('Sem fuga')).toBeInTheDocument()
    expect(screen.getByText('Sem fuga')).not.toHaveClass('term')
  })

  it.each(['Perca 6 de dano.', 'A prensa emperrou.'])(
    'REQ-245: efeito sem ícone aparece uma vez em texto, com a descrição "%s"',
    (text) => {
      const badOutcome = {
        text,
        steps: [
          {
            type: 'effect',
            effect: {
              text: 'Perca 6 de dano.',
              mark: null,
              duration: { kind: 'immediate' },
              activation: [{ kind: 'effectDamage', amount: 6 }],
            },
          },
        ],
      } satisfies RandomEventCardData['badOutcome']
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const bad = within(screen.getByRole('group', { name: 'Coisa ruim' }))
      expect(bad.getByText(text)).toBeInTheDocument()
      expect(bad.getByText('Perca 6 de dano.')).toBeInTheDocument()
    },
  )

  describe('REQ-260: legibilidade dos desfechos', () => {
    it('REQ-260: drawRewards mostra "N do deck de recompensas" com o termo e o tooltip', async () => {
      renderWithClient(<RandomEventFace card={executable} view="edit" />)
      const good = screen.getByRole('group', { name: 'Coisa boa' })
      expect(good).toHaveTextContent('2 do deck de recompensas')
      const term = within(good).getByText('deck de recompensas')
      expect(term).toHaveClass('term')
      fireEvent.mouseEnter(term)
      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        'Deck da zona com as cartas de recompensa. Cada tipo de zona tem o seu, e os efeitos compram dele.',
      )
    })

    it('REQ-260: com 1 carta o rótulo é "1 do deck de recompensas"', () => {
      const goodOutcome = {
        text: 'Uma.',
        steps: [{ type: 'drawRewards' as const, count: 1 }],
      }
      renderWithClient(
        <RandomEventFace card={{ ...executable, goodOutcome }} view="edit" />,
      )
      expect(
        screen.getByRole('group', { name: 'Coisa boa' }),
      ).toHaveTextContent('1 do deck de recompensas')
    })

    it('REQ-260: a perda da montaria tem a seta vermelha para baixo', () => {
      const badOutcome = effectOutcome('Perca a montaria.', [
        { kind: 'loseMount' },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const icon = screen.getByRole('img', { name: 'Montaria' })
      expect(icon.querySelector('.resource-icon__trend')).toHaveAttribute(
        'src',
        expect.stringContaining('negative'),
      )
    })

    it('REQ-260: comprar cartas usa o ícone do baralho de atributos com +N', () => {
      const goodOutcome = effectOutcome('Compre 1 carta.', [
        { kind: 'drawCards', count: 1 },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, goodOutcome }} view="edit" />,
      )
      const icon = screen.getByRole('img', { name: 'Baralho de atributos: +1' })
      expect(icon.querySelector('.resource-icon__glyph')).toHaveAttribute(
        'src',
        expect.stringContaining('attribute-deck'),
      )
    })
  })

  describe('REQ-247: ícones nos efeitos', () => {
    it('mostra um ícone com rótulo e seta, sem o texto do efeito', () => {
      const badOutcome = effectOutcome('Perca 6 de vida.', [
        { kind: 'loseLife', amount: 6 },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const bad = within(screen.getByRole('group', { name: 'Coisa ruim' }))
      const icon = bad.getByRole('img', { name: 'Vida: −6' })
      expect(icon).toHaveTextContent('−6')
      expect(icon.querySelector('.resource-icon__trend')).not.toBeNull()
      expect(bad.queryByText('Perca 6 de vida.')).toBeNull()
    })

    it('o ícone aparece mesmo quando o texto do efeito repete a descrição', () => {
      const badOutcome = {
        ...effectOutcome('Perca 6 de vida.', [{ kind: 'loseLife', amount: 6 }]),
        text: 'Perca 6 de vida.',
      }
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const bad = within(screen.getByRole('group', { name: 'Coisa ruim' }))
      expect(bad.getByRole('img', { name: 'Vida: −6' })).toBeInTheDocument()
      expect(bad.getAllByText('Perca 6 de vida.')).toHaveLength(1)
    })

    it('o tooltip mostra o texto do efeito, com cursor ou foco', () => {
      const goodOutcome = effectOutcome('Ganhe 5 de ouro.', [
        { kind: 'gainGold', amount: 5 },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, goodOutcome }} view="edit" />,
      )
      const icon = screen.getByRole('img', { name: 'Ouro: +5' })
      fireEvent.mouseEnter(icon)
      expect(screen.getByRole('tooltip')).toHaveTextContent('Ganhe 5 de ouro.')
      fireEvent.mouseLeave(icon)
      fireEvent.focus(icon)
      expect(screen.getByRole('tooltip')).toHaveTextContent('Ganhe 5 de ouro.')
    })

    it('sem rótulo, o nome acessível é só o nome e não há seta', () => {
      const goodOutcome = effectOutcome('Conserte o equipamento.', [
        { kind: 'repairEquipment', target: 'self' },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, goodOutcome }} view="edit" />,
      )
      const icon = screen.getByRole('img', { name: 'Equipamento' })
      expect(icon.querySelector('.resource-icon__trend')).toBeNull()
    })

    it('uma ação por ícone, e o modificador usa o ícone do modificador', () => {
      const goodOutcome = effectOutcome('Tudo ao mesmo tempo.', [
        { kind: 'gainGold', amount: 5 },
        {
          kind: 'modifierFlat',
          changes: [{ modifier: 'attack', amount: 2 }],
        },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, goodOutcome }} view="edit" />,
      )
      const good = within(screen.getByRole('group', { name: 'Coisa boa' }))
      expect(good.getByRole('img', { name: 'Ouro: +5' })).toBeInTheDocument()
      expect(good.getByRole('img', { name: 'Ataque: +2' })).toBeInTheDocument()
    })

    it('com uma ação fora da tabela, o efeito inteiro fica em texto', () => {
      const badOutcome = effectOutcome('Perca 5 de ouro e sofra 3 de dano.', [
        { kind: 'loseGold', amount: 5 },
        { kind: 'effectDamage', amount: 3 },
      ])
      renderWithClient(
        <RandomEventFace card={{ ...executable, badOutcome }} view="edit" />,
      )
      const bad = within(screen.getByRole('group', { name: 'Coisa ruim' }))
      expect(
        bad.getByText('Perca 5 de ouro e sofra 3 de dano.'),
      ).toBeInTheDocument()
      expect(bad.queryByRole('img', { name: /Ouro/ })).toBeNull()
    })
  })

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
