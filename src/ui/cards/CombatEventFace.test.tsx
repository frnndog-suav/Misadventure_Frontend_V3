import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { CombatEventCard as CombatEventCardData } from '../../api/catalog'
import { howlingWolvesFixture } from '../../mocks/catalogFixtures'
import { CombatEventFace } from './CombatEventFace'
import { FramedCard } from './FramedCard'

const wolves = howlingWolvesFixture
const [wolf] = wolves.enemies
if (wolf === undefined) throw new Error('fixture')

const witch: CombatEventCardData = {
  ...wolves,
  flavorText: 'O alpendre dobra os joelhos.',
  noEscape: false,
  escapeThreshold: 12,
  enemies: [
    wolf,
    {
      ...wolf,
      name: 'Bruxa do Mangue',
      vigor: 4,
      abilities: [{ name: 'Caldo Amargo', text: 'Envenena um alvo.' }],
    },
  ],
  goodOutcome: {
    text: 'Compre 2 recompensas da zona.',
    steps: [{ type: 'drawRewards', count: 2 }],
  },
}

function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

function expectInOrder(nodes: HTMLElement[]) {
  for (let i = 1; i < nodes.length; i++)
    expect(
      nodes[i - 1].compareDocumentPosition(nodes[i]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
}

describe('CombatEventFace', () => {
  it('REQ-252: na moldura, sem caixa de texto nem faixa rolante, com os blocos na ordem do layout', () => {
    const { container } = renderWithClient(<FramedCard card={witch} />)
    expect(container.querySelector('.ma-lower-third')).toBeNull()
    expect(container.querySelector('.ma-modifiers-bar')).toBeNull()
    const body = screen.getByRole('region', { name: 'Texto da carta' })
    expectInOrder([
      within(body).getByText('O alpendre dobra os joelhos.'),
      within(body).getByRole('heading', { name: '#1 Lobo Cinzento' }),
      within(body).getByText('Limiar de fuga'),
      within(body).getByRole('group', { name: 'Coisa boa' }),
      within(body).getByRole('group', { name: 'Coisa ruim' }),
    ])
  })

  it('REQ-252: grade com os 7 modificadores, inclusive zero, e Vigor só quando não nulo', () => {
    // Um inimigo por vez (REQ-254): o lobo é o 1º, a bruxa o 2º.
    const { rerender } = renderWithClient(
      <CombatEventFace card={witch} view="edit" />,
    )
    const wolfGrid = screen.getByRole('list', { name: /^Modificadores:/ })
    expect(wolfGrid).toHaveAccessibleName('Modificadores: Lobo Cinzento')
    const names = [
      'Ataque: 2',
      'Defesa: 1',
      'Precisão: 2',
      'Esquiva: 2',
      'Celeridade: 3',
      'Perfuração: 0',
      'Reflexão: 0',
    ]
    expectInOrder(
      names.map((name) => within(wolfGrid).getByRole('img', { name })),
    )
    expect(within(wolfGrid).queryByText('Vigor')).toBeNull()
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <CombatEventFace card={witch} view="edit" enemyIndex={1} />
      </QueryClientProvider>,
    )
    const witchGrid = screen.getByRole('list', {
      name: 'Modificadores: Bruxa do Mangue',
    })
    expect(within(witchGrid).getByText('Vigor')).toBeInTheDocument()
    expect(within(witchGrid).getByText('4')).toBeInTheDocument()
  })

  it('REQ-252: habilidades do inimigo no bloco dele', () => {
    renderWithClient(
      <CombatEventFace card={witch} view="edit" enemyIndex={1} />,
    )
    const block = screen.getByRole('group', {
      name: 'Inimigo 2 de 2: Bruxa do Mangue',
    })
    expect(within(block).getByText('Caldo Amargo')).toBeInTheDocument()
  })

  it('REQ-252: desfechos com o visual do evento aleatório e passos com ícones', () => {
    renderWithClient(<CombatEventFace card={witch} view="edit" />)
    const good = screen.getByRole('group', { name: 'Coisa boa' })
    expect(good).toHaveClass('event-outcome--good')
    expect(good).toHaveTextContent('2 do deck de recompensas')
    expect(screen.getByRole('group', { name: 'Coisa ruim' })).toHaveClass(
      'event-outcome--bad',
    )
  })

  it('REQ-252: "Sem fuga" no lugar do limiar', () => {
    renderWithClient(
      <CombatEventFace card={{ ...witch, noEscape: true }} view="edit" />,
    )
    expect(screen.getByText('Sem fuga')).toBeInTheDocument()
    expect(screen.queryByText('Limiar de fuga')).toBeNull()
  })

  it.each([
    [undefined, false, false],
    ['escaped', false, false],
    ['victory', true, false],
    ['defeat', false, true],
  ] as const)(
    'REQ-252: in-game com resultado %s mostra só o desfecho correspondente',
    (resolution, good, bad) => {
      renderWithClient(
        <CombatEventFace card={witch} view="inGame" resolution={resolution} />,
      )
      expect(screen.queryByRole('group', { name: 'Coisa boa' }) !== null).toBe(
        good,
      )
      expect(screen.queryByRole('group', { name: 'Coisa ruim' }) !== null).toBe(
        bad,
      )
    },
  )
})

describe('REQ-338: inimigo na carta durante a partida', () => {
  const hidden = 'Outras informações deste inimigo estão ocultas.'

  it('REQ-338: na partida, só o nome e os ícones; o resto fica oculto e isso é dito', () => {
    renderWithClient(
      <CombatEventFace
        card={witch}
        view="inGame"
        enemyIndex={1}
        enemyIcons={[
          { enemy: 'Lobo', icons: [] },
          { enemy: 'Bruxa do Mangue', icons: [] },
        ]}
      />,
    )
    const block = screen.getByRole('group', { name: /Bruxa do Mangue/ })
    expect(
      within(block).getByRole('list', { name: 'Inimigo: Bruxa do Mangue' }),
    ).toBeInTheDocument()
    expect(within(block).getByText(hidden)).toBeInTheDocument()
    expect(
      within(block).queryByRole('list', { name: /Modificadores/ }),
    ).toBeNull()
    expect(block).not.toHaveTextContent('Vigor')
    expect(block).not.toHaveTextContent('Caldo Amargo')
  })

  it('REQ-338: no Editor tudo continua visível', () => {
    renderWithClient(
      <CombatEventFace card={witch} view="edit" enemyIndex={1} />,
    )
    expect(screen.queryByText(hidden)).toBeNull()
    expect(screen.getByText('Caldo Amargo')).toBeInTheDocument()
  })

  it('REQ-338: o nome que não cabe desliza com o ponteiro e com o foco', () => {
    renderWithClient(<CombatEventFace card={wolves} view="inGame" />)
    const viewport = screen
      .getByRole('heading', { name: /Lobo Cinzento/ })
      .closest<HTMLElement>('.ma-marquee')!
    Object.defineProperty(viewport.firstElementChild!, 'scrollWidth', {
      value: 900,
    })
    fireEvent.focus(viewport)
    expect(viewport).toHaveClass('is-sliding')
    fireEvent.blur(viewport)
    expect(viewport).not.toHaveClass('is-sliding')
    fireEvent.pointerEnter(viewport)
    expect(viewport).toHaveClass('is-sliding')
  })
})

describe('REQ-262: índice dos inimigos na face', () => {
  it('REQ-262: com mais de um inimigo, o nome vem com "#n"; com um, sem índice', () => {
    const { rerender } = renderWithClient(
      <CombatEventFace card={witch} view="edit" enemyIndex={1} />,
    )
    expect(
      screen.getByRole('heading', { name: '#2 Bruxa do Mangue' }),
    ).toBeInTheDocument()
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <CombatEventFace card={howlingWolvesFixture} view="edit" />
      </QueryClientProvider>,
    )
    expect(
      screen.getByRole('heading', { name: '#1 Lobo Cinzento' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-255: desfecho vazio não aparece', () => {
  const none = { text: '', steps: [] }
  const noBad: CombatEventCardData = { ...witch, badOutcome: none }
  const noGood: CombatEventCardData = { ...witch, goodOutcome: none }

  it('REQ-255: na edição, o bloco vazio some e o outro continua', () => {
    renderWithClient(<CombatEventFace card={noBad} view="edit" />)
    expect(screen.getByRole('group', { name: 'Coisa boa' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
  })

  it('REQ-255: desfecho só com texto em branco (sem steps) também some', () => {
    renderWithClient(
      <CombatEventFace
        card={{ ...witch, badOutcome: { text: '' } }}
        view="edit"
      />,
    )
    expect(screen.queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
  })

  it('REQ-255: in-game, derrota sem coisa ruim não mostra bloco', () => {
    renderWithClient(
      <CombatEventFace card={noBad} view="inGame" resolution="defeat" />,
    )
    expect(screen.queryByRole('group', { name: 'Coisa boa' })).toBeNull()
    expect(screen.queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
  })

  it('REQ-255: in-game, vitória sem coisa boa não mostra bloco', () => {
    renderWithClient(
      <CombatEventFace card={noGood} view="inGame" resolution="victory" />,
    )
    expect(screen.queryByRole('group', { name: 'Coisa boa' })).toBeNull()
  })

  it('REQ-255: in-game, vitória com coisa boa preenchida segue mostrando só ela', () => {
    renderWithClient(
      <CombatEventFace card={noBad} view="inGame" resolution="victory" />,
    )
    expect(screen.getByRole('group', { name: 'Coisa boa' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Coisa ruim' })).toBeNull()
  })
})
