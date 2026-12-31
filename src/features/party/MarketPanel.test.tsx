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
import App from '../../App'
import { MarketResult } from './MarketPanel'
import type { Card } from '../../api/catalog'
import type { MarketVisitResult } from '../../api/market'
import { healingPotionFixture } from '../../mocks/catalogFixtures'
import { circulationMarket } from '../../mocks/collectionCirculationFixtures'
import { handlers } from '../../mocks/handlers'
import {
  partyMarketGoldLostFixture,
  partyMarketArrowsFixture,
  marketRefusalFixture,
} from '../../mocks/marketFixtures'
import { partyInSessionFixture } from '../../mocks/partyFixtures'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  server.events.removeAllListeners()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

const [base] = partyInSessionFixture.members
const market = base.player.market!

function renderParty(partyId = partyInSessionFixture.id) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/grupo/${partyId}`]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function sessionWith(player: Partial<typeof base.player>): void {
  server.use(
    http.post('*/parties/:partyId/session', () =>
      HttpResponse.json({
        ...partyInSessionFixture,
        members: [{ ...base, player: { ...base.player, ...player } }],
      }),
    ),
  )
}

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(): Promise<HTMLElement> {
  const map = await screen.findByRole('region', { name: 'Mapa' })
  fireEvent.click(within(map).getByRole('button', { current: 'location' }))
  const dialogs = await screen.findAllByRole('dialog')
  return dialogs[dialogs.length - 1]
}
const here = () => {
  const dialogs = screen.getAllByRole('dialog')
  return dialogs[dialogs.length - 1]
}
const turnRegion = () => screen.getByRole('region', { name: 'A vez' })
const marketButton = () =>
  screen.queryByRole('button', { name: 'Ir ao Mercado' })
const section = () => screen.getByRole('region', { name: 'Mercado' })
/** Escolhe a aba do grupo (REQ-359) e devolve a lista dele. */
const group = (name: string) => {
  fireEvent.click(within(section()).getByRole('tab', { name }))
  return within(section()).getByRole('list', { name })
}
const backToMap = () => screen.getByRole('button', { name: 'Voltar ao mapa' })
const entry = (list: string, text: RegExp | string) =>
  within(group(list)).getByText(text).closest('li')!
/** O texto do cartão, depois da arte (REQ-359). */
const offerText = (li: HTMLElement) =>
  li.querySelector(':scope > span:not(.offer-art)')?.textContent
const opTexts = () =>
  within(within(section()).getByRole('list', { name: 'Operações' }))
    .queryAllByRole('listitem')
    .map((li) => li.firstChild?.textContent)
const inSection = (name: string) =>
  within(section()).getByRole('button', { name })

async function openSection(partyId?: string): Promise<void> {
  renderParty(partyId)
  await screen.findByRole('region', { name: 'A vez' })
  await waitFor(() =>
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(''),
  )
  await openHere()
  fireEvent.click(marketButton()!)
  await screen.findByRole('region', { name: 'Mercado' })
}

function addTo(list: string, text: RegExp | string, quantity?: string): void {
  const li = entry(list, text)
  if (quantity !== undefined)
    fireEvent.change(within(li).getByRole('spinbutton'), {
      target: { value: quantity },
    })
  fireEvent.click(within(li).getByRole('button', { name: 'Acrescentar' }))
}

describe('REQ-73: Ir ao Mercado, o que o mercado oferece', () => {
  it('REQ-73: com visitMarket, "Ir ao Mercado" fica no popover da zona (REQ-139), depois de "Usar cofre"', async () => {
    renderParty()
    await openHere()
    const vault = within(here()).getByRole('button', {
      name: 'Usar cofre',
    })
    expect(
      vault.compareDocumentPosition(marketButton()!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('REQ-73: sem visitMarket não há botão', async () => {
    sessionWith({
      availableActions: base.player.availableActions.filter(
        (a) => a !== 'visitMarket',
      ),
    })
    renderParty()
    await openHere()
    expect(marketButton()).toBeNull()
  })

  it('REQ-73: abre a seção abaixo de "A vez", desabilita o botão e mostra ouro e fator', async () => {
    await openSection()
    // REQ-359: tela cheia, por cima da partida.
    expect(screen.getByRole('dialog', { name: 'Mercado' })).toContainElement(
      section(),
    )
    expect(section()).toHaveTextContent('Nada é gasto até você confirmar.')

    expect(section()).toHaveTextContent(
      `Ouro na bolsa ${base.player.gold} (capacidade ${base.player.purseCapacity})`,
    )
    expect(section()).toHaveTextContent('Fator do mercado 115%')
    expect(section()).toHaveTextContent('Nenhuma operação.')
    expect(inSection('Confirmar (1 ponto de ação)')).toBeDisabled()
    await openHere()
    expect(marketButton()).toBeDisabled()
  })

  it('REQ-73: os grupos vêm na ordem Estoque, Boosters, Singles, Vender, Serviços', async () => {
    await openSection()
    const tabs = within(section()).getAllByRole('tab')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Estoque',
      'Boosters',
      'Singles',
      'Vender',
      'Serviços',
    ])
  })

  it('REQ-73: estoque e boosters mostram nome, preço e unidades por compra', async () => {
    await openSection()
    expect(
      within(group('Estoque')).getAllByRole('listitem').map(offerText),
    ).toEqual([
      'Poção de Cura — 7 de ouro',
      'Flechas (10 unidades) — 4 de ouro',
      'Vara de Pesca — 23 de ouro',
    ])
    expect(
      within(group('Boosters')).getAllByRole('listitem').map(offerText),
    ).toEqual(['Booster de Teste — 30 de ouro'])
  })

  it('REQ-359: trocar de aba, com clique ou setas, não perde a lista nem a quantidade digitada', async () => {
    await openSection()
    addTo('Estoque', /^Flechas/, '2')
    const tablist = within(section()).getByRole('tablist')
    fireEvent.keyDown(tablist, { key: 'ArrowRight' })
    expect(
      within(section()).getByRole('tab', { selected: true }),
    ).toHaveTextContent('Boosters')
    expect(within(section()).getByRole('tab', { selected: true })).toHaveFocus()
    expect(
      within(section()).queryByRole('list', { name: 'Estoque' }),
    ).toBeNull()
    expect(opTexts()).toEqual(['1. Comprar 2× Flechas'])
    expect(
      within(entry('Estoque', /^Flechas/)).getByLabelText('Compras de Flechas'),
    ).toHaveValue(2)
  })

  it('REQ-73: "Acrescentar" no estoque e no booster monta a descrição da operação', async () => {
    await openSection()
    addTo('Estoque', /^Flechas/, '2')
    addTo('Boosters', /^Booster de Teste/)
    expect(opTexts()).toEqual([
      '1. Comprar 2× Flechas',
      '2. Comprar 1× Booster de Teste',
    ])
    expect(
      within(entry('Estoque', /^Flechas/)).getByLabelText('Compras de Flechas'),
    ).toBeInTheDocument()
    expect(
      within(entry('Boosters', /^Booster de Teste/)).getByLabelText(
        'Boosters de Booster de Teste',
      ),
    ).toBeInTheDocument()
  })

  it('REQ-73: campo vazio ou inválido não acrescenta e mostra o erro ligado por aria-describedby', async () => {
    await openSection()
    for (const value of ['', '0', '1.5']) {
      addTo('Estoque', /^Flechas/, value)
      expect(opTexts()).toEqual([])
      const field = within(entry('Estoque', /^Flechas/)).getByRole('spinbutton')
      const message = within(entry('Estoque', /^Flechas/)).getByText(
        'Use um número inteiro a partir de 1.',
      )
      expect(field).toHaveAttribute('aria-describedby', message.id)
    }
  })

  it('REQ-73: singles mostram destino, slot vazio sem botão e um slot só uma vez no lote', async () => {
    await openSection()
    expect(
      within(group('Singles')).getAllByRole('listitem').map(offerText),
    ).toEqual([
      'Slot 1: Força — 6 de ouro (vai para a pasta de TCG)',
      'Slot 2: Espada Curta — 7 de ouro (vai para o inventário)',
      'Slot 3: Minério de Ferro — 6 de ouro (vai para o inventário)',
      'Slot 4: vazio',
    ])
    const slot4 = within(group('Singles')).getAllByRole('listitem')[3]!
    expect(
      within(group('Singles')).getByRole('article', {
        name: 'Atributo Básico',
      }),
    ).toHaveTextContent(/^Atributo Básico$/)
    expect(within(slot4).queryByRole('button')).toBeNull()
    const buy = within(group('Singles')).getByRole('button', {
      name: 'Comprar Espada Curta',
    })
    fireEvent.click(buy)
    expect(opTexts()).toEqual(['1. Comprar Espada Curta (slot 2)'])
    expect(buy).toBeDisabled()
  })

  it('REQ-73: sem vitrine não há grupo "Singles"', async () => {
    sessionWith({ market: { ...market, showcase: null } })
    await openSection()
    expect(
      within(section()).queryByRole('heading', { name: 'Singles' }),
    ).toBeNull()
  })

  it('REQ-73: "Vender" sem ofertas mostra "Nada para vender."; serviços listam rótulo, preço e capacidade', async () => {
    await openSection()
    expect(section()).toHaveTextContent('Nada para vender.')
    expect(
      within(group('Serviços')).getAllByRole('listitem').map(offerText),
    ).toEqual([
      'Expansão do cofre — 50 de ouro (capacidade passa a 35)',
      'Slot de deck — 100 de ouro (capacidade passa a 11)',
      'Expansão da pasta de TCG — 60 de ouro (capacidade passa a 40)',
      'Expansão da bolsa — 150 de ouro (capacidade passa a 600)',
      'Expansão do ouro do cofre — 500 de ouro (capacidade passa a 4000)',
    ])
    fireEvent.click(
      within(group('Serviços')).getByRole('button', {
        name: 'Comprar Expansão da bolsa',
      }),
    )
    expect(opTexts()).toEqual(['1. Comprar Expansão da bolsa'])
  })

  it('REQ-73: ofertas de venda mostram origem, unidades, preço por unidade ou lote', async () => {
    sessionWith({
      market: {
        ...market,
        sellOffers: [
          {
            source: 'inventory',
            cardId: 'fixture.arrows',
            owned: 20,
            lotSize: 10,
            price: 1,
          },
          {
            source: 'tcgFolder',
            cardId: 'fixture.strength-basic',
            owned: 3,
            lotSize: 1,
            price: 2,
          },
        ],
      },
    })
    await openSection()
    expect(
      within(group('Vender')).getAllByRole('listitem').map(offerText),
    ).toEqual([
      'Flechas (Inventário, 20 unidades) — 1 de ouro por lote de 10',
      'Força (Pasta de TCG, 3 unidades) — 2 de ouro por unidade',
    ])
    const arrows = within(group('Vender')).getAllByRole('listitem')[0]!
    expect(within(arrows).getByLabelText('Unidades de Flechas')).toHaveValue(10)
    fireEvent.click(within(arrows).getByRole('button', { name: 'Acrescentar' }))
    expect(opTexts()).toEqual(['1. Vender 10× Flechas'])
  })

  it('REQ-73: com player.market null mostra o erro de servidor e nenhum grupo', async () => {
    sessionWith({ market: null })
    await openSection()
    expect(section()).toHaveTextContent(
      'Servidor indisponível. Tente novamente.',
    )
    expect(
      within(section()).queryByRole('heading', { name: 'Estoque' }),
    ).toBeNull()
  })
})

describe('REQ-74: Ir ao Mercado, lote, confirmação e resultado', () => {
  it('REQ-74: "Total previsto" soma pagar e receber dos preços exibidos', async () => {
    sessionWith({
      market: {
        ...market,
        sellOffers: [
          {
            source: 'inventory',
            cardId: 'fixture.arrows',
            owned: 20,
            lotSize: 10,
            price: 1,
          },
        ],
      },
    })
    await openSection()
    expect(section()).toHaveTextContent(
      'Total previsto: 0 de ouro a pagar, 0 de ouro a receber',
    )
    addTo('Estoque', /^Flechas/, '2') // 8
    addTo('Boosters', /^Booster de Teste/) // 30
    fireEvent.click(
      within(group('Singles')).getByRole('button', { name: 'Comprar Força' }),
    ) // 6
    fireEvent.click(
      within(group('Serviços')).getByRole('button', {
        name: 'Comprar Expansão do cofre',
      }),
    ) // 50
    addTo('Vender', /^Flechas/, '20') // 2
    expect(section()).toHaveTextContent(
      'Total previsto: 94 de ouro a pagar, 2 de ouro a receber',
    )
  })

  it('REQ-74: Remover, Subir e Descer reordenam a lista como no REQ-52', async () => {
    await openSection()
    addTo('Estoque', /^Poção/)
    addTo('Estoque', /^Flechas/)
    addTo('Boosters', /^Booster de Teste/)
    const items = () =>
      within(
        within(section()).getByRole('list', { name: 'Operações' }),
      ).getAllByRole('listitem')
    expect(
      within(items()[0]!).getByRole('button', { name: 'Subir' }),
    ).toBeDisabled()
    fireEvent.click(within(items()[2]!).getByRole('button', { name: 'Subir' }))
    expect(opTexts()).toEqual([
      '1. Comprar 1× Poção de Cura',
      '2. Comprar 1× Booster de Teste',
      '3. Comprar 1× Flechas',
    ])
    fireEvent.click(
      within(items()[0]!).getByRole('button', { name: 'Remover' }),
    )
    expect(opTexts()).toEqual([
      '1. Comprar 1× Booster de Teste',
      '2. Comprar 1× Flechas',
    ])
  })

  it('REQ-74: Confirmar envia visitMarket na ordem, fecha a seção e mostra o status e o resultado', async () => {
    let sent: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(partyMarketArrowsFixture)
      }),
    )
    await openSection()
    addTo('Estoque', /^Flechas/, '2')
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mercado' })).toBeNull(),
    )
    expect(sent).toEqual({
      type: 'visitMarket',
      operations: [
        { operation: 'buyStock', cardId: 'fixture.arrows', quantity: 2 },
      ],
    })
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      'Mercado: 1 operação feita.',
    )
    const results = screen.getByRole('list', { name: 'Resultado do mercado' })
    expect(
      within(results)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Comprou 20× Flechas por 8 de ouro'])
  })

  it('REQ-74: resultado com venda e ouro perdido mostra "{n} de ouro perdidos: a bolsa estava cheia."', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(partyMarketGoldLostFixture),
      ),
    )
    await openSection()
    addTo('Estoque', /^Poção/)
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    const results = await screen.findByRole('list', {
      name: 'Resultado do mercado',
    })
    expect(results).toHaveTextContent('Vendeu 1× Moeda da Sorte por 25 de ouro')
    expect(
      screen.getByText('15 de ouro perdidos: a bolsa estava cheia.'),
    ).toBeVisible()
  })

  it('REQ-74: os botões ficam desabilitados enquanto o pedido está em curso', async () => {
    let release: () => void = () => undefined
    server.use(
      http.post('*/parties/:partyId/actions', async () => {
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return HttpResponse.json(partyMarketArrowsFixture)
      }),
    )
    await openSection()
    addTo('Estoque', /^Flechas/)
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() => expect(backToMap()).toBeDisabled())
    expect(inSection('Confirmar (1 ponto de ação)')).toBeDisabled()
    expect(
      within(entry('Estoque', /^Flechas/)).getByRole('button', {
        name: 'Acrescentar',
      }),
    ).toBeDisabled()
    expect(
      within(turnRegion()).getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeDisabled()
    release()
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mercado' })).toBeNull(),
    )
  })

  it('REQ-74: "Cancelar" fecha a seção sem enviar', async () => {
    let calls = 0
    server.use(
      http.post('*/parties/:partyId/actions', () => {
        calls += 1
        return HttpResponse.json(partyMarketArrowsFixture)
      }),
    )
    await openSection()
    addTo('Estoque', /^Flechas/)
    fireEvent.click(backToMap())
    expect(screen.queryByRole('region', { name: 'Mercado' })).toBeNull()
    expect(calls).toBe(0)
    await openHere()
    expect(marketButton()).toBeEnabled()
  })

  const refusals: [string, string, string][] = [
    [
      'notInMarketStock',
      'Flechas',
      'Flechas não está no estoque deste mercado.',
    ],
    ['notMarketBooster', 'Flechas', 'Flechas não está à venda neste mercado.'],
    ['singlesUnavailable', 'Flechas', 'Este mercado não vende singles.'],
    ['showcaseSlotNotFound', 'Flechas', 'Esse slot não existe na vitrine.'],
    ['showcaseSlotEmpty', 'Flechas', 'Esse slot da vitrine está vazio.'],
    ['notLotMultiple', 'Flechas', 'Flechas só é vendido em lotes inteiros.'],
    ['notEnoughGold', 'Flechas', 'Não há ouro suficiente na bolsa.'],
    ['inventoryFull', 'Flechas', 'Não há espaço no inventário.'],
    ['tcgFolderFull', 'Flechas', 'Não há espaço na pasta de TCG.'],
    [
      'notInInventory',
      'Flechas',
      'Flechas não está no inventário nessa quantidade.',
    ],
    [
      'notInTcgFolder',
      'Flechas',
      'Não há essas cópias de Flechas na pasta de TCG.',
    ],
  ]
  it.each(refusals)(
    'REQ-74: 409 %s mantém a lista, marca a operação e mostra o texto',
    async (reason, _name, text) => {
      server.use(
        http.post('*/parties/:partyId/actions', () =>
          HttpResponse.json(
            marketRefusalFixture({
              reason,
              cardId: 'fixture.arrows',
              operationIndex: 1,
            }),
            { status: 409 },
          ),
        ),
      )
      await openSection()
      addTo('Estoque', /^Poção/)
      addTo('Estoque', /^Flechas/)
      fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
      await within(section()).findByText(
        `Esta ação não é permitida agora. ${text}`,
      )
      const items = within(
        within(section()).getByRole('list', { name: 'Operações' }),
      ).getAllByRole('listitem')
      expect(items).toHaveLength(2)
      expect(within(items[0]!).queryByText('Recusada')).toBeNull()
      expect(within(items[1]!).getByText('Recusada')).toBeVisible()
      expect(screen.getAllByRole('status')[0]).toHaveTextContent('')
    },
  )

  it('REQ-74: motivo desconhecido mostra só a message; editar a lista tira a marca', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          marketRefusalFixture({ reason: 'noActionPoints', operationIndex: 0 }),
          { status: 409 },
        ),
      ),
    )
    await openSection()
    addTo('Estoque', /^Flechas/)
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await within(section()).findByText('Esta ação não é permitida agora.')
    expect(within(section()).getByText('Recusada')).toBeVisible()
    addTo('Estoque', /^Poção/)
    expect(within(section()).queryByText('Recusada')).toBeNull()
    expect(
      within(section()).queryByText('Esta ação não é permitida agora.'),
    ).toBeNull()
  })

  it('REQ-74: falha de rede mostra o erro genérico na seção e mantém a lista', async () => {
    server.use(
      http.post('*/parties/:partyId/actions', () => HttpResponse.error()),
    )
    await openSection()
    addTo('Estoque', /^Flechas/)
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await within(section()).findByText(
      'Servidor indisponível. Tente novamente.',
    )
    expect(opTexts()).toEqual(['1. Comprar 1× Flechas'])
  })
})

describe('REQ-76: capacidades e expansões na tela do grupo', () => {
  /** A seção do membro fica na ficha (REQ-145), aberta pela lista do grupo. */
  const member = async () => {
    fireEvent.click(
      await screen.findByRole('button', { name: base.characterName }),
    )
    return screen.findByRole('region', { name: base.characterName })
  }

  it('REQ-76: sem expansões não mostra a linha "Expansões"', async () => {
    renderParty()
    expect(await member()).not.toHaveTextContent('Expansões:')
  })

  it('REQ-76: com alguma expansão > 0 mostra todas e as capacidades recebidas', async () => {
    sessionWith({
      purseCapacity: 600,
      expansions: {
        vaultSlots: 0,
        deckSlots: 1,
        tcgFolder: 0,
        purse: 2,
        vaultGold: 0,
      },
    })
    renderParty()
    const region = await member()
    expect(region).toHaveTextContent(
      'Expansões: cofre 0, slots de deck 1, pasta de TCG 0, bolsa 2, ouro do cofre 0',
    )
    expect(region).toHaveTextContent('Ouro 10 (bolsa para 600)')
  })
})

describe('REQ-79: venda por cópia de equipamento no Mercado', () => {
  it('REQ-79: oferta com equipmentState mostra o sufixo, não tem campo de unidades e envia quantity 1 com inventorySlotIndex', async () => {
    let sent: unknown
    sessionWith({
      market: {
        ...market,
        sellOffers: [
          {
            source: 'inventory',
            cardId: 'fixture.short-sword',
            owned: 1,
            lotSize: 1,
            price: 3,
            inventorySlotIndex: 1,
            equipmentState: {
              refinement: 3,
              enchantments: [],
              primaryModifierIndex: 0,
              realigned: false,
              repairMarks: 1,
              broken: false,
            },
          },
        ],
      },
    })
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(partyMarketArrowsFixture)
      }),
    )
    await openSection()
    const li = entry(
      'Vender',
      /^Espada Curta \+3, Reparado ×1, Principal: Ataque \(/,
    )
    expect(within(li).queryByRole('spinbutton')).toBeNull()
    fireEvent.click(within(li).getByRole('button', { name: 'Acrescentar' }))
    expect(opTexts()).toEqual([
      '1. Vender 1× Espada Curta +3, Reparado ×1, Principal: Ataque',
    ])
    expect(section()).toHaveTextContent(
      'Total previsto: 0 de ouro a pagar, 3 de ouro a receber',
    )
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() => expect(sent).toBeDefined())
    expect(sent).toEqual({
      type: 'visitMarket',
      operations: [
        {
          operation: 'sell',
          source: 'inventory',
          cardId: 'fixture.short-sword',
          quantity: 1,
          inventorySlotIndex: 1,
        },
      ],
    })
  })
})

describe('REQ-87: Estábulo no Ir ao Mercado', () => {
  const H = 'fixture.plow-horse'
  const WP = 'fixture.war-pony'
  const stableMarket = (
    currentMount: {
      cardId: string
      price: number
      sellable: boolean
    } | null,
  ) => ({
    ...market,
    stable: { offers: [{ cardId: H, price: 322 }], currentMount },
  })
  const stableGroup = () => group('Estábulo')

  it('REQ-87: com stable, o grupo "Estábulo" vem depois de "Serviços" com a oferta e "Comprar"', async () => {
    sessionWith({ market: stableMarket(null) })
    await openSection()
    const tabs = within(section()).getAllByRole('tab')
    expect(tabs.slice(-2).map((tab) => tab.textContent)).toEqual([
      'Serviços',
      'Estábulo',
    ])
    expect(
      within(stableGroup()).getByText('Cavalo de Arado — 322 de ouro'),
    ).toBeInTheDocument()
    expect(
      within(stableGroup()).queryByText(/Sua montaria/),
    ).not.toBeInTheDocument()
    fireEvent.click(
      within(stableGroup()).getByRole('button', {
        name: 'Comprar Cavalo de Arado',
      }),
    )
    expect(opTexts()).toEqual(['1. Comprar a montaria Cavalo de Arado'])
  })

  it('REQ-87: com currentMount, "Sua montaria" e "Vender"; sellable false ganha o aviso e o botão continua', async () => {
    sessionWith({
      market: stableMarket({ cardId: WP, price: 140, sellable: false }),
    })
    await openSection()
    expect(
      within(stableGroup()).getByText(
        'Sua montaria: Pônei de Guerra — vende por 140 de ouro (esvazie o inventário extra e a pasta extra antes)',
      ),
    ).toBeInTheDocument()
    const sell = within(stableGroup()).getByRole('button', {
      name: 'Vender Pônei de Guerra',
    })
    expect(sell).toBeEnabled()
    fireEvent.click(sell)
    expect(opTexts()).toEqual(['1. Vender a montaria Pônei de Guerra'])
  })

  it('REQ-87: com stable null, não há o grupo', async () => {
    sessionWith({ market: { ...market, stable: null } })
    await openSection()
    expect(
      within(section()).queryByRole('list', { name: 'Estábulo' }),
    ).not.toBeInTheDocument()
  })

  it('REQ-87: o Total previsto soma compra e venda e o lote envia as duas operações', async () => {
    let sent: unknown
    server.use(
      http.post('*/parties/:partyId/actions', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(
          marketRefusalFixture({ reason: 'mountNotEmpty', operationIndex: 0 }),
          { status: 409 },
        )
      }),
    )
    sessionWith({
      market: stableMarket({ cardId: WP, price: 140, sellable: true }),
    })
    await openSection()
    group('Estábulo')
    fireEvent.click(inSection('Vender Pônei de Guerra'))
    fireEvent.click(inSection('Comprar Cavalo de Arado'))
    expect(
      within(section()).getByText(
        'Total previsto: 322 de ouro a pagar, 140 de ouro a receber',
      ),
    ).toBeInTheDocument()
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await waitFor(() =>
      expect(sent).toEqual({
        type: 'visitMarket',
        operations: [
          { operation: 'sellMount' },
          { operation: 'buyMount', cardId: H },
        ],
      }),
    )
  })

  it.each([
    ['mountNotOffered', 'Este Estábulo não vende Cavalo de Arado.'],
    ['mountAlreadyOwned', 'Você já tem uma montaria: venda a atual antes.'],
    ['noMount', 'Você não tem montaria.'],
    [
      'mountNotEmpty',
      'Esvazie o inventário extra e a pasta extra antes de vender a montaria.',
    ],
  ])('REQ-87: 409 %s mostra o texto do motivo', async (reason, text) => {
    server.use(
      http.post('*/parties/:partyId/actions', () =>
        HttpResponse.json(
          marketRefusalFixture({ reason, operationIndex: 0, cardId: H }),
          { status: 409 },
        ),
      ),
    )
    sessionWith({ market: stableMarket(null) })
    await openSection()
    group('Estábulo')
    fireEvent.click(inSection('Comprar Cavalo de Arado'))
    fireEvent.click(inSection('Confirmar (1 ponto de ação)'))
    await within(section()).findByText(
      `Esta ação não é permitida agora. ${text}`,
    )
    expect(within(section()).getByText('Recusada')).toBeInTheDocument()
  })
})

describe('REQ-88: Resultado do mercado com montaria', () => {
  const potion = 'fixture.healing-potion'
  function lines(results: MarketVisitResult['results']): string[] {
    render(
      <MarketResult
        visit={{ zoneId: 'z', results, goldLost: 0 }}
        cards={new Map<string, Card>([[potion, healingPotionFixture]])}
      />,
    )
    return within(screen.getByRole('list', { name: 'Resultado do mercado' }))
      .getAllByRole('listitem')
      .map((li) => li.textContent ?? '')
  }

  it('REQ-88: buyStock e buyBooster com mountInventory mostram as quantidades de cada espaço presente; só inventory não muda', () => {
    expect(
      lines([
        {
          operation: 'buyStock',
          cardId: potion,
          quantity: 3,
          copiesReceived: 3,
          gold: -21,
          received: [
            { space: 'inventory', quantity: 2 },
            { space: 'mountInventory', quantity: 1 },
          ],
        },
        {
          operation: 'buyBooster',
          cardId: potion,
          quantity: 1,
          gold: -7,
          received: [{ space: 'mountInventory', quantity: 1 }],
        },
        {
          operation: 'buyStock',
          cardId: potion,
          quantity: 1,
          copiesReceived: 1,
          gold: -7,
          received: [{ space: 'inventory', quantity: 1 }],
        },
      ]),
    ).toEqual([
      'Comprou 3× Poção de Cura por 21 de ouro (2 no inventário, 1 no inventário extra)',
      'Comprou 1× Poção de Cura por 7 de ouro (1 no inventário extra)',
      'Comprou 1× Poção de Cura por 7 de ouro',
    ])
  })
})
describe('FEAT-33: mercado e abertura de boosters', () => {
  const circulationId = circulationMarket.id
  const boosterNames = [
    'Booster de Teste — 30 de ouro',
    'Booster da coleção atual — 34 de ouro',
    'Booster da coleção estendida — 28 de ouro',
  ]
  const confirm = 'Confirmar (1 ponto de ação)'
  const boosterResult = 'Cartas do booster Booster de Teste'
  const addSingle = () =>
    fireEvent.click(
      within(group('Singles')).getByRole('button', { name: 'Comprar Força' }),
    )

  it('REQ-98: compra em lote os boosters das três coleções aos preços da API', async () => {
    await openSection(circulationId)
    for (const offer of boosterNames) addTo('Boosters', offer)
    fireEvent.click(inSection(confirm))
    const result = await screen.findByRole('list', {
      name: 'Resultado do mercado',
    })
    expect(
      within(result)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(
      boosterNames.map(
        (offer) => `Comprou 1× ${offer.replace(' — ', ' por ')}`,
      ),
    )
  })

  it('REQ-98: identifica o booster que saiu da oferta e preserva o estado na recusa', async () => {
    const player = circulationMarket.members[0].player
    server.use(
      http.post(`*/parties/${circulationId}/session`, () =>
        HttpResponse.json({
          ...circulationMarket,
          members: [
            {
              ...circulationMarket.members[0],
              player: {
                ...player,
                market: {
                  ...player.market!,
                  boosters: [{ cardId: 'msw-outside.booster', price: 28 }],
                },
              },
            },
          ],
        }),
      ),
    )
    await openSection(circulationId)
    addSingle()
    addTo('Boosters', 'Booster fora de oferta — 28 de ouro')
    fireEvent.click(
      screen.getByRole('button', {
        name: circulationMarket.members[0].characterName,
      }),
    )
    const member = screen.getByRole('region', {
      name: circulationMarket.members[0].characterName,
    })
    const memberBefore = member.textContent
    const turnBefore = turnRegion().textContent
    fireEvent.click(inSection(confirm))
    await within(section()).findByText(
      /Booster fora de oferta não está à venda/,
    )
    const operations = within(section()).getByRole('list', {
      name: 'Operações',
    })
    const [single, booster] = within(operations).getAllByRole('listitem')
    expect(single).not.toHaveTextContent('Recusada')
    expect(booster).toHaveTextContent('Recusada')
    expect(member.textContent).toBe(memberBefore)
    expect(turnRegion().textContent).toBe(turnBefore)
    expect(section()).toHaveTextContent('Ouro na bolsa 150')
    expect(group('Singles')).toHaveTextContent('Slot 1: Força — 6 de ouro')
    expect(group('Boosters')).toHaveTextContent(
      'Booster fora de oferta — 28 de ouro',
    )
    expect(
      screen.queryByRole('list', { name: 'Resultado do mercado' }),
    ).toBeNull()
  })

  it('REQ-99: compra o single reimpresso pelo slot e exibe o resultado da API', async () => {
    await openSection(circulationId)
    expect(group('Singles')).toHaveTextContent('Slot 1: Força — 6 de ouro')
    addSingle()
    fireEvent.click(inSection(confirm))
    expect(
      await screen.findByRole('list', { name: 'Resultado do mercado' }),
    ).toHaveTextContent(
      'Comprou Força (slot 1) por 6 de ouro; foi para a pasta de TCG',
    )
  })

  it('REQ-100: abre o booster reimpresso em Preparar e mostra os destinos', async () => {
    renderParty('party-msw-feat-33-prepare')
    // O inventário do host fica no modal "Inventário" (REQ-146).
    fireEvent.click(await screen.findByRole('button', { name: 'Inventário' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Abrir Booster de Teste' }),
    )
    const result = await screen.findByRole('list', { name: boosterResult })
    expect(result).toHaveTextContent('Força → pasta de TCG')
    expect(result).toHaveTextContent('Poção de Cura → inventário')
  })

  it('REQ-100: abre um booster fora de oferta pelo cofre e mostra os destinos', async () => {
    renderParty('party-msw-feat-33-vault')
    await openHere()
    fireEvent.click(await screen.findByRole('button', { name: 'Usar cofre' }))
    const form = await screen.findByRole('group', { name: 'Abrir booster' })
    await within(form).findByRole('option', { name: 'Booster de Teste' })
    fireEvent.change(within(form).getByRole('combobox', { name: 'Booster' }), {
      target: { value: 'fixture.booster' },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'Acrescentar' }))
    fireEvent.click(screen.getByRole('button', { name: confirm }))
    const result = await screen.findByRole('list', { name: boosterResult })
    expect(within(result).getAllByRole('listitem')).toHaveLength(8)
    expect(result).toHaveTextContent('Força → cofre')
  })
})

describe('REQ-372: ajuste de preços', () => {
  it('REQ-372: mostra os percentuais recebidos; com zero, nada aparece', async () => {
    sessionWith({
      market: {
        ...market,
        priceModifiers: { buyPercent: -10, sellPercent: 10 },
      },
    })
    renderParty()
    await openHere()
    fireEvent.click(marketButton()!)
    expect(
      within(section()).getByText(
        'Seu ajuste, já nos preços: compra −10%, venda +10%',
      ),
    ).toBeInTheDocument()
  })

  it('REQ-372: sem ajuste, a linha não aparece', async () => {
    renderParty()
    await openHere()
    fireEvent.click(marketButton()!)
    expect(within(section()).queryByText(/Seu ajuste/)).toBeNull()
  })
})
