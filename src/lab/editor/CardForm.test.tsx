import { executableCombatCardFixture } from '../../mocks/combatFixtures'
import {
  executableEventFixture,
  shortSwordFixture,
  warPonyFixture,
} from '../../mocks/catalogFixtures'
import type { Effect } from '../../api/effects'
import { cardSchema } from '../../api/catalog'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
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
import {
  artAssetMissingFixture,
  blueAssetFixture,
  editorCollectionsFixture,
  fixtureEditorListFixture,
  redAssetFixture,
  forcaSorteInvalidFixture,
  forcaDraftFixture,
} from '../../mocks/editorFixtures'
import { handlers, resetCreatedServiceCards } from '../../mocks/handlers'
import { circulationDimension } from '../../mocks/collectionCirculationFixtures'
import { LabLayout } from '../LabLayout'
import { EditorPage } from './EditorPage'
import { chooseCollection } from './collectionPickerTesting'
import previewCss from './CardPreview.css?raw'
import editorCss from './EditorPage.css?raw'

const server = setupServer(...handlers)

beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  resetCreatedServiceCards()
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
    this.tabIndex = -1
    this.focus()
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

function renderEditor() {
  const router = createMemoryRouter(
    [
      {
        element: <LabLayout />,
        children: [{ path: '/lab/editor/*', element: <EditorPage /> }],
      },
      { path: '/lab', element: <h1>Laboratório</h1> },
    ],
    { initialEntries: ['/lab', '/lab/editor'], initialIndex: 1 },
  )
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

const cardsUrl = '*/lab/content/collections/:collectionId/cards'
const cardUrl = '*/lab/content/cards/:cardId'

const cards = () => screen.getByRole('region', { name: 'Cartas' })
const form = () => screen.getByRole('region', { name: 'Carta' })

/**
 * Texto de uma ajuda (REQ-199, REQ-226): tooltip por foco; com citação do README, o
 * popover aberto pelo clique. Devolve o elemento com o texto.
 */
function helpText(badge: HTMLElement): HTMLElement {
  fireEvent.focus(badge)
  const tooltip = screen.queryByRole('tooltip')
  if (tooltip !== null) return tooltip
  fireEvent.click(badge)
  return screen.getByRole('dialog', {
    name: badge.getAttribute('aria-label') ?? '',
  })
}
const stepperDialog = () =>
  screen.queryByRole('dialog', {
    name: /^(Adicionar|Editar) (habilidade|efeito|material|slot|etapa|recompensa|requisito|passo)/,
  })
const field = (label: string) =>
  within(stepperDialog() ?? form()).getByLabelText(label)
const artOptions = () => {
  fireEvent.click(field('Arte'))
  return within(screen.getByRole('listbox', { name: 'Artes disponíveis' }))
}
const chooseArt = (id: string) =>
  fireEvent.click(
    artOptions().getByRole('option', {
      name: (name) => (id === '' ? name === 'Sem arte' : name.endsWith(id)),
    }),
  )
const publishButton = () =>
  within(form()).getByRole('button', { name: 'Publicar' })
const rulesGroup = (name: string) => within(form()).getByRole('group', { name })
const saveButton = () =>
  within(form()).getByRole('button', { name: 'Salvar rascunho' })
const listRegion = (name: string) =>
  within(form()).getByRole('region', { name })
const rowsOf = (name: string) =>
  within(listRegion(name)).queryAllByRole('listitem')

function addTag(name: string): void {
  fireEvent.click(
    within(listRegion('Etiquetas')).getByRole('button', {
      name: 'Adicionar etiqueta',
    }),
  )
  type('Nome da etiqueta', name)
  fireEvent.click(
    within(listRegion('Etiquetas')).getByRole('button', { name: 'Confirmar' }),
  )
}

function addRequirement(text: string): void {
  const region = within(listRegion('Requisitos'))
  fireEvent.click(region.getByRole('button', { name: 'Adicionar requisito' }))
  type('Texto do requisito', text)
  fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
}

function addModifier(label: string, value: string): void {
  const region = listRegion('Modificadores')
  fireEvent.click(
    within(region).getByRole('button', { name: 'Adicionar modificador' }),
  )
  fireEvent.click(within(region).getByRole('radio', { name: label }))
  type('Valor do modificador', value)
  fireEvent.click(within(region).getByRole('button', { name: 'Confirmar' }))
}

function type(label: string, value: string): void {
  fireEvent.change(field(label), { target: { value } })
}

async function chooseZoneReference(
  group: HTMLElement,
  label: string,
  id: string,
) {
  const input = within(group).getByLabelText(label)
  fireEvent.change(input, { target: { value: id } })
  fireEvent.click(
    await within(group).findByRole('button', {
      name: (name) => name.includes(id),
    }),
  )
}

function dialogButton(name: string) {
  return within(screen.getByRole('dialog')).getByRole('button', { name })
}

function addRule(
  section: HTMLElement,
  text: string,
  name?: string,
  configure?: () => void,
) {
  fireEvent.click(within(section).getByRole('button', { name: 'Adicionar' }))
  expect(dialogButton('Avançar')).toBeDisabled()
  if (name)
    fireEvent.change(
      within(screen.getByRole('dialog')).getByLabelText('Nome'),
      { target: { value: name } },
    )
  type('Texto', text)
  fireEvent.click(dialogButton('Avançar'))
  configure?.()
  goToStep()
  fireEvent.click(dialogButton('Concluir'))
}

/** Etapa atual (1, 2…) do modal em etapas aberto. */
function currentStep(): number {
  const items = within(
    screen.getByRole('list', { name: 'Etapas' }),
  ).getAllByRole('listitem')
  return items.findIndex((item) => item.hasAttribute('aria-current')) + 1
}

/** Vai para a etapa pedida (REQ-231); sem etapa, até a última. */
function goToStep(target = Number.POSITIVE_INFINITY): void {
  const dialog = within(screen.getByRole('dialog'))
  for (;;) {
    const from = currentStep()
    const name = from < target ? 'Avançar' : 'Voltar'
    if (
      from === target ||
      (name === 'Avançar' && !dialog.queryByRole('button', { name }))
    )
      return
    fireEvent.click(dialogButton(name))
    if (currentStep() === from)
      throw new Error('Não saiu da etapa ' + from + ': ' + name + ' desligado?')
  }
}

const usageLabels = ['Forma', 'Alvo', 'Momento de uso']

/** Muda um campo das etapas Uso ou Números e custo e volta à última etapa (REQ-231). */
function setAt(label: string, value: string): void {
  goToStep(usageLabels.includes(label) ? 2 : 3)
  fireEvent.change(
    within(screen.getByRole('dialog')).getByLabelText(label, { exact: true }),
    { target: { value } },
  )
  goToStep()
}

function editRule(section: HTMLElement, step?: number) {
  fireEvent.click(within(section).getByRole('button', { name: 'Editar' }))
  goToStep(step)
}

/** Cria um requisito executável pelo modal em etapas (REQ-251); `configure` roda na etapa Configuração. */
function addExecutableRequirement(
  id: string,
  text: string,
  configure: () => void,
): void {
  fireEvent.click(
    within(rulesGroup('Requisitos executáveis')).getByRole('button', {
      name: 'Adicionar',
    }),
  )
  type('Identificador do requisito', id)
  type('Texto do requisito', text)
  fireEvent.click(dialogButton('Avançar'))
  configure()
  fireEvent.click(dialogButton('Concluir'))
}

/** Cria um passo do desfecho pelo modal em etapas (REQ-251); `configure` roda na etapa Configuração. */
function addOutcomeStep(
  group: string,
  type_: string,
  configure: () => void,
): void {
  fireEvent.click(
    within(rulesGroup(group)).getByRole('button', { name: 'Adicionar' }),
  )
  type('Tipo de passo', type_)
  fireEvent.click(dialogButton('Avançar'))
  configure()
  fireEvent.click(dialogButton('Concluir'))
}

/** Acrescenta uma ativação na etapa Configuração de um passo de efeito (REQ-251). */
function addActivation(): void {
  fireEvent.click(
    within(
      within(screen.getByRole('dialog')).getByRole('group', {
        name: 'Ativações',
      }),
    ).getByRole('button', { name: 'Adicionar' }),
  )
}

async function chooseFixture(): Promise<void> {
  await chooseCollection(/Coleção de Teste/)
  await screen.findByRole('region', { name: 'Cartas' })
}

async function openCard(name: string | RegExp): Promise<void> {
  await chooseFixture()
  fireEvent.doubleClick(await within(cards()).findByRole('button', { name }))
  await screen.findByRole('region', { name: 'Carta' })
  // a seção de carregamento é trocada pelo formulário
  await screen.findByLabelText('Identificador')
}

async function newCard(typeLabel: string): Promise<void> {
  await chooseFixture()
  fireEvent.click(screen.getByRole('button', { name: 'Nova carta' }))
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Tipo da nova carta' })).getByRole(
      'button',
      { name: typeLabel },
    ),
  )
  await screen.findByRole('region', { name: 'Carta' })
}

/** Preenche uma carta de atributo nova com o corpo do cenário "forca". */
function fillForca(slug: string): void {
  type('Identificador', slug)
  type('Nome', 'Força')
  fireEvent.change(field('Raridade'), { target: { value: 'common' } })
  fireEvent.change(field('Tipo'), { target: { value: 'basic' } })
  const attributes = within(form()).getByRole('group', { name: 'Atributos' })
  fireEvent.click(within(attributes).getByRole('button', { name: 'Adicionar' }))
  fireEvent.change(within(attributes).getByLabelText('Atributo 1'), {
    target: { value: 'strength' },
  })
}

/** Guarda o corpo de cada pedido de escrita de carta e deixa o handler responder. */
function recordBodies(): { method: string; url: string; body: unknown }[] {
  const bodies: { method: string; url: string; body: unknown }[] = []
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'GET') return
    void request
      .clone()
      .json()
      .then((body: unknown) =>
        bodies.push({ method: request.method, url: request.url, body }),
      )
  })
  return bodies
}

afterEach(() => server.events.removeAllListeners())

describe('REQ-188: zona, vínculos e serviços', () => {
  it('REQ-188: só consulta outras coleções ao ativar serviços da zona', async () => {
    const types: (string | null)[] = []
    server.use(
      http.get('*/lab/content/collections', () =>
        HttpResponse.json([
          ...editorCollectionsFixture,
          { ...editorCollectionsFixture[0], id: 'outra', name: 'Outra' },
        ]),
      ),
      http.get('*/lab/content/collections/outra/cards', ({ request }) => {
        const type = new URL(request.url).searchParams.get('type')
        types.push(type)
        return type ? HttpResponse.json([]) : HttpResponse.error()
      }),
    )
    renderEditor()
    await openCard('Bosque Sussurrante · Zona · Publicada')
    expect(types).toEqual([])
    fireEvent.click(field('Ir ao Mercado'))
    await waitFor(() => expect(types.sort()).toEqual(['item', 'mount']))
    expect(
      screen.queryByText('Não foi possível consultar as cartas.'),
    ).toBeNull()
  })

  it('REQ-193: marca direções e salva três setas sem forma', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Bosque Sussurrante · Zona · Publicada')
    fireEvent.click(
      within(rulesGroup('Setas de conexão')).getByRole('button', {
        name: 'Leste',
      }),
    )
    expect(field('Iniciar evento')).toBeChecked()
    expect(field('Iniciar evento')).toBeDisabled()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        connectionArrows: 3,
        arrowLayout: null,
        arrowSides: ['north', 'east', 'south'],
      }),
    )
  })

  it('REQ-193: os lados gravados voltam marcados ao abrir a zona', async () => {
    renderEditor()
    await openCard('Curva de Pedra · Zona · Publicada')
    const arrows = within(rulesGroup('Setas de conexão'))
    expect(arrows.getByRole('button', { name: 'Norte' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(arrows.getByRole('button', { name: 'Leste' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(arrows.getByRole('button', { name: 'Sul' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(arrows.getByRole('button', { name: 'Oeste' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('REQ-193: arrowSides vai na ordem norte, leste, sul, oeste, qualquer que seja a ordem dos cliques', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Mina Velha · Zona · Publicada')
    const arrows = within(rulesGroup('Setas de conexão'))
    fireEvent.click(arrows.getByRole('button', { name: 'Oeste' }))
    fireEvent.click(arrows.getByRole('button', { name: 'Leste' }))
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      connectionArrows: 3,
      arrowSides: ['north', 'east', 'west'],
    })
  })

  it('filtra o estoque por elegibilidade e ID e mostra o nome do vínculo', async () => {
    renderEditor()
    await newCard('Zona')
    fireEvent.click(field('Ir ao Mercado'))
    const stock = rulesGroup('Estoque')
    fireEvent.click(within(stock).getByRole('button', { name: 'Adicionar' }))
    const input = within(stock).getByLabelText('Carta 1')
    fireEvent.focus(input)
    await within(stock).findByRole('button', { name: /fixture.healing-potion/ })
    expect(
      within(stock).queryByRole('button', { name: /fixture.plow-horse/ }),
    ).toBeNull()
    fireEvent.change(input, { target: { value: 'fixture.arrows' } })
    expect(
      within(stock).queryByRole('button', { name: /fixture.healing-potion/ }),
    ).toBeNull()
    fireEvent.click(
      within(stock).getByRole('button', { name: /fixture.arrows/ }),
    )
    expect(input).toHaveValue('Flechas')
  })

  it('preserva a zona se o cadastro em contexto falhar ou for cancelado', async () => {
    server.use(
      http.post(cardsUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_ID_TAKEN',
              message: 'Identificador em uso.',
              details: {
                fields: [
                  { path: 'slug', message: 'Escolha outro identificador.' },
                ],
              },
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderEditor()
    await newCard('Zona')
    type('Título', 'Zona em edição')
    fireEvent.click(field('Ir ao Mercado'))
    const stock = rulesGroup('Estoque')
    fireEvent.click(within(stock).getByRole('button', { name: 'Adicionar' }))
    fireEvent.focus(within(stock).getByLabelText('Carta 1'))
    fireEvent.click(
      within(stock).getByRole('button', { name: 'Cadastrar item' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Cadastrar item' })
    const fields = within(dialog)
    fireEvent.change(fields.getByLabelText('Identificador'), {
      target: { value: 'novo-item' },
    })
    fireEvent.change(fields.getByLabelText('Nome'), {
      target: { value: 'Novo item' },
    })
    fireEvent.change(fields.getByLabelText('Categoria'), {
      target: { value: 'material' },
    })
    fireEvent.change(fields.getByLabelText('Raridade'), {
      target: { value: 'common' },
    })
    fireEvent.click(fields.getByRole('button', { name: 'Salvar rascunho' }))
    expect(await fields.findByRole('alert')).toHaveTextContent(
      'Identificador em uso.',
    )
    fireEvent.click(fields.getByRole('button', { name: 'Cancelar' }))
    expect(field('Título')).toHaveValue('Zona em edição')
    expect(within(stock).getByLabelText('Carta 1')).toHaveValue('')
  })

  it('mantém a zona e oferece o item criado quando a consulta é atualizada', async () => {
    renderEditor()
    await newCard('Zona')
    type('Título', 'Zona em edição')
    fireEvent.click(field('Ir ao Mercado'))
    const stock = rulesGroup('Estoque')
    fireEvent.click(within(stock).getByRole('button', { name: 'Adicionar' }))
    fireEvent.focus(within(stock).getByLabelText('Carta 1'))
    fireEvent.click(
      within(stock).getByRole('button', { name: 'Cadastrar item' }),
    )
    const fields = within(
      screen.getByRole('dialog', { name: 'Cadastrar item' }),
    )
    for (const [label, value] of [
      ['Identificador', 'novo-item'],
      ['Nome', 'Novo item'],
      ['Categoria', 'material'],
      ['Raridade', 'common'],
      ['Preço de estoque', '3'],
    ]) {
      fireEvent.change(fields.getByLabelText(label), { target: { value } })
    }
    fireEvent.click(fields.getByRole('button', { name: 'Salvar rascunho' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Cadastrar item' }),
      ).toBeNull(),
    )
    expect(field('Título')).toHaveValue('Zona em edição')
    await chooseZoneReference(stock, 'Carta 1', 'fixture.novo-item')
    expect(within(stock).getByLabelText('Carta 1')).toHaveValue('Novo item')
  })

  it('uma zona publicada só oferece missões publicadas e livres na própria coleção', async () => {
    const mission = (
      slug: string,
      status: 'draft' | 'published',
      collectionId = 'fixture',
    ) => ({
      status,
      card: {
        type: 'zoneQuest',
        id: `${collectionId}.${slug}`,
        collectionId,
        title: slug,
        summary: 'Ajude o viajante',
        stages: [
          {
            type: 'randomEvent',
            text: 'Ajude o viajante',
            location: { type: 'zoneTitle', title: 'Porto' },
            eventCardId: 'fixture.wounded-traveler',
          },
        ],
        rewards: [],
      },
    })
    server.use(
      http.get(cardsUrl, ({ params }) =>
        HttpResponse.json(
          params.collectionId === 'fixture'
            ? [
                ...fixtureEditorListFixture.map((entry) =>
                  entry.card.type === 'zone' &&
                  entry.card.id === 'fixture.gray-harbor'
                    ? {
                        ...entry,
                        card: {
                          ...entry.card,
                          questDeck: ['fixture.atribuida'],
                        },
                      }
                    : entry,
                ),
                mission('livre', 'published'),
                mission('rascunho', 'draft'),
                mission('atribuida', 'published'),
              ]
            : [mission('de-fora', 'published', 'bosque')],
        ),
      ),
    )
    renderEditor()
    await openCard('Bosque Sussurrante · Zona · Publicada')
    const deck = rulesGroup('Deck de missões')
    fireEvent.click(within(deck).getByRole('button', { name: 'Adicionar' }))
    fireEvent.focus(within(deck).getByLabelText('Missão 1'))
    expect(
      await within(deck).findByRole('button', { name: /fixture.livre/ }),
    ).toBeVisible()
    expect(
      within(deck).queryByRole('button', {
        name: /fixture.rascunho|fixture.atribuida|bosque.de-fora/,
      }),
    ).toBeNull()
  })

  it('REQ-188: ações obrigatórias de Urbana e Habitada ficam marcadas e bloqueadas', async () => {
    renderEditor()
    await newCard('Zona')
    const mandatory = (name: string) =>
      within(
        within(form()).getByRole('group', { name: 'Ações obrigatórias' }),
      ).getByRole('checkbox', { name })
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    for (const name of [
      'Iniciar evento',
      'Usar cofre',
      'Salvar ponto de respawn',
      'Treinar com mentor',
    ]) {
      expect(mandatory(name)).toBeChecked()
      expect(mandatory(name)).toBeDisabled()
    }
    fireEvent.change(field('Tipo de zona'), {
      target: { value: 'inhabited' },
    })
    expect(mandatory('Treinar com mentor')).toBeChecked()
    expect(mandatory('Treinar com mentor')).toBeDisabled()
    expect(field('Usar cofre')).toBeEnabled()
    expect(
      within(form()).queryByRole('checkbox', {
        name: 'Salvar ponto de respawn',
      }),
    ).toBeNull()
  })

  it('REQ-188: reordena o deck de missões, explica a ordem e envia a sequência', async () => {
    const mission = (slug: string) => ({
      status: 'published',
      card: {
        type: 'zoneQuest',
        id: `fixture.${slug}`,
        collectionId: 'fixture',
        title: slug,
        summary: 'Ajude o viajante',
        stages: [
          {
            type: 'randomEvent',
            text: 'Ajude o viajante',
            location: { type: 'zoneTitle', title: 'Porto' },
            eventCardId: 'fixture.wounded-traveler',
          },
        ],
        rewards: [],
      },
    })
    server.use(
      http.get(cardsUrl, ({ params }) =>
        HttpResponse.json(
          params.collectionId === 'fixture'
            ? [
                ...fixtureEditorListFixture.map((entry) =>
                  entry.card.type === 'zone' &&
                  entry.card.id === 'fixture.gray-harbor'
                    ? {
                        ...entry,
                        card: {
                          ...entry.card,
                          questDeck: ['fixture.primeira', 'fixture.segunda'],
                        },
                      }
                    : entry,
                ),
                mission('primeira'),
                mission('segunda'),
              ]
            : [],
        ),
      ),
      http.get(cardUrl, ({ params }) => {
        const entry = fixtureEditorListFixture.find(
          ({ card }) => card.id === params.cardId,
        )
        return entry?.card.id === 'fixture.gray-harbor'
          ? HttpResponse.json({
              ...entry,
              card: {
                ...entry.card,
                questDeck: ['fixture.primeira', 'fixture.segunda'],
              },
            })
          : undefined
      }),
    )
    const bodies = recordBodies()
    renderEditor()
    await openCard('Porto Cinzento · Zona · Publicada')
    const deck = rulesGroup('Deck de missões')
    const deckHelp = within(deck).getByRole('button', {
      name: 'Ajuda sobre Deck de missões',
    })
    fireEvent.focus(deckHelp)
    expect(deckHelp).toHaveAccessibleDescription(
      'A ordem define a sequência inicial do deck desta zona.',
    )
    await waitFor(() =>
      expect(within(deck).getByLabelText('Missão 2')).toHaveValue('segunda'),
    )
    fireEvent.click(
      within(within(deck).getAllByRole('listitem')[1]).getByRole('button', {
        name: 'Subir',
      }),
    )
    expect(within(deck).getByLabelText('Missão 1')).toHaveValue('segunda')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      questDeck: ['fixture.segunda', 'fixture.primeira'],
    })
  })
})

describe('REQ-21: abrir o formulário', () => {
  it('REQ-21: carta da lista abre o formulário com os valores recebidos; publicada tem "Identificador" somente leitura', async () => {
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    expect(field('Identificador')).toHaveValue('strength-basic')
    expect(field('Identificador')).toHaveAttribute('readonly')
    expect(within(form()).getByText('Id: fixture.strength-basic'))
    expect(within(form()).getByText('Situação: Publicada'))
    expect(field('Nome')).toHaveValue('Força')
    expect(field('Texto de ambientação')).toHaveValue('')
    expect(field('Raridade')).toHaveValue('common')
    expect(field('Tipo')).toHaveValue('basic')
    const attributes = within(form()).getByRole('group', { name: 'Atributos' })
    expect(within(attributes).getByLabelText('Atributo 1')).toHaveValue(
      'strength',
    )
  })

  it('REQ-21: zona da lista abre o formulário de zona', async () => {
    renderEditor()
    await openCard('Bosque Sussurrante · Zona · Publicada')
    expect(field('Título')).toHaveValue('Bosque Sussurrante')
    expect(field('Tipo de zona')).toHaveValue('forest')
    expect(field('Local')).toHaveValue('Terras Selvagens')
    expect(rulesGroup('Setas de conexão')).toHaveTextContent('2 setas')
    const actions = within(form()).getByRole('group', {
      name: 'Ações obrigatórias',
    })
    expect(
      within(actions).getByRole('checkbox', { name: 'Iniciar evento' }),
    ).toBeChecked()
    expect(
      within(actions).getByRole('checkbox', { name: 'Movimentar' }),
    ).toBeChecked()
  })

  it('REQ-21: "Nova carta" abre o formulário vazio, em rascunho, com "Identificador" editável', async () => {
    renderEditor()
    await newCard('Zona')
    expect(field('Identificador')).toHaveValue('')
    expect(field('Identificador')).not.toHaveAttribute('readonly')
    expect(within(form()).getByText('Situação: Rascunho'))
    expect(within(form()).getByText('Id: fixture.'))
    expect(field('Título')).toHaveValue('')
    expect(field('Local')).toHaveValue('')
    type('Identificador', 'praca')
    expect(within(form()).getByText('Id: fixture.praca'))
  })
})

describe('REQ-21: conferência de formato', () => {
  it('REQ-21: texto obrigatório vazio desabilita "Salvar rascunho"', async () => {
    renderEditor()
    await newCard('Zona')
    expect(saveButton()).toBeDisabled()
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    type('Local', 'Cidade')
    expect(saveButton()).toBeEnabled()
    type('Título', '  ')
    expect(saveButton()).toBeDisabled()
  })
})

describe('REQ-55: efeitos estruturados', () => {
  it('envia o consumível sem consumeSelf e mostra a recusa do backend no custo', async () => {
    const bodies = recordBodies()
    const message = 'Consumível precisa ter o custo de usar a própria carta.'
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: { fields: [{ path: 'effects.0.cost', message }] },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Poção de Cura · Item · Publicada')
    const effects = rulesGroup('Efeitos')
    editRule(effects)
    type('Tipo de custo', 'none')
    fireEvent.click(dialogButton('Concluir'))
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await within(effects).findByText(new RegExp(message))
    expect(within(effects).getAllByRole('row')[1]).toHaveAccessibleDescription(
      expect.stringContaining(message),
    )
    expect(bodies).toEqual([
      expect.objectContaining({
        method: 'PUT',
        body: expect.objectContaining({
          effects: [
            {
              text: 'Recupera 5 de vida.',
              trigger: null,
              cost: [],
              activation: [{ kind: 'heal', amount: 5 }],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ],
        }),
      }),
    ])
  })

  it('REQ-178: usa os controles guiados para compor o efeito', async () => {
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    type('Tipo', 'enhanced')
    addRule(rulesGroup('Efeitos'), 'Texto do autor.', undefined, () => {
      expect(field('Tipo de gatilho')).toHaveValue('none')
      expect(field('Tipo de custo')).toHaveValue('none')
      expect(field('Tipo de duração')).toHaveValue('immediate')
      expect(field('Marcação')).toHaveValue('')
      type('Tipo de ativação', 'heal')
      type('Ativação · quantidade', '5')
    })
    expect(saveButton()).toBeEnabled()
    expect(rulesGroup('Efeitos')).toHaveTextContent('Texto do autor.')
  })
})

describe('REQ-21: listas', () => {
  it('REQ-225: "Adicionar" e "Remover" (com confirmação) na tabela; sem "Subir" nem "Descer"', async () => {
    renderEditor()
    await newCard('Atributo')
    type('Tipo', 'enhanced')
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    for (const text of ['A', 'B', 'C']) addRule(effects, text)
    const rows = () => within(effects).getAllByRole('row').slice(1)
    const values = () =>
      rows().map((row) => within(row).getAllByRole('cell')[1].textContent)

    expect(values()).toEqual(['A', 'B', 'C'])
    expect(within(effects).queryByRole('button', { name: 'Subir' })).toBeNull()
    expect(within(effects).queryByRole('button', { name: 'Descer' })).toBeNull()
    expect(
      within(effects).getAllByRole('button', { name: /^Reordenar efeito/ }),
    ).toHaveLength(3)

    fireEvent.click(within(rows()[1]).getByRole('button', { name: 'Remover' }))
    expect(values()).toEqual(['A', 'B', 'C'])
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Confirmar remoção',
      }),
    )
    expect(values()).toEqual(['A', 'C'])
  })

  it('REQ-232: "Ver" abre o modal de leitura da habilidade, com cada campo e o valor logo abaixo, sem controles', async () => {
    renderEditor()
    await newCard('Montaria')
    const abilities = rulesGroup('Habilidades')
    addRule(abilities, 'Ataca o oponente.', 'Golpe')
    fireEvent.click(within(abilities).getByRole('button', { name: 'Ver' }))
    const dialog = screen.getByRole('dialog', { name: 'Ver habilidade' })
    const term = within(dialog).getByText('Nome', { selector: 'dt' })
    expect(term.nextElementSibling).toHaveTextContent('Golpe')
    expect(within(dialog).getByText('Texto', { selector: 'dt' })).toBeVisible()
    expect(within(dialog).getByText('Habilidade executável')).toBeVisible()
    expect(
      within(dialog).queryByRole('textbox') ??
        within(dialog).queryByRole('checkbox') ??
        within(dialog).queryByRole('combobox'),
    ).toBeNull()
    expect(
      within(dialog).queryByRole('button', { name: 'Concluir' }),
    ).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('REQ-21: salvar', () => {
  it('REQ-21 e REQ-187: carta nova é criada com os valores e retorna à coleção', async () => {
    const bodies = recordBodies()
    const router = renderEditor()
    await newCard('Atributo')
    expect(router.state.location.pathname).toBe(
      '/lab/editor/colecoes/fixture/cartas/nova',
    )
    fillForca('forca')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies).toEqual([
      {
        method: 'POST',
        url: 'http://localhost:3000/lab/content/collections/fixture/cards',
        body: {
          artAssetId: null,
          slug: 'forca',
          type: 'attribute',
          name: 'Força',
          flavorText: null,
          rarity: 'common',
          attributeKind: 'basic',
          attributeArt: 'standard',
          attributes: ['strength'],
          effects: [],
          priceMultiplier: 1,
        },
      },
    ])
    await waitFor(() =>
      expect(router.state.location.search).toBe('?colecao=fixture'),
    )
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('REQ-21: zona nova vai com as ações na ordem do glossário, número e efeitos com polaridade', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Zona')
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    type('Local', 'Cidade')
    const actions = within(form()).getByRole('group', { name: 'Ações de zona' })
    fireEvent.click(
      within(actions).getByRole('checkbox', { name: 'Ir ao Mercado' }),
    )
    fireEvent.click(
      within(actions).getByRole('checkbox', { name: 'Vasculhar' }),
    )
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    addRule(effects, 'Neblina.', undefined, () =>
      type('Polaridade', 'negative'),
    )
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'praca',
      type: 'zone',
      title: 'Praça',
      zoneType: 'urban',
      location: 'Cidade',
      connectionArrows: 4,
      arrowLayout: null,
      arrowSides: ['north', 'east', 'south', 'west'],
      zoneActions: [
        'startEvent',
        'scavenge',
        'useVault',
        'visitMarket',
        'trainWithMentor',
        'saveRespawnPoint',
      ],
      effects: [
        {
          trigger: null,
          cost: [],
          activation: [],
          duration: { kind: 'immediate' },
          text: 'Neblina.',
          polarity: 'negative',
        },
      ],
      market: { stock: [], singles: false, mounts: [] },
      blacksmith: null,
    })
  })

  it('REQ-21: carta existente é salva por PUT; publicada mostra "Carta salva."', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    type('Nome', 'Força Bruta')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    expect(bodies[0].method).toBe('PUT')
    expect(bodies[0].url).toBe(
      'http://localhost:3000/lab/content/cards/fixture.strength-basic',
    )
    expect(bodies[0].body).toMatchObject({
      slug: 'strength-basic',
      name: 'Força Bruta',
    })
  })

  it('REQ-21: durante o envio, "Salvar rascunho" fica desabilitado', async () => {
    server.use(
      http.put(cardUrl, async () => {
        await delay('infinite')
        return HttpResponse.json({})
      }),
    )
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() => expect(saveButton()).toBeDisabled())
  })

  it('REQ-21: CONTENT_INVALID mostra a message, liga o texto ao campo e mantém o digitado', async () => {
    renderEditor()
    await newCard('Atributo')
    fillForca('forca-sorte')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Conteúdo inválido.'),
    )
    const attributes = within(form()).getByRole('group', { name: 'Atributos' })
    const text = forcaSorteInvalidFixture.error.details.fields[0].message
    const error = within(form()).getByText(text)
    expect(attributes).toHaveAttribute('aria-describedby', error.id)
    expect(field('Identificador')).toHaveValue('forca-sorte')
    expect(field('Nome')).toHaveValue('Força')
  })

  it('REQ-21: erro dentro de lista vai para o item do caminho', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  { path: 'effects.1.text', message: 'Texto vazio.' },
                  {
                    path: 'effects.1.activation.0.amount',
                    message: 'Valor recusado.',
                  },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    type('Tipo', 'enhanced')
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    addRule(effects, 'A')
    addRule(effects, 'B')
    fireEvent.click(saveButton())
    await within(effects).findByText(/Texto vazio\./)
    const [, first, second] = within(effects).getAllByRole('row')
    expect(second).toHaveAccessibleDescription(/Texto vazio.*Valor recusado/)
    expect(first).not.toHaveAttribute('aria-describedby')
  })
})

describe('REQ-182 e REQ-183: arte exclusiva', () => {
  it('REQ-182 e REQ-183: cria e edita uma exclusiva e mostra a recusa da API sem arte', async () => {
    const id = 'fixture.forca-exclusiva'
    const validation =
      'Vincule uma imagem para publicar esta carta de atributo exclusiva.'
    let saved: Record<string, unknown>
    const response = async (request: Request, status: number) => {
      const { slug, ...input } = await request.json()
      expect(slug).toBe('forca-exclusiva')
      expect(input).toMatchObject({
        attributeArt: 'exclusive',
        attributeKind: 'basic',
        attributes: ['strength'],
        artAssetId: status === 201 ? redAssetFixture.id : null,
      })
      saved = {
        status: 'draft',
        card: {
          ...input,
          id,
          collectionId: 'fixture',
          imageUrl: input.artAssetId ? redAssetFixture.url : null,
        },
      }
      return HttpResponse.json(saved, { status })
    }
    server.use(
      http.get(`*/lab/content/cards/${id}`, () => HttpResponse.json(saved)),
      http.post('*/lab/content/collections/fixture/cards', ({ request }) =>
        response(request, 201),
      ),
      http.put(`*/lab/content/cards/${id}`, ({ request }) =>
        response(request, 200),
      ),
      http.post(`*/lab/content/cards/${id}/publish`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [{ path: 'artAssetId', message: validation }],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )

    const router = renderEditor()
    await newCard('Atributo')
    fillForca('forca-exclusiva')
    expect(
      within(
        within(form()).getByRole('group', { name: 'Atributos' }),
      ).getByRole('button', { name: 'Adicionar' }),
    ).toBeDisabled()
    type('Classificação da arte', 'exclusive')
    await waitFor(() =>
      expect(artOptions().getAllByRole('option')).toHaveLength(4),
    )
    chooseArt(redAssetFixture.id)
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    await waitFor(() =>
      expect(router.state.location.search).toBe('?colecao=fixture'),
    )
    await screen.findByRole('region', { name: 'Cartas' })
    await act(() =>
      router.navigate('/lab/editor/colecoes/fixture/cartas/' + id),
    )
    expect(await screen.findByLabelText('Classificação da arte')).toHaveValue(
      'exclusive',
    )
    expect(screen.getByRole('img', { name: 'Arte da carta' })).toHaveAttribute(
      'src',
      redAssetFixture.url,
    )

    await waitFor(() =>
      expect(artOptions().getAllByRole('option')).toHaveLength(4),
    )
    chooseArt('')
    fireEvent.click(saveButton())
    await waitFor(() => expect(publishButton()).toBeEnabled())
    expect(field('Classificação da arte')).toHaveValue('exclusive')
    expect(screen.queryByRole('img', { name: 'Arte da carta' })).toBeNull()
    fireEvent.click(publishButton())
    fireEvent.click(dialogButton('Publicar'))
    expect(await within(form()).findByText(validation)).toBeInTheDocument()
    expect(field('Arte')).toHaveAccessibleDescription(validation)
    expect(within(form()).getByText('Situação: Rascunho')).toBeInTheDocument()
  })
})

describe('REQ-24: alterações não salvas na carta', () => {
  const discardDialog = () =>
    screen.getByRole('dialog', { name: 'Descartar alterações?' })

  async function dirtyCard(): Promise<ReturnType<typeof renderEditor>> {
    const router = renderEditor()
    await openCard('Força · Atributo · Publicada')
    type('Nome', 'Mudou')
    return router
  }

  it('REQ-24 e REQ-164: "Voltar à coleção" pergunta; "Continuar editando" fica, "Descartar" volta à lista', async () => {
    const router = await dirtyCard()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    expect(discardDialog()).toHaveTextContent(
      'As alterações desta carta ainda não foram salvas.',
    )
    expect(
      within(discardDialog()).getByRole('button', {
        name: 'Continuar editando',
      }),
    ).toHaveFocus()
    fireEvent.click(
      within(discardDialog()).getByRole('button', {
        name: 'Continuar editando',
      }),
    )
    expect(field('Nome')).toHaveValue('Mudou')

    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    fireEvent.click(
      within(discardDialog()).getByRole('button', { name: 'Descartar' }),
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/lab/editor'),
    )
    expect(router.state.location.search).toBe('?colecao=fixture')
    expect(await screen.findByRole('region', { name: 'Cartas' })).toBeVisible()
  })

  it('REQ-24: "Voltar ao laboratório" pergunta; "Descartar" sai', async () => {
    const router = await dirtyCard()
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    expect(discardDialog()).toHaveTextContent('desta carta')
    fireEvent.click(
      within(discardDialog()).getByRole('button', { name: 'Descartar' }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/lab'))
  })

  it('REQ-24: depois de salvar, sair não pergunta', async () => {
    const router = await dirtyCard()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    fireEvent.click(screen.getByRole('link', { name: 'Voltar ao laboratório' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/lab'))
  })

  it('REQ-24: com alterações na carta, fechar a aba pede confirmação', async () => {
    await dirtyCard()
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('REQ-21: equipamento', () => {
  const group = (name: string) => within(form()).getByRole('group', { name })

  async function newEquipment(): Promise<void> {
    renderEditor()
    await newCard('Equipamento')
  }

  /** Preenche o mínimo de formato de um equipamento novo. */
  function fillEspada(): void {
    type('Identificador', 'espada')
    type('Nome', 'Espada')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.change(field('Slot'), { target: { value: 'weapon' } })
  }

  it('REQ-21: equipamento da lista abre o formulário com os valores recebidos', async () => {
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    expect(field('Identificador')).toHaveValue('blade-of-dusk')
    expect(field('Nome')).toHaveValue('Lâmina do Crepúsculo')
    expect(field('Texto de ambientação')).toHaveValue(
      'Forjada na hora em que o dia cede à noite.',
    )
    expect(field('Raridade')).toHaveValue('rare')
    expect(field('Slot')).toHaveValue('weapon')
    expect(rowsOf('Etiquetas').map((row) => row.textContent)).toEqual([
      expect.stringContaining('espada'),
      expect.stringContaining('duas mãos'),
    ])
    const [attack, accuracy] = rowsOf('Modificadores')
    expect(attack).toHaveTextContent(/Ataque.*3/)
    expect(accuracy).toHaveTextContent(/Precisão.*1/)
    expect(field('Pico mínimo')).toHaveValue('')
    expect(field('Bloqueia escudo')).toBeChecked()
    expect(field('Refino')).toBeChecked()
    expect(field('Nível máximo')).toHaveValue('3')
    // FEAT-17 (T-76): materiais em lista e Lâmina sem encantamento.
    expect(field('Encantamento')).not.toBeChecked()
    expect(field('Ajuste de preço')).toHaveValue('1')
  })

  it('REQ-200: o primeiro modificador é o principal e apagar o primeiro passa a marca ao seguinte', async () => {
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    const [first, second] = rowsOf('Modificadores')
    expect(within(first).getByText('Principal')).toBeInTheDocument()
    expect(within(second).queryByText('Principal')).toBeNull()
    fireEvent.click(
      within(first).getByRole('button', { name: 'Apagar modificador Ataque' }),
    )
    await waitFor(() => expect(rowsOf('Modificadores')).toHaveLength(1))
    const [only] = rowsOf('Modificadores')
    expect(only).toHaveTextContent(/Precisão/)
    expect(within(only).getByText('Principal')).toBeInTheDocument()
  })

  it('REQ-21: "Etiquetas" sugere as etiquetas já usadas na coleção (do backend)', async () => {
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    fireEvent.click(
      within(listRegion('Etiquetas')).getByRole('button', {
        name: 'Adicionar etiqueta',
      }),
    )
    await waitFor(() => {
      const listId = field('Nome da etiqueta').getAttribute('list')
      expect(listId).toBeTruthy()
      const options = Array.from(
        document.querySelectorAll(`datalist[id="${listId}"] option`),
      ).map((option) => option.getAttribute('value'))
      expect(options).toEqual(['duas mãos', 'espada', 'poção'])
    })
  })

  it('REQ-21: "Restrição de classe" são caixas de marcar com os rótulos das classes', async () => {
    await newEquipment()
    const classes = group('Restrição de classe')
    expect(within(classes).getAllByRole('checkbox')).toHaveLength(12)
    expect(
      within(classes).getByRole('checkbox', { name: 'Guerreiro' }),
    ).not.toBeChecked()
    fireEvent.click(within(classes).getByRole('checkbox', { name: 'Mago' }))
    expect(
      within(classes).getByRole('checkbox', { name: 'Mago' }),
    ).toBeChecked()
  })

  it('REQ-21: "Nova carta" de equipamento abre o formulário vazio e só salva com o formato completo', async () => {
    await newEquipment()
    expect(within(form()).getByText('Situação: Rascunho')).toBeInTheDocument()
    expect(field('Ajuste de preço')).toHaveValue('1')
    expect(field('Refino')).not.toBeChecked()
    expect(field('Encantamento')).not.toBeChecked()
    expect(saveButton()).toBeDisabled()
    fillEspada()
    expect(saveButton()).toBeEnabled()
    type('Ajuste de preço', 'caro')
    expect(saveButton()).toBeDisabled()
    type('Ajuste de preço', '1.2')
    expect(saveButton()).toBeEnabled()
    type('Pico mínimo', 'alto')
    expect(saveButton()).toBeDisabled()
    type('Pico mínimo', '')
    expect(saveButton()).toBeEnabled()
  })

  it('REQ-21: "Refino" ligado mostra "Nível máximo" e o exige; desligado, não aparece', async () => {
    await newEquipment()
    fillEspada()
    expect(within(form()).queryByLabelText('Nível máximo')).toBeNull()
    fireEvent.click(field('Refino'))
    expect(saveButton()).toBeDisabled()
    type('Nível máximo', '3')
    expect(saveButton()).toBeEnabled()
    type('Nível máximo', 'três')
    expect(saveButton()).toBeDisabled()
    fireEvent.click(field('Refino'))
    expect(saveButton()).toBeEnabled()
  })

  it('REQ-199 e REQ-200: etiqueta e modificador só entram na lista com formato válido', async () => {
    await newEquipment()
    fillEspada()
    const modifiers = within(listRegion('Modificadores'))
    fireEvent.click(
      modifiers.getByRole('button', { name: 'Adicionar modificador' }),
    )
    fireEvent.click(modifiers.getByRole('button', { name: 'Confirmar' }))
    expect(modifiers.getByRole('alert')).toHaveTextContent(
      'Escolha o modificador.',
    )
    fireEvent.click(modifiers.getByRole('radio', { name: 'Ataque' }))
    type('Valor do modificador', 'x')
    fireEvent.click(modifiers.getByRole('button', { name: 'Confirmar' }))
    expect(modifiers.getByRole('alert')).toBeInTheDocument()
    expect(rowsOf('Modificadores')).toHaveLength(0)
    type('Valor do modificador', '2')
    fireEvent.click(modifiers.getByRole('button', { name: 'Confirmar' }))
    expect(rowsOf('Modificadores')).toHaveLength(1)
    expect(saveButton()).toBeEnabled()

    const tags = within(listRegion('Etiquetas'))
    fireEvent.click(tags.getByRole('button', { name: 'Adicionar etiqueta' }))
    type('Nome da etiqueta', '   ')
    fireEvent.click(tags.getByRole('button', { name: 'Confirmar' }))
    expect(tags.getByRole('alert')).toHaveTextContent(
      'Informe o nome da etiqueta.',
    )
    type('Nome da etiqueta', 'espada')
    fireEvent.click(tags.getByRole('button', { name: 'Confirmar' }))
    expect(rowsOf('Etiquetas')).toHaveLength(1)
    addRule(group('Efeitos'), 'Sangra.')
    expect(saveButton()).toBeEnabled()
  })

  it('REQ-199: nome repetido é recusado (com maiúsculas e minúsculas), Enter confirma e Esc descarta', async () => {
    await newEquipment()
    addTag('espada')
    const tags = within(listRegion('Etiquetas'))
    fireEvent.click(tags.getByRole('button', { name: 'Adicionar etiqueta' }))
    type('Nome da etiqueta', 'espada')
    fireEvent.keyDown(field('Nome da etiqueta'), { key: 'Enter' })
    expect(tags.getByRole('alert')).toHaveTextContent(
      'Já existe uma etiqueta com este nome.',
    )
    type('Nome da etiqueta', 'Espada')
    fireEvent.keyDown(field('Nome da etiqueta'), { key: 'Enter' })
    expect(rowsOf('Etiquetas')).toHaveLength(2)
    fireEvent.click(tags.getByRole('button', { name: 'Adicionar etiqueta' }))
    type('Nome da etiqueta', 'lança')
    fireEvent.keyDown(field('Nome da etiqueta'), { key: 'Escape' })
    expect(within(form()).queryByLabelText('Nome da etiqueta')).toBeNull()
    expect(rowsOf('Etiquetas')).toHaveLength(2)
  })

  it('REQ-199 e REQ-200: as seções têm título com ajuda "?" que explica etiquetas, modificadores e o principal', async () => {
    await newEquipment()
    fireEvent.focus(
      within(listRegion('Etiquetas')).getByRole('button', {
        name: 'Ajuda: Etiquetas',
      }),
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent(/etiquetas/i)
    fireEvent.blur(
      within(listRegion('Etiquetas')).getByRole('button', {
        name: 'Ajuda: Etiquetas',
      }),
    )
    fireEvent.focus(
      within(listRegion('Modificadores')).getByRole('button', {
        name: 'Ajuda: Modificadores',
      }),
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent(/principal/i)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/README 7/)
  })

  it('REQ-200: modificador repetido não é oferecido de novo', async () => {
    await newEquipment()
    addModifier('Ataque', '3')
    const modifiers = within(listRegion('Modificadores'))
    fireEvent.click(
      modifiers.getByRole('button', { name: 'Adicionar modificador' }),
    )
    expect(modifiers.queryByRole('radio', { name: 'Ataque' })).toBeNull()
    expect(modifiers.getByRole('radio', { name: 'Defesa' })).toBeInTheDocument()
  })

  it('REQ-21: "Salvar rascunho" envia o corpo do equipamento (vazios e desligados viram null)', async () => {
    const bodies = recordBodies()
    await newEquipment()
    fillEspada()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies).toHaveLength(1)
    expect(bodies[0].method).toBe('POST')
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'espada',
      type: 'equipment',
      name: 'Espada',
      flavorText: null,
      rarity: 'common',
      slot: 'weapon',
      tags: [],
      modifiers: [],
      peakRequirement: null,
      classRestriction: [],
      blocksShield: false,
      abilities: [],
      effects: [],
      refinement: null,
      enchantment: null,
      priceMultiplier: 1,
      scavengeTool: null,
    })
  })

  it('REQ-21: o corpo leva refino, encantamento, pico, classes e listas', async () => {
    const bodies = recordBodies()
    await newEquipment()
    fillEspada()
    type('Pico mínimo', '2')
    fireEvent.click(
      within(group('Restrição de classe')).getByRole('checkbox', {
        name: 'Mago',
      }),
    )
    fireEvent.click(
      within(group('Restrição de classe')).getByRole('checkbox', {
        name: 'Guerreiro',
      }),
    )
    fireEvent.click(field('Bloqueia escudo'))
    fireEvent.click(field('Refino'))
    type('Nível máximo', '3')
    fireEvent.click(field('Encantamento'))
    type('Ajuste de preço', '1.5')
    addModifier('Defesa', '2')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toMatchObject({
      peakRequirement: 2,
      classRestriction: ['warrior', 'mage'],
      blocksShield: true,
      refinement: { maxLevel: 3, materials: [] },
      enchantment: { slots: [] },
      priceMultiplier: 1.5,
      modifiers: [{ modifier: 'defense', value: 2 }],
    })
  })

  it('REQ-21: erro em item de lista aparece junto à lista (2º modificador)', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  {
                    path: 'modifiers.1.value',
                    message: 'O valor do modificador deve ser inteiro.',
                  },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Conteúdo inválido.'),
    )
    expect(form()).toHaveTextContent('O valor do modificador deve ser inteiro.')
    expect(form()).not.toHaveTextContent('modifiers.1.value')
    expect(rowsOf('Modificadores')[1]).toHaveTextContent(/Precisão.*1/)
  })
})

describe('REQ-21: item', () => {
  async function newItem(): Promise<void> {
    renderEditor()
    await newCard('Item')
  }

  it('REQ-21: item da lista abre o formulário com os valores recebidos', async () => {
    renderEditor()
    await openCard('Poção de Cura · Item · Publicada')
    expect(field('Identificador')).toHaveValue('healing-potion')
    expect(field('Nome')).toHaveValue('Poção de Cura')
    expect(field('Raridade')).toHaveValue('common')
    expect(field('Categoria')).toHaveValue('consumable')
    expect(rowsOf('Etiquetas')[0]).toHaveTextContent('poção')
    expect(rulesGroup('Efeitos')).toHaveTextContent('Recupera 5 de vida.')
  })

  it('REQ-21: "Nova carta" de item só salva com o formato completo e envia o corpo', async () => {
    const bodies = recordBodies()
    await newItem()
    expect(saveButton()).toBeDisabled()
    type('Identificador', 'pocao')
    type('Nome', 'Poção')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    expect(saveButton()).toBeDisabled()
    fireEvent.change(field('Categoria'), { target: { value: 'consumable' } })
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'pocao',
      type: 'item',
      completionItem: false,
      name: 'Poção',
      flavorText: null,
      rarity: 'common',
      itemCategory: 'consumable',
      tags: [],
      effects: [],
      toolKind: null,
      scavengeZoneTypes: [],
      scavengeTool: null,
      priceMultiplier: 1,
      stockPrice: null,
      stockQuantity: 1,
      boosterCollectionId: null,
      recipe: null,
    })
  })

  it('REQ-21: erro de campo do item aparece abaixo do campo', async () => {
    server.use(
      http.post(cardsUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  { path: 'itemCategory', message: 'Categoria inválida.' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    await newItem()
    type('Identificador', 'pocao')
    type('Nome', 'Poção')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.change(field('Categoria'), { target: { value: 'booster' } })
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(field('Categoria')).toHaveAccessibleDescription(
        'Categoria inválida.',
      ),
    )
  })
})

describe('REQ-21: evento aleatório', () => {
  it('REQ-190: orienta a edição dos requisitos descritivos existentes', async () => {
    renderEditor()
    await openCard('Viajante Ferido · Evento aleatório · Publicada')
    expect(listRegion('Requisitos')).toHaveTextContent(
      'Possuir uma Poção de Cura.',
    )
    expect(
      helpText(
        within(listRegion('Requisitos')).getByRole('button', {
          name: 'Ajuda: Requisitos',
        }),
      ),
    ).toHaveTextContent(/requisito/i)
  })

  it('REQ-190: compõe requisitos e passos pelo modal em etapas', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Evento aleatório')
    type('Identificador', 'pedagio')
    type('Título', 'Pedágio')
    type('Coisa boa', 'Passagem livre.')
    type('Coisa ruim', 'Passagem fechada.')
    fireEvent.click(field('Usar regras executáveis'))
    addExecutableRequirement('toll', 'Pagar 5 de ouro.', () => {
      type('Tipo de requisito', 'payGold')
      type('Valor fixo', '5')
    })
    addOutcomeStep('Passos da coisa boa', 'grantReward', () => {
      type('ID da carta', 'fixture.healing-potion')
      type('Cópias', '1')
    })
    addOutcomeStep('Passos da coisa boa', 'drawRewards', () => {
      type('Quantidade', '2')
    })
    addOutcomeStep('Passos da coisa ruim', 'effect', () => {
      type('Descrição do efeito', 'Sem passagem.')
      addActivation()
      type('Tipo de ativação', 'loseGold')
      type('Valor', '3')
    })
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        requirements: [
          { id: 'toll', text: 'Pagar 5 de ouro.', kind: 'payGold', amount: 5 },
        ],
        goodOutcome: {
          text: 'Passagem livre.',
          steps: [
            {
              type: 'grantReward',
              cardId: 'fixture.healing-potion',
              copies: 1,
            },
            { type: 'drawRewards', count: 2 },
          ],
        },
        badOutcome: {
          text: 'Passagem fechada.',
          steps: [
            {
              type: 'effect',
              effect: {
                text: 'Sem passagem.',
                activation: [{ kind: 'loseGold', amount: 3 }],
                duration: { kind: 'immediate' },
                mark: null,
              },
            },
          ],
        },
        escapeThreshold: null,
      }),
    )
  })

  it('REQ-190: abrir e salvar mantém os pagamentos, os desfechos vazios e o limiar padrão', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Carroça na estrada · Evento aleatório · Publicada')
    editRule(rulesGroup('Requisitos executáveis'))
    expect(field('Força')).toHaveValue('2')
    expect(field('Símbolos quaisquer')).toHaveValue('0')
    fireEvent.click(dialogButton('Concluir'))
    type('Título', 'Carroça abandonada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        title: 'Carroça abandonada',
        requirements: executableEventFixture.requirements,
        goodOutcome: executableEventFixture.goodOutcome,
        badOutcome: executableEventFixture.badOutcome,
        escapeThreshold: null,
        noEscape: false,
      }),
    )
  })

  it('REQ-246: o campo de símbolos quaisquer mostra o ícone com o valor atual', async () => {
    renderEditor()
    await openCard('Carroça na estrada · Evento aleatório · Publicada')
    editRule(rulesGroup('Requisitos executáveis'))
    const dialog = within(screen.getByRole('dialog'))
    expect(
      dialog.getByRole('img', { name: '0 símbolos quaisquer' }),
    ).toBeInTheDocument()
    type('Símbolos quaisquer', '2')
    expect(
      dialog.getByRole('img', { name: '2 símbolos quaisquer' }),
    ).toBeInTheDocument()
  })

  it('REQ-190: todo seletor das regras executáveis explica seu efeito', async () => {
    renderEditor()
    await newCard('Evento aleatório')
    fireEvent.click(field('Usar regras executáveis'))
    const withoutHelp: string[] = []
    function audit(prefix: string, value: string): void {
      for (const select of within(screen.getByRole('dialog')).queryAllByRole(
        'combobox',
      )) {
        if (!select.hasAttribute('aria-describedby'))
          withoutHelp.push(
            `${prefix} ${value}: ${(select as HTMLSelectElement).labels[0]?.textContent}`,
          )
      }
    }
    fireEvent.click(
      within(rulesGroup('Requisitos executáveis')).getByRole('button', {
        name: 'Adicionar',
      }),
    )
    type('Identificador do requisito', 'r')
    type('Texto do requisito', 'Requisito.')
    fireEvent.click(dialogButton('Avançar'))
    const kind = field('Tipo de requisito') as HTMLSelectElement
    for (const option of Array.from(kind.options)) {
      type('Tipo de requisito', option.value)
      audit('requisito', option.value)
    }
    fireEvent.click(dialogButton('Fechar'))
    for (const name of ['Passos da coisa boa', 'Passos da coisa ruim']) {
      fireEvent.click(
        within(rulesGroup(name)).getByRole('button', { name: 'Adicionar' }),
      )
      const type_ = field('Tipo de passo') as HTMLSelectElement
      for (const option of Array.from(type_.options)) {
        type('Tipo de passo', option.value)
        audit(`${name} (tipo)`, option.value)
        if (option.value === '') continue
        fireEvent.click(dialogButton('Avançar'))
        audit(name, option.value)
        fireEvent.click(dialogButton('Voltar'))
      }
      fireEvent.click(dialogButton('Fechar'))
    }
    expect(withoutHelp).toEqual([])
  })

  describe('REQ-251: regras executáveis em tabela com etapas', () => {
    async function openRules(): Promise<void> {
      renderEditor()
      await newCard('Evento aleatório')
      fireEvent.click(field('Usar regras executáveis'))
    }
    const rowsIn = (name: string) =>
      within(rulesGroup(name)).getAllByRole('row').slice(1)

    it('REQ-251: as três listas do evento são tabelas, sem "Subir" e "Descer"', async () => {
      await openRules()
      const columns: Record<string, string[]> = {
        'Requisitos executáveis': ['Identificador', 'Texto', 'Tipo', 'Detalhe'],
        'Passos da coisa boa': ['Tipo', 'Detalhe'],
        'Passos da coisa ruim': ['Tipo', 'Detalhe'],
      }
      for (const [name, headers] of Object.entries(columns)) {
        const group = within(rulesGroup(name))
        for (const header of headers)
          expect(
            group.getByRole('columnheader', { name: header }),
          ).toBeInTheDocument()
        expect(group.getByRole('button', { name: 'Adicionar' })).toBeVisible()
        expect(
          group.getByRole('button', { name: 'Como importar' }),
        ).toBeVisible()
        expect(group.getByLabelText('Importar JSON')).toBeInTheDocument()
        expect(group.queryByRole('button', { name: 'Subir' })).toBeNull()
        expect(group.queryByRole('button', { name: 'Descer' })).toBeNull()
      }
    })

    it('REQ-251: requisito tem as etapas Descrição e Configuração; Avançar exige identificador e texto', async () => {
      await openRules()
      fireEvent.click(
        within(rulesGroup('Requisitos executáveis')).getByRole('button', {
          name: 'Adicionar',
        }),
      )
      expect(
        screen.getByRole('dialog', { name: 'Adicionar requisito' }),
      ).toBeVisible()
      const steps = within(screen.getByRole('list', { name: 'Etapas' }))
      expect(
        steps.getAllByRole('listitem').map((item) => item.textContent),
      ).toEqual(['1Descrição', '2Configuração'])
      expect(dialogButton('Avançar')).toBeDisabled()
      type('Identificador do requisito', 'palpite')
      expect(dialogButton('Avançar')).toBeDisabled()
      type('Texto do requisito', 'Pague 1 Sorte.')
      expect(dialogButton('Avançar')).toBeEnabled()
      expect(
        within(screen.getByRole('dialog')).queryByLabelText(
          'Tipo de requisito',
        ),
      ).toBeNull()
      fireEvent.click(dialogButton('Avançar'))
      expect(field('Tipo de requisito')).toBeVisible()
      expect(
        within(screen.getByRole('dialog')).queryByLabelText(
          'Identificador do requisito',
        ),
      ).toBeNull()
      expect(dialogButton('Concluir')).toBeDisabled()
    })

    it('REQ-251: o resumo à direita e a coluna Detalhe mostram os campos preenchidos', async () => {
      await openRules()
      addExecutableRequirement('toll', 'Pagar 5 de ouro.', () => {
        type('Tipo de requisito', 'payGold')
        const summary = within(screen.getByRole('dialog')).getByRole('region', {
          name: 'Resumo do requisito',
        })
        type('Valor fixo', '5')
        expect(summary).toHaveTextContent('Valor: 5')
      })
      const cells = within(rowsIn('Requisitos executáveis')[0]).getAllByRole(
        'cell',
      )
      expect(cells.map((cell) => cell.textContent)).toEqual(
        expect.arrayContaining([
          'toll',
          'Pagar 5 de ouro.',
          'Pagar ouro',
          'Valor: 5',
        ]),
      )
    })

    it('REQ-251: passo tem as etapas Tipo e Configuração; Avançar exige o tipo', async () => {
      await openRules()
      fireEvent.click(
        within(rulesGroup('Passos da coisa boa')).getByRole('button', {
          name: 'Adicionar',
        }),
      )
      expect(
        screen.getByRole('dialog', { name: 'Adicionar passo' }),
      ).toBeVisible()
      expect(
        within(screen.getByRole('list', { name: 'Etapas' }))
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['1Tipo', '2Configuração'])
      expect(dialogButton('Avançar')).toBeDisabled()
      type('Tipo de passo', 'grantReward')
      fireEvent.click(dialogButton('Avançar'))
      const dialog = within(screen.getByRole('dialog'))
      expect(dialog.queryByLabelText('Tipo de passo')).toBeNull()
      expect(field('ID da carta')).toBeVisible()
      expect(field('Cópias')).toBeVisible()
      type('ID da carta', 'fixture.healing-potion')
      const summary = dialog.getByRole('region', { name: 'Resumo do passo' })
      expect(summary).toHaveTextContent('ID da carta: fixture.healing-potion')
      expect(summary).toHaveTextContent('Cópias: 1')
      fireEvent.click(dialogButton('Concluir'))
      expect(
        within(rowsIn('Passos da coisa boa')[0])
          .getAllByRole('cell')
          .map((cell) => cell.textContent),
      ).toEqual(
        expect.arrayContaining([
          'Conceder cópias de uma carta',
          'ID da carta: fixture.healing-potion · Cópias: 1',
        ]),
      )
    })

    it('REQ-251: "Voltar" mantém o que foi digitado e "Fechar" não grava o item', async () => {
      await openRules()
      fireEvent.click(
        within(rulesGroup('Requisitos executáveis')).getByRole('button', {
          name: 'Adicionar',
        }),
      )
      type('Identificador do requisito', 'x')
      type('Texto do requisito', 'Texto.')
      fireEvent.click(dialogButton('Avançar'))
      fireEvent.click(dialogButton('Voltar'))
      expect(field('Identificador do requisito')).toHaveValue('x')
      fireEvent.click(dialogButton('Fechar'))
      expect(rowsIn('Requisitos executáveis')).toHaveLength(0)
    })

    it('REQ-251: "Ver" abre os campos só para leitura e "Remover" pede confirmação', async () => {
      await openRules()
      addExecutableRequirement('toll', 'Pagar 5 de ouro.', () => {
        type('Tipo de requisito', 'payGold')
      })
      const row = () => rowsIn('Requisitos executáveis')[0]
      fireEvent.click(within(row()).getByRole('button', { name: 'Ver' }))
      const dialog = within(
        screen.getByRole('dialog', { name: 'Ver requisito' }),
      )
      expect(dialog.getByText('Pagar 5 de ouro.')).toBeVisible()
      fireEvent.click(dialogButton('Fechar'))
      fireEvent.click(within(row()).getByRole('button', { name: 'Remover' }))
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar remoção' }))
      expect(rowsIn('Requisitos executáveis')).toHaveLength(0)
    })

    it('REQ-251: "Importar JSON" aceita um requisito e recusa um objeto inválido', async () => {
      await openRules()
      const group = within(rulesGroup('Requisitos executáveis'))
      const send = (content: unknown) =>
        fireEvent.change(group.getByLabelText('Importar JSON'), {
          target: {
            files: [
              new File([JSON.stringify(content)], 'requisitos.json', {
                type: 'application/json',
              }),
            ],
          },
        })
      send([{ id: 'toll', text: 'Pagar 5 de ouro.', kind: 'nope' }])
      expect(await group.findByRole('alert')).toHaveTextContent('Item 1')
      send([
        { id: 'toll', text: 'Pagar 5 de ouro.', kind: 'payGold', amount: 5 },
      ])
      fireEvent.click(await screen.findByRole('button', { name: 'Importar' }))
      expect(rowsIn('Requisitos executáveis')).toHaveLength(1)
      fireEvent.click(group.getByRole('button', { name: 'Como importar' }))
      expect(
        screen.getByRole('dialog', {
          name: 'Como importar requisitos executáveis',
        }),
      ).toHaveTextContent('"kind"')
    })
  })

  it('REQ-21: evento aleatório da lista abre o formulário com os valores recebidos', async () => {
    renderEditor()
    await openCard('Viajante Ferido · Evento aleatório · Publicada')
    expect(field('Identificador')).toHaveValue('wounded-traveler')
    expect(field('Título')).toHaveValue('Viajante Ferido')
    expect(field('Texto de ambientação')).toHaveValue(
      'Um estranho jaz à beira da trilha.',
    )
    expect(listRegion('Requisitos')).toHaveTextContent(
      'Possuir uma Poção de Cura.',
    )
    expect(field('Coisa boa')).toHaveValue(
      'O viajante agradece e revela um atalho.',
    )
    expect(field('Coisa ruim')).toHaveValue(
      'Era uma emboscada; o grupo perde suprimentos.',
    )
    expect(field('Sem fuga')).not.toBeChecked()
  })

  it('REQ-21: "Nova carta" de evento aleatório só salva com o formato completo e envia o corpo', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Evento aleatório')
    expect(saveButton()).toBeDisabled()
    type('Identificador', 'ponte')
    type('Título', 'Ponte Quebrada')
    type('Coisa boa', 'O grupo atravessa.')
    expect(saveButton()).toBeDisabled()
    type('Coisa ruim', 'Alguém cai no rio.')
    expect(saveButton()).toBeEnabled()
    addRequirement('Ter uma corda.')
    fireEvent.click(field('Sem fuga'))
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'ponte',
      type: 'randomEvent',
      title: 'Ponte Quebrada',
      flavorText: null,
      requirements: [{ text: 'Ter uma corda.' }],
      goodOutcome: { text: 'O grupo atravessa.' },
      badOutcome: { text: 'Alguém cai no rio.' },
      noEscape: true,
    })
  })

  it('REQ-21: erro em requisito e em resultado aparece no campo do caminho', async () => {
    server.use(
      http.post(cardsUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  { path: 'requirements.0.text', message: 'Texto vazio.' },
                  { path: 'goodOutcome.text', message: 'Muito longo.' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await newCard('Evento aleatório')
    type('Identificador', 'ponte')
    type('Título', 'Ponte')
    type('Coisa boa', 'Bom.')
    type('Coisa ruim', 'Ruim.')
    addRequirement('Algo.')
    fireEvent.click(saveButton())
    await waitFor(() => expect(form()).toHaveTextContent('Texto vazio.'))
    expect(form()).not.toHaveTextContent('requirements.0.text')
    expect(field('Coisa boa')).toHaveAccessibleDescription('Muito longo.')
    expect(listRegion('Requisitos')).toHaveTextContent('Algo.')
  })
})

describe('REQ-21: evento de combate', () => {
  async function newCombat(): Promise<void> {
    renderEditor()
    await newCard('Evento de combate')
    type('Identificador', 'emboscada')
    type('Título', 'Emboscada')
    type('Coisa boa', 'Vitória.')
    type('Coisa ruim', 'Derrota.')
  }

  function addEnemy(): void {
    const enemies = within(form()).getByRole('group', { name: 'Inimigos' })
    const add = within(enemies).getAllByRole('button', { name: 'Adicionar' })
    // o último "Adicionar" do grupo é o da lista de inimigos
    fireEvent.click(add[add.length - 1])
  }

  it('REQ-21: evento de combate da lista abre o formulário com os inimigos recebidos', async () => {
    renderEditor()
    await openCard('Lobos Uivantes · Evento de combate · Publicada')
    expect(field('Identificador')).toHaveValue('howling-wolves')
    expect(field('Título')).toHaveValue('Lobos Uivantes')
    expect(field('Nome do inimigo 1')).toHaveValue('Lobo Cinzento')
    expect(field('Texto de ambientação do inimigo 1')).toHaveValue('')
    expect(field('Quantidade do inimigo 1')).toHaveValue('2')
    const types = within(form()).getByRole('group', {
      name: 'Tipos do inimigo 1',
    })
    expect(within(types).getByLabelText('Fera')).toBeChecked()
    expect(within(types).getByLabelText('Planta')).not.toBeChecked()
    expect(field('Criatura do inimigo 1')).toHaveValue('Lobo')
    expect(field('Categoria do inimigo 1')).toHaveValue('common')
    expect(field('Elemento do inimigo 1')).toHaveValue('')
    expect(
      within(field('Elemento do inimigo 1')).getByRole('option', {
        name: 'Sem elemento',
      }),
    ).toBeInTheDocument()
    expect(field('Vida do inimigo 1')).toHaveValue('6')
    expect(field('Ataque do inimigo 1')).toHaveValue('2')
    expect(field('Celeridade do inimigo 1')).toHaveValue('3')
    expect(field('Reflexão do inimigo 1')).toHaveValue('0')
    expect(field('Vigor do inimigo 1')).toHaveValue('')
    expect(field('Comportamento do inimigo 1')).toHaveValue('aggressive')
    expect(field('Coisa boa')).toHaveValue(
      'Os lobos fogem e deixam peles para trás.',
    )
    expect(field('Sem fuga')).not.toBeChecked()
  })

  it('REQ-21: inimigo novo exige nome, criatura, categoria, comportamento e números em formato', async () => {
    await newCombat()
    expect(saveButton()).toBeEnabled()
    addEnemy()
    expect(saveButton()).toBeDisabled()
    type('Nome do inimigo 1', 'Bandido')
    type('Criatura do inimigo 1', 'Humano')
    fireEvent.change(field('Categoria do inimigo 1'), {
      target: { value: 'common' },
    })
    fireEvent.change(field('Comportamento do inimigo 1'), {
      target: { value: 'hunter' },
    })
    type('Vida do inimigo 1', '5')
    expect(saveButton()).toBeEnabled()
    type('Ataque do inimigo 1', 'x')
    expect(saveButton()).toBeDisabled()
    type('Ataque do inimigo 1', '1')
    type('Vigor do inimigo 1', 'dois')
    expect(saveButton()).toBeDisabled()
    type('Vigor do inimigo 1', '')
    expect(saveButton()).toBeEnabled()
    const abilities = within(form()).getByRole('group', {
      name: 'Habilidades do inimigo 1',
    })
    addRule(abilities, 'Causa 2 de dano.', 'Golpe')
    expect(saveButton()).toBeEnabled()
  })

  it('REQ-21: "Salvar rascunho" envia os inimigos (vazios viram null, tipos na ordem do glossário)', async () => {
    const bodies = recordBodies()
    await newCombat()
    addEnemy()
    type('Nome do inimigo 1', 'Bandido')
    type('Quantidade do inimigo 1', '3')
    const types = within(form()).getByRole('group', {
      name: 'Tipos do inimigo 1',
    })
    fireEvent.click(within(types).getByLabelText('Morto-vivo'))
    fireEvent.click(within(types).getByLabelText('Humanoide'))
    type('Criatura do inimigo 1', 'Humano')
    fireEvent.change(field('Categoria do inimigo 1'), {
      target: { value: 'elite' },
    })
    fireEvent.change(field('Elemento do inimigo 1'), {
      target: { value: 'fire' },
    })
    type('Vida do inimigo 1', '8')
    type('Defesa do inimigo 1', '2')
    type('Vigor do inimigo 1', '4')
    fireEvent.change(field('Comportamento do inimigo 1'), {
      target: { value: 'defensive' },
    })
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'emboscada',
      type: 'combatEvent',
      title: 'Emboscada',
      flavorText: null,
      enemies: [
        {
          name: 'Bandido',
          flavorText: null,
          count: 3,
          enemyTypes: ['humanoid', 'undead'],
          creature: 'Humano',
          enemyCategory: 'elite',
          element: 'fire',
          health: 8,
          modifiers: {
            attack: 0,
            defense: 2,
            accuracy: 0,
            evasion: 0,
            celerity: 0,
            piercing: 0,
            reflection: 0,
          },
          vigor: 4,
          abilities: [],
          behavior: 'defensive',
        },
      ],
      goodOutcome: { text: 'Vitória.' },
      badOutcome: { text: 'Derrota.' },
      noEscape: false,
    })
  })

  it('REQ-255: "Coisa boa" e "Coisa ruim" em branco não desabilitam "Salvar rascunho" e saem como desfecho vazio', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Evento de combate')
    type('Identificador', 'passagem')
    type('Título', 'Passagem')
    expect(field('Coisa boa')).toHaveValue('')
    expect(field('Coisa ruim')).toHaveValue('')
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0]?.body).toMatchObject({
      type: 'combatEvent',
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
  })

  it('REQ-255: só "Coisa ruim" em branco grava o desfecho vazio e mantém o texto da vitória', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Evento de combate')
    type('Identificador', 'passagem')
    type('Título', 'Passagem')
    type('Coisa boa', 'Vitória.')
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]?.body).toMatchObject({
      goodOutcome: { text: 'Vitória.' },
      badOutcome: { text: '', steps: [] },
    })
  })

  it('REQ-255: no evento aleatório os dois desfechos continuam obrigatórios', async () => {
    renderEditor()
    await newCard('Evento aleatório')
    type('Identificador', 'ponte')
    type('Título', 'Ponte')
    addRequirement('Algo.')
    expect(saveButton()).toBeDisabled()
    type('Coisa boa', 'Bom.')
    expect(saveButton()).toBeDisabled()
    type('Coisa ruim', 'Ruim.')
    expect(saveButton()).toBeEnabled()
  })

  it('REQ-21: lista de inimigos tem "Subir" e "Remover"', async () => {
    renderEditor()
    await openCard('Lobos Uivantes · Evento de combate · Publicada')
    addEnemy()
    type('Nome do inimigo 2', 'Alfa')
    const enemyItems = () =>
      within(
        within(form()).getByRole('group', { name: 'Inimigos' }),
      ).getAllByRole('listitem')
    const ownButton = (item: HTMLElement, name: string) => {
      const buttons = within(item).getAllByRole('button', { name })
      return buttons[buttons.length - 1]
    }
    fireEvent.click(ownButton(enemyItems()[1], 'Subir'))
    expect(field('Nome do inimigo 1')).toHaveValue('Alfa')
    expect(field('Nome do inimigo 2')).toHaveValue('Lobo Cinzento')
    fireEvent.click(ownButton(enemyItems()[0], 'Remover'))
    expect(field('Nome do inimigo 1')).toHaveValue('Lobo Cinzento')
    expect(within(form()).queryByLabelText('Nome do inimigo 2')).toBeNull()
  })

  it('REQ-21: erro dentro de um inimigo aparece no campo do caminho', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  {
                    path: 'enemies.0.modifiers.attack',
                    message: 'Use um número inteiro.',
                  },
                  { path: 'enemies.0.enemyTypes', message: 'Escolha um tipo.' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Lobos Uivantes · Evento de combate · Publicada')
    type('Ataque do inimigo 1', '2.5')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Conteúdo inválido.'),
    )
    expect(field('Ataque do inimigo 1')).toHaveAccessibleDescription(
      'Use um número inteiro.',
    )
    expect(
      within(form()).getByRole('group', { name: 'Tipos do inimigo 1' }),
    ).toHaveAccessibleDescription('Escolha um tipo.')
    expect(field('Ataque do inimigo 1')).toHaveValue('2.5')
  })
})

describe('REQ-23: publicar, duplicar e excluir', () => {
  const duplicateButton = () =>
    within(form()).getByRole('button', { name: 'Duplicar' })
  const deleteButton = () =>
    within(form()).getByRole('button', { name: 'Excluir carta' })

  async function savedDraft(): Promise<void> {
    const router = renderEditor()
    await router.navigate('/lab/editor/colecoes/fixture/cartas/bosque.forca')
    await waitFor(() => expect(publishButton()).toBeEnabled())
  }

  it('REQ-23 e REQ-187: publicação direta exige uma carta nova completa', async () => {
    renderEditor()
    await newCard('Atributo')
    expect(publishButton()).toBeDisabled()
    expect(duplicateButton()).toBeDisabled()
    expect(deleteButton()).toBeDisabled()
    fillForca('forca')
    expect(publishButton()).toBeEnabled()
    expect(duplicateButton()).toBeDisabled()
    expect(deleteButton()).toBeDisabled()
  })

  it('REQ-23: carta publicada não tem "Publicar" habilitado', async () => {
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    expect(publishButton()).toBeDisabled()
    expect(duplicateButton()).toBeEnabled()
  })

  it('REQ-23: "Publicar" pede confirmação; "Cancelar" fecha sem publicar', async () => {
    const bodies = recordBodies()
    await savedDraft()
    fireEvent.click(publishButton())
    const dialog = screen.getByRole('dialog', { name: 'Publicar “Força”?' })
    expect(dialog).toHaveTextContent(
      'Depois de publicada, a carta entra no catálogo e nas partidas, e o identificador não pode mais mudar.',
    )
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    ).toHaveFocus()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(bodies.filter((b) => b.url.endsWith('/publish'))).toEqual([])
  })

  it('REQ-23: publicar confirmado passa a "Publicada" e mostra "Carta publicada."', async () => {
    const urls: string[] = []
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') urls.push(request.url)
    })
    await savedDraft()
    fireEvent.click(publishButton())
    const dialog = screen.getByRole('dialog', { name: 'Publicar “Força”?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta publicada.'),
    )
    expect(urls).toContain(
      'http://localhost:3000/lab/content/cards/bosque.forca/publish',
    )
    expect(within(form()).getByText('Situação: Publicada'))
    expect(field('Identificador')).toHaveAttribute('readonly')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('REQ-23: CONTENT_INVALID ao publicar mostra os erros e a carta continua em rascunho', async () => {
    server.use(
      http.post(`${cardUrl}/publish`, () =>
        HttpResponse.json(forcaSorteInvalidFixture, { status: 400 }),
      ),
    )
    await savedDraft()
    fireEvent.click(publishButton())
    fireEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Publicar “Força”?' }),
      ).getByRole('button', { name: 'Publicar' }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Conteúdo inválido.'),
    )
    const attributes = within(form()).getByRole('group', { name: 'Atributos' })
    const text = forcaSorteInvalidFixture.error.details.fields[0].message
    expect(attributes).toHaveAttribute(
      'aria-describedby',
      within(form()).getByText(text).id,
    )
    expect(within(form()).getByText('Situação: Rascunho'))
  })

  it('REQ-23: "Duplicar" abre o rascunho criado pelo backend e mostra "Cópia criada."', async () => {
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    fireEvent.click(duplicateButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Cópia criada.'),
    )
    expect(field('Identificador')).toHaveValue('forca-bruta-copia')
    expect(field('Identificador')).not.toHaveAttribute('readonly')
    expect(field('Nome')).toHaveValue('Força Bruta')
    expect(within(form()).getByText('Situação: Rascunho'))
  })

  it('REQ-23: "Excluir carta" pede confirmação; confirmado, fecha o formulário, consulta a lista e mostra "Carta excluída."', async () => {
    let listCalls = 0
    server.use(
      http.get(cardsUrl, () => {
        listCalls += 1
        return HttpResponse.json(fixtureEditorListFixture)
      }),
    )
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    const before = listCalls
    fireEvent.click(deleteButton())
    const dialog = screen.getByRole('dialog', { name: 'Excluir “Força”?' })
    expect(dialog).toHaveTextContent(
      'A carta será apagada. Não dá para desfazer.',
    )
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    ).toHaveFocus()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta excluída.'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Carta' })).toBeNull(),
    )
    await waitFor(() => expect(listCalls).toBeGreaterThan(before))
  })

  it('REQ-23: "Cancelar" na exclusão não apaga', async () => {
    let deletes = 0
    server.use(
      http.delete(cardUrl, () => {
        deletes += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    fireEvent.click(deleteButton())
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(deletes).toBe(0)
    expect(form()).toBeInTheDocument()
  })

  it('REQ-23: 409 CONTENT_IN_USE mostra a message e nada é apagado', async () => {
    server.use(
      http.delete(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_IN_USE',
              message:
                'Este conteúdo é usado por algum save e não pode ser apagado.',
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    fireEvent.click(deleteButton())
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Excluir',
      }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'Este conteúdo é usado por algum save e não pode ser apagado.',
      ),
    )
    expect(field('Nome')).toHaveValue('Força')
  })
})

describe('REQ-31: Carta de Dimensão e forma das setas', () => {
  it('REQ-97: edita, reordena e reabre as listas salvas, destacando a referência inválida', async () => {
    let card = {
      ...circulationDimension,
      id: 'fixture.test-dimension',
      collectionId: 'fixture',
    }
    let saved: unknown
    let reject = true
    server.use(
      http.get('*/lab/content/cards/fixture.test-dimension', () =>
        HttpResponse.json({ status: 'published', card }),
      ),
      http.put(
        '*/lab/content/cards/fixture.test-dimension',
        async ({ request }) => {
          saved = await request.json()
          if (reject) {
            return HttpResponse.json(
              {
                error: {
                  code: 'CONTENT_INVALID',
                  message: 'Referência inválida.',
                  details: {
                    fields: [
                      {
                        path: 'reprintCollectionIds.0',
                        message: 'Coleção própria.',
                      },
                    ],
                  },
                },
              },
              { status: 400 },
            )
          }
          card = { ...card, ...(saved as typeof card) }
          return HttpResponse.json({ status: 'published', card })
        },
      ),
    )
    renderEditor()
    const dimensionName = 'Dimensão de Teste · Dimensão · Publicada'
    await openCard(dimensionName)
    const extended = within(listRegion('Coleções estendidas'))
    expect(listRegion('Coleções estendidas')).toHaveTextContent(
      circulationDimension.extendedCollectionIds[0],
    )
    fireEvent.click(
      extended.getByRole('button', { name: 'Adicionar coleção estendida' }),
    )
    type('ID da coleção', 'older')
    fireEvent.click(extended.getByRole('button', { name: 'Confirmar' }))
    fireEvent.click(saveButton())
    await waitFor(() => expect(form()).toHaveTextContent('Coleção própria.'))
    reject = false
    const reprint = within(listRegion('Reprints'))
    fireEvent.click(
      reprint.getByRole('button', {
        name: `Editar reprint ${circulationDimension.reprintCollectionIds[0]}`,
      }),
    )
    type('ID da coleção', 'another')
    fireEvent.click(reprint.getByRole('button', { name: 'Confirmar' }))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    expect(saved).toMatchObject({
      extendedCollectionIds: [
        ...circulationDimension.extendedCollectionIds,
        'older',
      ],
      reprintCollectionIds: ['another'],
    })
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    await openCard(dimensionName)
    expect(listRegion('Coleções estendidas')).toHaveTextContent('older')
    expect(listRegion('Reprints')).toHaveTextContent('another')
  })

  it('REQ-31: Carta de Dimensão da lista abre o formulário dela, com a pré-visualização', async () => {
    renderEditor()
    await openCard('Dimensão de Teste · Dimensão · Publicada')
    expect(field('Identificador')).toHaveValue('test-dimension')
    expect(field('Nome')).toHaveValue('Dimensão de Teste')
    expect(field('Texto de ambientação')).toHaveValue('')
    expect(field('Ordem de lançamento')).toHaveValue('1')
    expect(field('Zona de chegada')).toHaveValue('Porto Cinzento')
    expect(
      within(form()).getByRole('group', { name: 'Efeitos' }),
    ).toBeInTheDocument()
  })

  it('REQ-31: Carta de Dimensão nova vai com o número, a zona vazia como null e os efeitos', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Dimensão')
    type('Identificador', 'nova')
    type('Nome', 'Nova Dimensão')
    type('Ordem de lançamento', 'dois')
    expect(saveButton()).toBeDisabled()
    type('Ordem de lançamento', '2')
    expect(saveButton()).toBeEnabled()
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    addRule(effects, 'Chove sempre.')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'nova',
      type: 'dimension',
      completion: null,
      name: 'Nova Dimensão',
      flavorText: null,
      releaseOrder: 2,
      arrivalZoneTitle: null,
      extendedCollectionIds: [],
      reprintCollectionIds: [],
      effects: [
        {
          trigger: null,
          cost: [],
          activation: [],
          duration: { kind: 'immediate' },
          text: 'Chove sempre.',
          polarity: 'positive',
        },
      ],
      rewardDecks: [],
    })
  })

  it.each(['forest', 'rural', 'inhabited', 'urban'])(
    'REQ-193: sorteia setas válidas em %s e fixa quatro ao mudar para Urbana',
    async (zoneType) => {
      renderEditor()
      await newCard('Zona')
      type('Tipo de zona', zoneType)
      const arrows = within(rulesGroup('Setas de conexão'))
      const random = vi.spyOn(crypto, 'getRandomValues')
      try {
        for (const value of [0, 0.25, 0.5, 0.99]) {
          random.mockReturnValue(Uint32Array.of(Math.floor(value * 2 ** 32)))
          fireEvent.click(arrows.getByRole('button', { name: 'Sortear setas' }))
          expect(arrows.getAllByRole('button', { pressed: true })).toHaveLength(
            zoneType === 'urban' ? 4 : Math.floor(value * 4) + 1,
          )
        }
        type('Tipo de zona', 'urban')
        const active = arrows.getAllByRole('button', { pressed: true })
        expect(active).toHaveLength(4)
        active.forEach((button) => expect(button).toBeDisabled())
      } finally {
        random.mockRestore()
      }
    },
  )

  it('REQ-31 e REQ-188: a forma escolhida para duas setas vai no corpo', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Zona')
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'forest' } })
    type('Local', 'Cidade')
    fireEvent.click(
      within(rulesGroup('Setas de conexão')).getByRole('button', {
        name: 'Leste',
      }),
    )
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      arrowLayout: 'corner',
      arrowSides: ['north', 'east'],
    })
  })

  it('REQ-31 e REQ-188: mudar para uma seta envia arrowLayout null', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Bosque Sussurrante · Zona · Publicada')
    fireEvent.click(
      within(rulesGroup('Setas de conexão')).getByRole('button', {
        name: 'Sul',
      }),
    )
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      arrowLayout: null,
      arrowSides: ['north'],
    })
  })
})

describe('REQ-49: ferramentas e decks de recompensas no editor', () => {
  const zoneLabels = [
    'Montanhosa',
    'Florestal',
    'Costeira',
    'Lacustre',
    'Pantanosa',
    'Campestre',
    'Desértica',
    'Vulcânica',
    'Fluvial',
    'Subterrânea',
    'Urbana',
    'Rural',
    'Habitada',
    'Fortificada',
    'Religiosa',
    'Industrial',
  ]
  const follows = (a: Element, b: Element): boolean =>
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

  it('REQ-49: item mostra, depois de "Efeitos", "Tipo de ferramenta", "Vasculha em" (16 tipos) e "Coletada com" com os valores recebidos', async () => {
    renderEditor()
    await openCard('Vara de Pesca · Item · Publicada')
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    const tool = field('Tipo de ferramenta')
    const zones = within(form()).getByRole('group', { name: 'Vasculha em' })
    const collected = field('Coletada com')
    expect(follows(effects, tool)).toBe(true)
    expect(follows(tool, zones)).toBe(true)
    expect(follows(zones, collected)).toBe(true)
    expect(tool).toHaveValue('fishing-rod')
    expect(collected).toHaveValue('')
    const boxes = within(zones).getAllByRole('checkbox')
    expect(boxes.map((b) => b.closest('label')?.textContent)).toEqual(
      zoneLabels,
    )
    expect(
      boxes
        .filter((b) => (b as HTMLInputElement).checked)
        .map((b) => b.closest('label')?.textContent),
    ).toEqual(['Costeira', 'Lacustre', 'Fluvial', 'Urbana'])
  })

  it('REQ-49: item envia ferramenta, tipos na ordem do glossário e "Coletada com"; vazios vão como null', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Peixe Prateado · Item · Publicada')
    expect(field('Coletada com')).toHaveValue('fishing-rod')
    type('Tipo de ferramenta', 'net')
    const zones = within(form()).getByRole('group', { name: 'Vasculha em' })
    fireEvent.click(within(zones).getByLabelText('Urbana'))
    fireEvent.click(within(zones).getByLabelText('Costeira'))
    type('Coletada com', '')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      toolKind: 'net',
      scavengeZoneTypes: ['coastal', 'urban'],
      scavengeTool: null,
    })
  })

  it('REQ-49: equipamento tem "Coletada com" depois de "Ajuste de preço" e o envia', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Elmo de Ferro · Equipamento · Publicada')
    const collected = field('Coletada com')
    expect(follows(field('Ajuste de preço'), collected)).toBe(true)
    expect(collected).toHaveValue('')
    type('Coletada com', 'pickaxe')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({ scavengeTool: 'pickaxe' })
  })

  it('REQ-49: Carta de Dimensão mostra "Decks de recompensas" depois de "Efeitos" com os decks recebidos', async () => {
    renderEditor()
    await openCard('Dimensão de Teste · Dimensão · Publicada')
    const effects = within(form()).getByRole('group', { name: 'Efeitos' })
    const decks = within(form()).getByRole('group', {
      name: 'Decks de recompensas',
    })
    expect(follows(effects, decks)).toBe(true)
    expect(within(decks).getByLabelText('Tipo de zona do deck 1')).toHaveValue(
      'urban',
    )
    const cardsGroup = within(decks).getByRole('group', {
      name: 'Cartas do deck 1',
    })
    expect(within(cardsGroup).getByLabelText('Carta 1 do deck 1')).toHaveValue(
      'fixture.silver-fish',
    )
    expect(
      within(cardsGroup).getByLabelText('Cópias da carta 3 do deck 1'),
    ).toHaveValue('2')
  })

  it('REQ-49: decks e cartas novos exigem tipo, id e cópias em formato e vão no corpo', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Dimensão')
    type('Identificador', 'nova')
    type('Nome', 'Nova Dimensão')
    type('Ordem de lançamento', '2')
    const decks = within(form()).getByRole('group', {
      name: 'Decks de recompensas',
    })
    fireEvent.click(
      within(decks).getAllByRole('button', { name: 'Adicionar' }).at(-1)!,
    )
    expect(saveButton()).toBeDisabled()
    fireEvent.change(within(decks).getByLabelText('Tipo de zona do deck 1'), {
      target: { value: 'coastal' },
    })
    const cardsGroup = within(decks).getByRole('group', {
      name: 'Cartas do deck 1',
    })
    fireEvent.click(
      within(cardsGroup).getByRole('button', { name: 'Adicionar' }),
    )
    fireEvent.change(within(cardsGroup).getByLabelText('Carta 1 do deck 1'), {
      target: { value: 'fixture.silver-fish' },
    })
    fireEvent.change(
      within(cardsGroup).getByLabelText('Cópias da carta 1 do deck 1'),
      { target: { value: 'três' } },
    )
    expect(saveButton()).toBeDisabled()
    fireEvent.change(
      within(cardsGroup).getByLabelText('Cópias da carta 1 do deck 1'),
      { target: { value: '3' } },
    )
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      rewardDecks: [
        {
          zoneType: 'coastal',
          cards: [{ cardId: 'fixture.silver-fish', copies: 3 }],
        },
      ],
    })
  })

  it('REQ-49: erros pelo caminho vão para o tipo do deck e as cópias da carta', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  {
                    path: 'rewardDecks.0.cards.1.copies',
                    message: 'Cópias inválidas.',
                  },
                  {
                    path: 'rewardDecks.0.zoneType',
                    message: 'Tipo repetido.',
                  },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Dimensão de Teste · Dimensão · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(field('Cópias da carta 2 do deck 1')).toHaveAccessibleDescription(
        'Cópias inválidas.',
      ),
    )
    expect(field('Tipo de zona do deck 1')).toHaveAccessibleDescription(
      'Tipo repetido.',
    )
  })

  it('REQ-49: erros de "toolKind" e "scavengeZoneTypes" aparecem nos campos do item', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  { path: 'toolKind', message: 'Use kebab-case.' },
                  {
                    path: 'scavengeZoneTypes',
                    message: 'Ferramenta sem tipo de zona.',
                  },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderEditor()
    await openCard('Vara de Pesca · Item · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(field('Tipo de ferramenta')).toHaveAccessibleDescription(
        'Use kebab-case.',
      ),
    )
    expect(
      within(form()).getByRole('group', { name: 'Vasculha em' }),
    ).toHaveAccessibleDescription('Ferramenta sem tipo de zona.')
  })
})

it('REQ-56: links MSW publication rejection to the legacy card reference in the zone deck', async () => {
  renderEditor()
  await openCard('Dimensão com evento legado · Dimensão · Rascunho')
  fireEvent.click(within(form()).getByRole('button', { name: 'Publicar' }))
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Publicar',
    }),
  )
  const reference = within(
    within(form()).getByRole('group', { name: 'Decks de eventos' }),
  ).getByLabelText('Carta 1 do deck 1 de eventos')
  await waitFor(() =>
    expect(reference).toHaveAccessibleDescription(
      'Use um evento aleatório com regras executáveis.',
    ),
  )
  expect(reference).toHaveValue('fixture.wounded-traveler')
  expect(within(form()).getByText('Situação: Rascunho')).toBeVisible()
})

it('REQ-60: sends executable combat content and links an indexed MSW refusal', async () => {
  const card = { ...executableCombatCardFixture, id: 'fixture.howling-wolves' }
  const sent = vi.fn()
  server.use(
    http.get(cardUrl, () => HttpResponse.json({ card, status: 'published' })),
    http.put(cardUrl, async ({ request }) => {
      sent(await request.json())
      return HttpResponse.json(
        {
          error: {
            code: 'CONTENT_INVALID',
            message: 'Conteúdo inválido.',
            details: {
              fields: [
                {
                  path: 'enemies.0.abilities.0.channel.chargesRequired',
                  message: 'Número de cargas inválido.',
                },
              ],
            },
          },
        },
        { status: 400 },
      )
    }),
  )
  renderEditor()
  await openCard('Lobos Uivantes · Evento de combate · Publicada')
  const abilities = rulesGroup('Habilidades do inimigo 1')
  editRule(abilities, 2)
  type('Forma', 'channeled')
  type('Cargas necessárias', '3')
  goToStep()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await within(abilities).findByText(/Número de cargas inválido/)
  expect(within(abilities).getAllByRole('row')[1]).toHaveAccessibleDescription(
    /Número de cargas inválido/,
  )
  editRule(abilities, 2)
  expect(field('Cargas necessárias')).toHaveValue(3)
  expect(sent).toHaveBeenCalledWith(
    expect.objectContaining({
      escapeThreshold: 0,
      goodOutcome: card.goodOutcome,
      badOutcome: card.badOutcome,
      enemies: [
        expect.objectContaining({
          abilities: [
            {
              ...card.enemies[0].abilities[0],
              form: 'channeled',
              channel: { chargesRequired: 3, releaseForm: 'targeted' },
            },
          ],
        }),
      ],
    }),
  )
})

it('REQ-70 opens a zone quest draft with editable stages', async () => {
  const bodies = recordBodies()
  renderEditor()
  await newCard('Missão de zona')
  type('Identificador', 'help-at-the-port-ui')
  type('Título', 'Ajuda no Porto')
  type('Resumo', 'Socorra o viajante')
  const stages = screen.getByRole('group', { name: 'Etapas da missão' })
  fireEvent.click(within(stages).getByRole('button', { name: 'Adicionar' }))
  type('Tipo de etapa', 'randomEvent')
  type('Texto da etapa', 'Ajude o viajante')
  type('Identificar destino por', 'zoneTitle')
  type('Título da zona de destino', 'Porto')
  type('ID do evento da coleção', 'fixture.road-ambush')
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Adicionar etapa' })).getByRole(
      'button',
      { name: 'Concluir' },
    ),
  )
  fireEvent.click(saveButton())
  const [row] = await waitFor(() => {
    const rows = within(stages).getAllByRole('row').slice(1)
    expect(rows[0]).toHaveAccessibleDescription(
      expect.stringMatching(/deve ser um evento aleatório executável/),
    )
    return rows
  })
  expect(bodies[0].body).not.toHaveProperty('imageUrl')
  fireEvent.click(within(row).getByRole('button', { name: 'Editar' }))
  type('ID do evento da coleção', 'fixture.wounded-traveler')
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Editar etapa' })).getByRole(
      'button',
      { name: 'Concluir' },
    ),
  )
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent(/salv/i))
})

describe('REQ-233: missão de zona em tabelas, com ajudas', () => {
  const conclude = () =>
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Concluir',
      }),
    )
  const rows = (group: HTMLElement) =>
    within(group)
      .queryAllByRole('row')
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole('cell')
          .slice(1, -1)
          .map((cell) => cell.textContent),
      )

  it('REQ-233: "Resumo", "Etapas da missão" e "Recompensas" têm "?" com o que são, exemplo e efeito; a ordem é explicada', async () => {
    renderEditor()
    await newCard('Missão de zona')
    const help = (label: string, text: RegExp) => {
      const badge = within(form()).getByRole('button', {
        name: `Ajuda: ${label}`,
      })
      expect(helpText(badge)).toHaveTextContent(text)
      fireEvent.blur(badge)
      if (screen.queryByRole('dialog')) fireEvent.click(badge)
    }
    help('Resumo', /Exemplo/)
    help('Etapas da missão', /ordem de cumprimento.*Exemplo/)
    help('Recompensas', /ordem de entrega.*Exemplo/)
  })

  it('REQ-233: etapas em tabela com modal; o tipo e cada campo complementar têm texto e "?"; a linha tem alça', async () => {
    renderEditor()
    await newCard('Missão de zona')
    const stages = rulesGroup('Etapas da missão')
    expect(within(stages).getByRole('table')).toBeInTheDocument()
    fireEvent.click(within(stages).getByRole('button', { name: 'Adicionar' }))
    const dialog = within(
      screen.getByRole('dialog', { name: 'Adicionar etapa' }),
    )
    type('Tipo de etapa', 'objectives')
    expect(
      dialog.getByText(/Objetivos: a etapa só se cumpre/),
    ).toBeInTheDocument()
    for (const label of [
      'Tipo de etapa',
      'Texto da etapa',
      'Identificar destino por',
      'Tipo da zona de destino',
      'Êxitos em eventos',
      'Vitórias de pé',
    ])
      expect(
        dialog.getByRole('button', { name: `Ajuda: ${label}` }),
      ).toBeInTheDocument()
    type('Texto da etapa', 'Ganhe experiência')
    type('Êxitos em eventos', '2')
    type('Vitórias de pé', '1')
    conclude()
    expect(rows(stages)).toEqual([
      ['Objetivos', 'Ganhe experiência', expect.any(String)],
    ])
    expect(
      within(stages).getByRole('button', {
        name: 'Reordenar etapa Ganhe experiência',
      }),
    ).toBeInTheDocument()
  })

  it('REQ-233: recompensas em tabela com modal; o tipo de passo e os campos complementares têm texto e "?"', async () => {
    renderEditor()
    await newCard('Missão de zona')
    const rewards = rulesGroup('Recompensas')
    fireEvent.click(within(rewards).getByRole('button', { name: 'Adicionar' }))
    const dialog = within(
      screen.getByRole('dialog', { name: 'Adicionar recompensa' }),
    )
    type('Tipo de passo', 'grantReward')
    expect(
      dialog.getByText(/Conceder cópias de uma carta: entrega/),
    ).toBeInTheDocument()
    for (const label of ['Tipo de passo', 'ID da carta', 'Cópias'])
      expect(
        dialog.getByRole('button', { name: `Ajuda: ${label}` }),
      ).toBeInTheDocument()
    type('ID da carta', 'fixture.potion')
    type('Cópias', '2')
    conclude()
    expect(rows(rewards)).toEqual([
      ['Conceder cópias de uma carta', 'fixture.potion × 2'],
    ])
  })
})

describe('REQ-72: campos do mercado no editor', () => {
  const group = (name: string) => within(form()).getByRole('group', { name })

  function rejectWith(
    method: 'post' | 'put',
    fields: { path: string; message: string }[],
  ): void {
    server.use(
      http[method](method === 'post' ? cardsUrl : cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: { fields },
            },
          },
          { status: 400 },
        ),
      ),
    )
  }

  function fillPraca(): void {
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    type('Local', 'Cidade')
  }

  function fillPocao(): void {
    type('Identificador', 'pocao')
    type('Nome', 'Poção')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.change(field('Categoria'), { target: { value: 'consumable' } })
  }

  it('REQ-72: atributo novo começa com "Ajuste de preço" 1, exige número e envia o corpo', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Atributo')
    expect(field('Ajuste de preço')).toHaveValue('1')
    fillForca('forca')
    expect(saveButton()).toBeEnabled()
    type('Ajuste de preço', 'caro')
    expect(saveButton()).toBeDisabled()
    type('Ajuste de preço', '1.2')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toMatchObject({
      type: 'attribute',
      priceMultiplier: 1.2,
    })
  })

  it('REQ-72 e REQ-242: item novo tem valores iniciais e ajuda nos campos do mercado', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Item')
    expect(field('Ajuste de preço')).toHaveValue('1')
    expect(field('Preço de estoque')).toHaveValue('')
    expect(field('Preço de estoque')).toHaveAccessibleDescription(
      /base de 3 ouros.*4 ouros/,
    )
    expect(field('Lote')).toHaveAccessibleDescription(
      /10 flechas por compra e vende em grupos de 10/,
    )
    expect(field('Coleção do booster')).toHaveAccessibleDescription(
      /Bosque.*cartas publicadas elegíveis/,
    )
    expect(field('Lote')).toHaveValue('1')
    expect(field('Coleção do booster')).toHaveValue('')
    await waitFor(() =>
      expect(
        within(field('Coleção do booster'))
          .getAllByRole('option')
          .map((o) => o.textContent),
      ).toEqual(['Nenhuma', 'Coleção de Teste']),
    )
    fillPocao()
    expect(saveButton()).toBeEnabled()
    type('Preço de estoque', 'muito')
    expect(saveButton()).toBeDisabled()
    type('Preço de estoque', '6')
    type('Lote', '10')
    type('Ajuste de preço', '0.9')
    fireEvent.change(field('Coleção do booster'), {
      target: { value: 'fixture' },
    })
    expect(saveButton()).toBeEnabled()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toMatchObject({
      type: 'item',
      priceMultiplier: 0.9,
      stockPrice: 6,
      stockQuantity: 10,
      boosterCollectionId: 'fixture',
    })
  })

  it('REQ-72: item sem estoque nem coleção envia stockPrice e boosterCollectionId null', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Item')
    fillPocao()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toMatchObject({
      priceMultiplier: 1,
      stockPrice: null,
      stockQuantity: 1,
      boosterCollectionId: null,
    })
  })

  it('REQ-72: item existente abre com os valores do mercado e salvar não os apaga', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Flechas · Item · Publicada')
    expect(field('Preço de estoque')).toHaveValue('3')
    expect(field('Lote')).toHaveValue('10')
    type('Nome', 'Flechas longas')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      stockPrice: 3,
      stockQuantity: 10,
      priceMultiplier: 1,
    })
  })

  it('REQ-72: zona nova não tem mercado; "Ir ao Mercado" mostra "Estoque" e "Vende singles"', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Zona')
    expect(field('Ir ao Mercado')).not.toBeChecked()
    expect(within(form()).queryByRole('group', { name: 'Mercado' })).toBeNull()
    fillPraca()
    fireEvent.click(field('Ir ao Mercado'))
    const stock = within(group('Mercado')).getByRole('group', {
      name: 'Estoque',
    })
    fireEvent.click(within(stock).getByRole('button', { name: 'Adicionar' }))
    fireEvent.click(within(stock).getByRole('button', { name: 'Adicionar' }))
    await chooseZoneReference(stock, 'Carta 1', 'fixture.healing-potion')
    await chooseZoneReference(stock, 'Carta 2', 'fixture.arrows')
    fireEvent.click(field('Vende singles'))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toMatchObject({
      type: 'zone',
      market: {
        stock: ['fixture.healing-potion', 'fixture.arrows'],
        singles: true,
      },
    })
  })

  it('REQ-72: desmarcar "Ir ao Mercado" envia market null', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Porto Cinzento · Zona · Publicada')
    expect(field('Ir ao Mercado')).toBeChecked()
    expect(field('Vende singles')).toBeChecked()
    fireEvent.click(field('Ir ao Mercado'))
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({ market: null })
  })

  it('REQ-193: reativar serviços descarta estoque, singles e encantamentos', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Porto Cinzento · Zona · Publicada')
    for (const action of ['Ir ao Mercado', 'Ir ao Ferreiro']) {
      fireEvent.click(field(action))
      fireEvent.click(field(action))
    }
    expect(field('Vende singles')).not.toBeChecked()
    expect(within(rulesGroup('Estoque')).queryByRole('listitem')).toBeNull()
    expect(
      within(rulesGroup('Encantamentos')).queryByRole('listitem'),
    ).toBeNull()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        market: { stock: [], singles: false, mounts: [] },
        blacksmith: { enchantments: [] },
        zoneActions: expect.arrayContaining(['visitMarket', 'visitBlacksmith']),
      }),
    )
  })

  it('REQ-72: zona sem mercado envia market null', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Zona')
    fillPraca()
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({ market: null })
  })

  it('REQ-72: erro CONTENT_INVALID em market.stock.1 aparece no segundo item do estoque', async () => {
    rejectWith('put', [
      { path: 'market.stock.1', message: 'Carta fora da coleção.' },
    ])
    renderEditor()
    await openCard('Porto Cinzento · Zona · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(field('Carta 2')).toHaveAccessibleDescription(
        'Carta fora da coleção.',
      ),
    )
  })

  it('REQ-72: erro CONTENT_INVALID em stockQuantity aparece abaixo de "Lote"', async () => {
    rejectWith('put', [
      { path: 'stockQuantity', message: 'O lote deve ser inteiro.' },
    ])
    renderEditor()
    await openCard('Flechas · Item · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(field('Lote')).toHaveAccessibleDescription(
        /O lote deve ser inteiro\.$/,
      ),
    )
  })
})

describe('REQ-78: campos do ferreiro no editor', () => {
  const group = (name: string) => within(form()).getByRole('group', { name })

  function rejectWith(
    method: 'post' | 'put',
    fields: { path: string; message: string }[],
  ): void {
    server.use(
      http[method](method === 'post' ? cardsUrl : cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: { fields },
            },
          },
          { status: 400 },
        ),
      ),
    )
  }

  function fillEspada(): void {
    type('Identificador', 'espada')
    type('Nome', 'Espada')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.change(field('Slot'), { target: { value: 'weapon' } })
  }

  function fillPraca(): void {
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    type('Local', 'Cidade')
  }

  function fillPocao(): void {
    type('Identificador', 'pocao')
    type('Nome', 'Poção')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.change(field('Categoria'), { target: { value: 'consumable' } })
  }

  const add = (list: HTMLElement) =>
    fireEvent.click(within(list).getByRole('button', { name: 'Adicionar' }))

  /** Células de dados de cada linha da tabela (sem a alça nem "Ações"). */
  const tableRows = (list: HTMLElement) =>
    within(list)
      .queryAllByRole('row')
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole('cell')
          .slice(1, -1)
          .map((cell) => cell.textContent),
      )
  const concludeDialog = () =>
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Concluir',
      }),
    )
  function addMaterial(list: HTMLElement, cardId: string, quantity: string) {
    add(list)
    const index = within(list).queryAllByRole('row').length
    type(`Material ${index}`, cardId)
    type(`Quantidade ${index}`, quantity)
    concludeDialog()
  }
  function addSlot(list: HTMLElement, kind: string, minRefinement: string) {
    add(list)
    const index = within(list).queryAllByRole('row').length
    type(`Tipo ${index}`, kind)
    type(`Refino mínimo ${index}`, minRefinement)
    concludeDialog()
  }

  describe('equipamento: "Materiais" do "Refino" e "Slots" do "Encantamento"', () => {
    it('REQ-78: equipamento refinável abre com os materiais e os slots, e salvar não os apaga', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Espada Curta · Equipamento · Publicada')
      expect(field('Refino')).toBeChecked()
      expect(field('Nível máximo')).toHaveValue('10')
      const materials = group('Materiais')
      expect(within(materials).getByRole('table')).toBeVisible()
      expect(tableRows(materials)).toEqual([['fixture.iron-ore', '1']])
      expect(field('Encantamento')).toBeChecked()
      const slots = group('Slots')
      expect(tableRows(slots)).toEqual([['Elemento', '2']])
      expect(screen.queryByLabelText('Texto do encantamento')).toBeNull()
      type('Nome', 'Espada Curta Boa')
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({
        refinement: {
          maxLevel: 10,
          materials: [{ cardId: 'fixture.iron-ore', quantity: 1 }],
        },
        enchantment: { slots: [{ kind: 'element', minRefinement: 2 }] },
      })
    })

    it('REQ-78: "Materiais" e "Slots" só aparecem com "Refino" e "Encantamento" ligados; o corpo leva números e a ordem da lista', async () => {
      const bodies = recordBodies()
      renderEditor()
      await newCard('Equipamento')
      fillEspada()
      expect(
        within(form()).queryByRole('group', { name: 'Materiais' }),
      ).toBeNull()
      expect(within(form()).queryByRole('group', { name: 'Slots' })).toBeNull()

      fireEvent.click(field('Refino'))
      type('Nível máximo', '3')
      const materials = group('Materiais')
      addMaterial(materials, 'fixture.iron-ore', '2')
      addMaterial(materials, 'fixture.ember-shard', '1')
      expect(tableRows(materials)).toEqual([
        ['fixture.iron-ore', '2'],
        ['fixture.ember-shard', '1'],
      ])

      fireEvent.click(field('Encantamento'))
      const slots = group('Slots')
      addSlot(slots, 'element', '2')
      addSlot(slots, 'effect', '0')
      expect(tableRows(slots)).toEqual([
        ['Elemento', '2'],
        ['Efeito', '0'],
      ])
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(within(notifications()).getByRole('status')).toHaveTextContent(
          'Rascunho salvo.',
        ),
      )
      expect(bodies[0].body).toMatchObject({
        refinement: {
          maxLevel: 3,
          materials: [
            { cardId: 'fixture.iron-ore', quantity: 2 },
            { cardId: 'fixture.ember-shard', quantity: 1 },
          ],
        },
        enchantment: {
          slots: [
            { kind: 'element', minRefinement: 2 },
            { kind: 'effect', minRefinement: 0 },
          ],
        },
      })
    })

    it('REQ-78: material sem id ou quantidade, slot sem tipo ou refino não numérico desabilitam "Salvar rascunho"', async () => {
      renderEditor()
      await newCard('Equipamento')
      fillEspada()
      expect(saveButton()).toBeEnabled()
      fireEvent.click(field('Refino'))
      type('Nível máximo', '3')
      addMaterial(group('Materiais'), 'fixture.iron-ore', 'duas')
      expect(saveButton()).toBeDisabled()
      fireEvent.click(
        within(group('Materiais')).getByRole('button', { name: 'Editar' }),
      )
      type('Quantidade 1', '2')
      concludeDialog()
      expect(saveButton()).toBeEnabled()

      fireEvent.click(field('Encantamento'))
      addSlot(group('Slots'), 'element', '')
      expect(saveButton()).toBeDisabled()
      fireEvent.click(
        within(group('Slots')).getByRole('button', { name: 'Editar' }),
      )
      type('Refino mínimo 1', '0')
      concludeDialog()
      expect(saveButton()).toBeEnabled()
    })

    it('REQ-78: erros em refinement.materials e enchantment.slots.0.minRefinement aparecem nos campos', async () => {
      rejectWith('put', [
        { path: 'refinement.materials', message: 'Defina os materiais.' },
        {
          path: 'enchantment.slots.0.minRefinement',
          message: 'O refino mínimo passa do máximo.',
        },
      ])
      renderEditor()
      await openCard('Espada Curta · Equipamento · Publicada')
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(group('Materiais')).toHaveAccessibleDescription(
          'Defina os materiais.',
        ),
      )
      const [row] = within(group('Slots')).getAllByRole('row').slice(1)
      expect(row).toHaveAccessibleDescription(
        expect.stringContaining('O refino mínimo passa do máximo.'),
      )
    })

    it('REQ-232: "Ver" abre os campos do material só para leitura, com o valor logo abaixo; "Editar" muda o valor; "Remover" pede confirmação', async () => {
      renderEditor()
      await openCard('Espada Curta · Equipamento · Publicada')
      const materials = group('Materiais')
      fireEvent.click(within(materials).getByRole('button', { name: 'Ver' }))
      const view = screen.getByRole('dialog', { name: 'Ver material' })
      expect(
        within(view).getByText('Material', { selector: 'dt' })
          .nextElementSibling,
      ).toHaveTextContent('fixture.iron-ore')
      expect(within(view).queryByRole('textbox')).toBeNull()
      expect(
        within(view).queryByRole('button', { name: 'Concluir' }),
      ).toBeNull()
      fireEvent.click(within(view).getByRole('button', { name: 'Fechar' }))

      fireEvent.click(within(materials).getByRole('button', { name: 'Editar' }))
      expect(
        screen.getByRole('dialog', { name: 'Editar material' }),
      ).toBeVisible()
      type('Quantidade 1', '4')
      concludeDialog()
      expect(tableRows(materials)).toEqual([['fixture.iron-ore', '4']])

      fireEvent.click(
        within(materials).getByRole('button', { name: 'Remover' }),
      )
      expect(tableRows(materials)).toHaveLength(1)
      fireEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Confirmar remoção',
        }),
      )
      expect(tableRows(materials)).toEqual([])
    })

    it('REQ-225: cancelar o modal de "Adicionar" não acrescenta o slot; os slots têm alça e sem "Subir" nem "Descer"', async () => {
      renderEditor()
      await openCard('Espada Curta · Equipamento · Publicada')
      const slots = group('Slots')
      fireEvent.click(within(slots).getByRole('button', { name: 'Adicionar' }))
      expect(
        screen.getByRole('dialog', { name: 'Adicionar slot' }),
      ).toBeVisible()
      fireEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Cancelar',
        }),
      )
      expect(tableRows(slots)).toHaveLength(1)
      expect(
        within(slots).getAllByRole('button', { name: /^Reordenar slot/ }),
      ).toHaveLength(1)
      expect(within(slots).queryByRole('button', { name: 'Subir' })).toBeNull()
    })
  })

  describe('item: "Receita"', () => {
    it('REQ-78: documento com receita abre com os campos preenchidos e salvar não os apaga', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Projeto: Espada Curta · Item · Publicada')
      expect(field('Receita')).toBeChecked()
      expect(field('Equipamento criado')).toHaveValue('fixture.short-sword')
      const materials = group('Materiais')
      expect(within(materials).getByLabelText('Material 1')).toHaveValue(
        'fixture.iron-ore',
      )
      expect(within(materials).getByLabelText('Quantidade 1')).toHaveValue('2')
      expect(field('Ouro')).toHaveValue('15')
      expect(field('Consumida ao criar')).not.toBeChecked()
      fireEvent.click(field('Consumida ao criar'))
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({
        recipe: {
          equipmentId: 'fixture.short-sword',
          materials: [{ cardId: 'fixture.iron-ore', quantity: 2 }],
          gold: 15,
          consumed: true,
        },
      })
    })

    it('REQ-78: desligar "Receita" envia recipe null e esconde os campos', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Projeto: Espada Curta · Item · Publicada')
      fireEvent.click(field('Receita'))
      expect(screen.queryByLabelText('Equipamento criado')).toBeNull()
      expect(screen.queryByLabelText('Consumida ao criar')).toBeNull()
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({ recipe: null })
    })

    it('REQ-78: item novo não tem receita; ligada, exige "Equipamento criado" e "Ouro" e envia números', async () => {
      const bodies = recordBodies()
      renderEditor()
      await newCard('Item')
      fillPocao()
      expect(field('Receita')).not.toBeChecked()
      expect(screen.queryByLabelText('Equipamento criado')).toBeNull()
      expect(saveButton()).toBeEnabled()
      fireEvent.click(field('Receita'))
      expect(saveButton()).toBeDisabled()
      type('Equipamento criado', 'fixture.short-sword')
      expect(saveButton()).toBeDisabled()
      type('Ouro', 'muito')
      expect(saveButton()).toBeDisabled()
      type('Ouro', '0')
      expect(saveButton()).toBeEnabled()
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(within(notifications()).getByRole('status')).toHaveTextContent(
          'Rascunho salvo.',
        ),
      )
      expect(bodies[0].body).toMatchObject({
        recipe: {
          equipmentId: 'fixture.short-sword',
          materials: [],
          gold: 0,
          consumed: false,
        },
      })
    })

    it('REQ-78: item sem receita envia recipe null', async () => {
      const bodies = recordBodies()
      renderEditor()
      await newCard('Item')
      fillPocao()
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({ recipe: null })
    })

    it('REQ-78: erros em recipe e recipe.equipmentId aparecem nos campos', async () => {
      rejectWith('put', [
        { path: 'recipe', message: 'Só documentos têm receita.' },
        { path: 'recipe.equipmentId', message: 'Equipamento inexistente.' },
      ])
      renderEditor()
      await openCard('Projeto: Espada Curta · Item · Publicada')
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(field('Equipamento criado')).toHaveAccessibleDescription(
          'Equipamento inexistente.',
        ),
      )
      expect(field('Receita')).toHaveAccessibleDescription(
        'Só documentos têm receita.',
      )
    })
  })

  describe('zona: "Ferreiro"', () => {
    const enchantment = (n: number) =>
      within(group('Encantamentos')).getByRole('group', {
        name: new RegExp(`^Encantamento ${n}( · |$)`),
      })

    it('REQ-78: zona com ferreiro abre com o encantamento de elemento e salvar não o apaga', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Porto Cinzento · Zona · Publicada')
      expect(field('Ir ao Ferreiro')).toBeChecked()
      const first = enchantment(1)
      expect(
        within(first).getByLabelText('Identificador do encantamento 1'),
      ).toHaveValue('ember-edge')
      expect(within(first).getByLabelText('Nome')).toHaveValue('Fio de Brasa')
      expect(within(first).getByLabelText('Tipo')).toHaveValue('element')
      expect(within(first).getByLabelText('Elemento')).toHaveValue('fire')
      expect(within(first).getByLabelText('Bônus (%)')).toHaveValue('10')
      const materials = within(first).getByRole('group', { name: 'Materiais' })
      // Os itens só são consultados com o serviço ativo (devlog 377): o nome
      // do material chega depois da abertura.
      await waitFor(() =>
        expect(within(materials).getByLabelText('Material 1')).toHaveValue(
          'Fragmento de Brasa',
        ),
      )
      expect(within(materials).getByLabelText('Quantidade 1')).toHaveValue('1')
      expect(within(first).queryByRole('group', { name: 'Efeitos' })).toBeNull()
      expect(
        within(first).queryByRole('group', { name: 'Habilidades' }),
      ).toBeNull()
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({
        blacksmith: {
          enchantments: [
            {
              id: 'ember-edge',
              name: 'Fio de Brasa',
              kind: 'element',
              element: 'fire',
              bonusPercent: 10,
              materials: [{ cardId: 'fixture.ember-shard', quantity: 1 }],
            },
          ],
        },
      })
    })

    it('REQ-193: reordena encantamentos e materiais no corpo salvo', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Porto Cinzento · Zona · Publicada')
      const list = group('Encantamentos')
      const materials = within(enchantment(1)).getByRole('group', {
        name: 'Materiais',
      })
      add(materials)
      await chooseZoneReference(materials, 'Material 2', 'fixture.iron-ore')
      type('Quantidade 2', '2')
      fireEvent.click(
        within(within(materials).getAllByRole('listitem')[1]).getByRole(
          'button',
          { name: 'Subir' },
        ),
      )

      fireEvent.click(
        within(list).getAllByRole('button', { name: 'Adicionar' }).at(-1)!,
      )
      type('Identificador do encantamento 2', 'ice-edge')
      const second = within(enchantment(2))
      fireEvent.change(second.getByLabelText('Nome'), {
        target: { value: 'Fio de Gelo' },
      })
      fireEvent.change(second.getByLabelText('Elemento'), {
        target: { value: 'frost' },
      })
      fireEvent.change(second.getByLabelText('Bônus (%)'), {
        target: { value: '5' },
      })
      const rows = within(list).getAllByRole('listitem')
      fireEvent.click(
        within(rows[rows.length - 1]).getByRole('button', { name: 'Subir' }),
      )
      fireEvent.click(saveButton())

      await waitFor(() =>
        expect(bodies[0]?.body).toMatchObject({
          blacksmith: {
            enchantments: [
              { id: 'ice-edge' },
              {
                id: 'ember-edge',
                materials: [
                  { cardId: 'fixture.iron-ore', quantity: 2 },
                  { cardId: 'fixture.ember-shard', quantity: 1 },
                ],
              },
            ],
          },
        }),
      )
    })

    it('REQ-78: desmarcar "Ir ao Ferreiro" envia blacksmith null e esconde "Encantamentos"', async () => {
      const bodies = recordBodies()
      renderEditor()
      await openCard('Porto Cinzento · Zona · Publicada')
      fireEvent.click(field('Ir ao Ferreiro'))
      expect(
        within(form()).queryByRole('group', { name: 'Encantamentos' }),
      ).toBeNull()
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({ blacksmith: null })
    })

    it('REQ-78: zona nova sem ferreiro envia blacksmith null', async () => {
      const bodies = recordBodies()
      renderEditor()
      await newCard('Zona')
      expect(field('Ir ao Ferreiro')).not.toBeChecked()
      fillPraca()
      fireEvent.click(saveButton())
      await waitFor(() => expect(bodies).toHaveLength(1))
      expect(bodies[0].body).toMatchObject({ blacksmith: null })
    })

    it('REQ-78: encantamento de efeito mostra "Efeitos", "Habilidades" e "Materiais" no lugar de "Elemento" e "Bônus (%)"', async () => {
      const bodies = recordBodies()
      renderEditor()
      await newCard('Zona')
      fillPraca()
      fireEvent.click(field('Ir ao Ferreiro'))
      add(group('Encantamentos'))
      const first = enchantment(1)
      expect(within(first).getByLabelText('Tipo')).toHaveValue('element')
      expect(within(first).getByLabelText('Elemento')).toBeVisible()
      expect(within(first).getByLabelText('Bônus (%)')).toBeVisible()
      fireEvent.change(within(first).getByLabelText('Tipo'), {
        target: { value: 'effect' },
      })
      expect(within(first).queryByLabelText('Elemento')).toBeNull()
      expect(within(first).queryByLabelText('Bônus (%)')).toBeNull()
      fireEvent.change(
        within(first).getByLabelText('Identificador do encantamento 1'),
        {
          target: { value: 'whisper' },
        },
      )
      fireEvent.change(within(first).getByLabelText('Nome'), {
        target: { value: 'Sussurro' },
      })
      addRule(
        within(first).getByRole('group', { name: 'Efeitos' }),
        'Chamas lambem a lâmina.',
      )
      addRule(
        within(first).getByRole('group', { name: 'Habilidades' }),
        'Queima o alvo.',
        'Brasa',
      )
      const materials = within(first).getByRole('group', { name: 'Materiais' })
      add(materials)
      await chooseZoneReference(materials, 'Material 1', 'fixture.ember-shard')
      fireEvent.change(within(materials).getByLabelText('Quantidade 1'), {
        target: { value: '3' },
      })
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(within(notifications()).getByRole('status')).toHaveTextContent(
          'Rascunho salvo.',
        ),
      )
      expect(bodies[0].body).toMatchObject({
        blacksmith: {
          enchantments: [
            {
              id: 'whisper',
              name: 'Sussurro',
              kind: 'effect',
              effects: [
                {
                  text: 'Chamas lambem a lâmina.',
                  trigger: null,
                  cost: [],
                  activation: [],
                  duration: { kind: 'immediate' },
                  mark: null,
                },
              ],
              abilities: [{ name: 'Brasa', text: 'Queima o alvo.' }],
              materials: [{ cardId: 'fixture.ember-shard', quantity: 3 }],
            },
          ],
        },
      })
      expect(
        (bodies[0].body as { blacksmith: { enchantments: object[] } })
          .blacksmith.enchantments[0],
      ).not.toHaveProperty('element')
    })

    it('REQ-78: identificador, nome, elemento ou bônus faltando desabilitam "Salvar rascunho"', async () => {
      renderEditor()
      await newCard('Zona')
      fillPraca()
      fireEvent.click(field('Ir ao Ferreiro'))
      expect(saveButton()).toBeEnabled()
      add(group('Encantamentos'))
      const first = enchantment(1)
      expect(saveButton()).toBeDisabled()
      fireEvent.change(
        within(first).getByLabelText('Identificador do encantamento 1'),
        {
          target: { value: 'ember-edge' },
        },
      )
      fireEvent.change(within(first).getByLabelText('Nome'), {
        target: { value: 'Fio de Brasa' },
      })
      expect(saveButton()).toBeDisabled()
      fireEvent.change(within(first).getByLabelText('Elemento'), {
        target: { value: 'fire' },
      })
      expect(saveButton()).toBeDisabled()
      fireEvent.change(within(first).getByLabelText('Bônus (%)'), {
        target: { value: 'dez' },
      })
      expect(saveButton()).toBeDisabled()
      fireEvent.change(within(first).getByLabelText('Bônus (%)'), {
        target: { value: '10' },
      })
      expect(saveButton()).toBeEnabled()
    })

    it('REQ-78: erros em blacksmith e blacksmith.enchantments.0.id aparecem nos campos', async () => {
      rejectWith('put', [
        { path: 'blacksmith', message: 'A zona precisa de visitBlacksmith.' },
        {
          path: 'blacksmith.enchantments.0.id',
          message: 'Identificador repetido.',
        },
      ])
      renderEditor()
      await openCard('Porto Cinzento · Zona · Publicada')
      fireEvent.click(saveButton())
      await waitFor(() =>
        expect(
          within(enchantment(1)).getByLabelText(
            'Identificador do encantamento 1',
          ),
        ).toHaveAccessibleDescription('Identificador repetido.'),
      )
      expect(rulesGroup('Ferreiro')).toHaveAccessibleDescription(
        'A zona precisa de visitBlacksmith.',
      )
    })
  })
})

describe('REQ-83: montaria no editor', () => {
  const group = (name: string) => within(form()).getByRole('group', { name })

  function rejectWith(
    method: 'post' | 'put',
    fields: { path: string; message: string }[],
  ): void {
    server.use(
      http[method](method === 'post' ? cardsUrl : cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: { fields },
            },
          },
          { status: 400 },
        ),
      ),
    )
  }

  it('REQ-83: "Nova carta" oferece "Montaria", com Raridade, Tipos, Criatura, Efeitos e Habilidades; salvar envia o corpo', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Montaria')
    expect(field('Raridade')).toHaveValue('')
    const types = group('Tipos')
    expect(
      within(types)
        .getAllByRole('checkbox')
        .map((c) => c.closest('label')?.textContent),
    ).toEqual([
      'Fera',
      'Humanoide',
      'Morto-vivo',
      'Espírito',
      'Demônio',
      'Celestial',
      'Elemental',
      'Constructo',
      'Dracônico',
      'Aberração',
      'Planta',
    ])
    expect(field('Criatura')).toHaveValue('')
    expect(group('Efeitos')).toBeInTheDocument()
    expect(group('Habilidades')).toBeInTheDocument()

    type('Identificador', 'ponei')
    type('Nome', 'Pônei')
    fireEvent.change(field('Raridade'), { target: { value: 'common' } })
    fireEvent.click(within(types).getByLabelText('Morto-vivo'))
    fireEvent.click(within(types).getByLabelText('Fera'))
    type('Criatura', 'Pônei')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(within(notifications()).getByRole('status')).toHaveTextContent(
        'Rascunho salvo.',
      ),
    )
    expect(bodies[0].body).toEqual({
      artAssetId: null,
      slug: 'ponei',
      type: 'mount',
      name: 'Pônei',
      flavorText: null,
      rarity: 'common',
      mountTypes: ['beast', 'undead'],
      creature: 'Pônei',
      effects: [],
      abilities: [],
    })
  })

  it('REQ-83: montaria existente abre com os valores e salvar não os apaga', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Pônei de Guerra · Montaria · Publicada')
    expect(field('Nome')).toHaveValue('Pônei de Guerra')
    expect(field('Raridade')).toHaveValue('common')
    expect(within(group('Tipos')).getByLabelText('Fera')).toBeChecked()
    expect(field('Criatura')).toHaveValue('Pônei')
    expect(group('Efeitos')).toHaveTextContent('Ganha 2 de ouro.')
    expect(group('Habilidades')).toHaveTextContent('Trote')

    type('Criatura', 'Pônei velho')
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      type: 'mount',
      mountTypes: ['beast'],
      creature: 'Pônei velho',
      effects: [{ text: 'Ganha 2 de ouro.' }],
      abilities: [{ id: 'pony-trot', name: 'Trote' }],
    })
  })

  it('REQ-83: erros CONTENT_INVALID em mountTypes e creature aparecem nos campos', async () => {
    rejectWith('put', [
      { path: 'mountTypes', message: 'Escolha ao menos um tipo.' },
      { path: 'creature', message: 'Informe a criatura.' },
    ])
    renderEditor()
    await openCard('Pônei de Guerra · Montaria · Publicada')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(group('Tipos')).toHaveAccessibleDescription(
        'Escolha ao menos um tipo.',
      ),
    )
    expect(field('Criatura')).toHaveAccessibleDescription('Informe a criatura.')
  })

  it('REQ-83: CONTENT_REFERENCED ao excluir mostra a message recebida', async () => {
    server.use(
      http.delete(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_REFERENCED',
              message: 'Esta montaria está no Estábulo de uma zona.',
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderEditor()
    await openCard('Cavalo de Arado · Montaria · Publicada')
    fireEvent.click(
      within(form()).getByRole('button', { name: 'Excluir carta' }),
    )
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Excluir',
      }),
    )
    await waitFor(() =>
      expect(notifications()).toHaveTextContent(
        'Esta montaria está no Estábulo de uma zona.',
      ),
    )
    expect(field('Nome')).toHaveValue('Cavalo de Arado')
  })

  it('REQ-83 e REQ-188: Estábulo mostra os nomes e envia montarias na ordem escolhida', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Mina Velha · Zona · Publicada')
    const stable = within(group('Mercado')).getByRole('group', {
      name: 'Estábulo',
    })
    await waitFor(() =>
      expect(within(stable).getByLabelText('Montaria 1')).toHaveValue(
        'Cavalo de Arado',
      ),
    )
    fireEvent.click(within(stable).getByRole('button', { name: 'Adicionar' }))
    await chooseZoneReference(stable, 'Montaria 2', 'fixture.war-pony')
    fireEvent.click(
      within(within(stable).getAllByRole('listitem')[1]).getByRole('button', {
        name: 'Subir',
      }),
    )
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      market: {
        stock: [],
        singles: false,
        mounts: ['fixture.war-pony', 'fixture.plow-horse'],
      },
    })
  })

  it('REQ-83: zona nova com "Ir ao Mercado" começa com o "Estábulo" vazio e envia mounts []', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Zona')
    type('Identificador', 'praca')
    type('Título', 'Praça')
    fireEvent.change(field('Tipo de zona'), { target: { value: 'urban' } })
    type('Local', 'Cidade')
    expect(within(form()).queryByRole('group', { name: 'Mercado' })).toBeNull()
    fireEvent.click(field('Ir ao Mercado'))
    const stable = within(group('Mercado')).getByRole('group', {
      name: 'Estábulo',
    })
    expect(within(stable).queryByRole('listitem')).toBeNull()
    fireEvent.click(saveButton())
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].body).toMatchObject({
      market: { stock: [], singles: false, mounts: [] },
    })
  })

  it('REQ-83: erros CONTENT_INVALID em market.mounts e market.mounts.0 aparecem na lista e no item', async () => {
    rejectWith('put', [
      { path: 'market.mounts', message: 'Só zona Rural ou Habitada.' },
      { path: 'market.mounts.0', message: 'Não é uma montaria.' },
    ])
    renderEditor()
    await openCard('Mina Velha · Zona · Publicada')
    fireEvent.click(saveButton())
    const stable = within(group('Mercado')).getByRole('group', {
      name: 'Estábulo',
    })
    await waitFor(() =>
      expect(stable).toHaveAccessibleDescription('Só zona Rural ou Habitada.'),
    )
    expect(
      within(stable).getByLabelText('Montaria 1'),
    ).toHaveAccessibleDescription('Não é uma montaria.')
  })
})

describe('REQ-157: arte no formulário de carta', () => {
  const art = () => field('Arte')

  it('REQ-157 e REQ-182: básica exclusiva começa em "Sem arte", com uma opção por imagem', async () => {
    renderEditor()
    await newCard('Atributo')
    fillForca('forca')
    type('Classificação da arte', 'exclusive')
    await waitFor(() =>
      expect(artOptions().getAllByRole('option')).toHaveLength(4),
    )
    expect(art()).toHaveValue('Sem arte')
    expect(
      artOptions()
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Sem arte',
      'Lâmina do Crepúsculo | ID ' + redAssetFixture.id,
      blueAssetFixture.id,
      `Lâmina de origem | fixture.lamina-de-origem | ID ${'3'.repeat(64)}.png`,
    ])
  })

  it('REQ-157 e REQ-177: a arte escolhida aparece no formulário e no pedido como artAssetId', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    await waitFor(() =>
      expect(artOptions().getAllByRole('option')).toHaveLength(4),
    )
    expect(art()).toHaveValue('Sem arte')
    chooseArt(redAssetFixture.id)
    expect(screen.getByRole('img', { name: 'Arte da carta' })).toHaveAttribute(
      'src',
      redAssetFixture.url,
    )
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    expect(bodies).toHaveLength(1)
    const body = bodies[0]?.body as Record<string, unknown>
    expect(body.artAssetId).toBe(redAssetFixture.id)
    expect('imageUrl' in body).toBe(false)
    // a carta devolvida mantém a arte escolhida
    expect(art()).toHaveValue('Lâmina do Crepúsculo')
  })

  it('REQ-157: CONTENT_INVALID em artAssetId mostra o texto no campo "Arte"', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(artAssetMissingFixture, { status: 400 }),
      ),
    )
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    await waitFor(() =>
      expect(artOptions().getAllByRole('option')).toHaveLength(4),
    )
    chooseArt(redAssetFixture.id)
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(art()).toHaveAccessibleDescription('Imagem não encontrada.'),
    )
    expect(art()).toHaveValue('Lâmina do Crepúsculo')
  })
})

describe('REQ-177: edição de carta', () => {
  afterEach(() => vi.unstubAllGlobals())

  const discard = () =>
    screen.getByRole('dialog', { name: 'Descartar alterações?' })

  it('REQ-177: mantém o tipo e os valores ao cancelar e reinicia ao descartar', async () => {
    renderEditor()
    await newCard('Atributo')
    type('Identificador', 'pendente')
    const mount = within(
      screen.getByRole('group', { name: 'Tipo da nova carta' }),
    ).getByRole('button', { name: 'Montaria' })
    fireEvent.click(mount)
    fireEvent.click(
      within(discard()).getByRole('button', { name: 'Continuar editando' }),
    )
    expect(field('Identificador')).toHaveValue('pendente')
    fireEvent.click(mount)
    fireEvent.click(
      within(discard()).getByRole('button', { name: 'Descartar' }),
    )
    expect(field('Identificador')).toHaveValue('')
    const creatureHelp = screen.getByRole('button', {
      name: 'Ajuda sobre Criatura',
    })
    // REQ-219: o texto abre num tooltip, por foco ou hover.
    expect(creatureHelp).not.toHaveTextContent('?')
    fireEvent.focus(creatureHelp)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Rato-leão-pombo/)
  })

  it('REQ-177 / REQ-241: envia a origem da carta e preserva a seleção quando outro envio falha', async () => {
    // Usa o multipart nativo do Node, como os testes do cliente de imagens.
    const nativeForm = await new Response(new URLSearchParams()).formData()
    vi.stubGlobal('FormData', nativeForm.constructor)
    const bufferModule = 'node:buffer'
    const { File: NodeFile } = (await import(
      /* @vite-ignore */ bufferModule
    )) as {
      File: typeof File
    }
    vi.stubGlobal('File', NodeFile)
    const asset = {
      ...redAssetFixture,
      id: 'arte-nova.png',
      originAlias: 'Força antiga',
      originId: 'fixture.forca-antiga',
    }
    let attempts = 0
    server.use(
      http.post('*/lab/content/assets', async ({ request }) => {
        const multipart = await request.formData()
        expect(multipart.get('file')).toMatchObject({ name: 'arte.png' })
        expect(multipart.get('originAlias')).toBe('Força atual')
        expect(multipart.get('originId')).toBe('fixture.pendente')
        return attempts++ === 0
          ? HttpResponse.json(asset, { status: 201 })
          : HttpResponse.json(
              { error: { code: 'ASSET_INVALID', message: 'Imagem inválida.' } },
              { status: 400 },
            )
      }),
    )
    renderEditor()
    await newCard('Atributo')
    type('Identificador', 'pendente')
    type('Tipo', 'synergy')
    type('Nome', 'Força atual')
    const upload = () =>
      fireEvent.change(field('Enviar imagem'), {
        target: {
          files: [new File(['arte'], 'arte.png', { type: 'image/png' })],
        },
      })
    upload()
    const label = `Força antiga | fixture.forca-antiga | ID ${asset.id}`
    await waitFor(() => expect(field('Arte')).toHaveValue(label))
    upload()
    expect(await within(form()).findByRole('alert')).toHaveTextContent(
      'Imagem inválida.',
    )
    expect(field('Arte')).toHaveValue(label)
    expect(field('Identificador')).toHaveValue('pendente')
  })
})

it('REQ-177: encontra a mesma arte por qualquer vínculo, apelido, ID ou URL', async () => {
  server.use(
    http.get('*/lab/content/assets', ({ request }) => {
      expect(new URL(request.url).searchParams.get('include')).toBe(
        'linkedCards',
      )
      return HttpResponse.json([
        {
          ...redAssetFixture,
          nickname: 'Pôr do sol',
          linkedCards: [
            { cardId: 'fixture.a', name: 'Lâmina Antiga' },
            { cardId: 'fixture.b', name: 'Guardião de Bronze' },
          ],
        },
        { ...blueAssetFixture, nickname: null, linkedCards: [] },
      ])
    }),
  )
  renderEditor()
  await newCard('Atributo')
  type('Tipo', 'enhanced')
  const search = screen.getByRole('combobox', { name: 'Arte' })
  for (const query of [
    'LAMINA',
    'guardiao',
    'por do',
    redAssetFixture.id,
    redAssetFixture.url,
  ]) {
    fireEvent.change(search, { target: { value: query } })
    expect(
      await artOptions().findByRole('option', {
        name: /^Pôr do sol \| ID /,
      }),
    ).toBeVisible()
    expect(artOptions().getAllByRole('option')).toHaveLength(1)
  }
  fireEvent.change(search, { target: { value: blueAssetFixture.url } })
  expect(
    artOptions().getByRole('option', { name: blueAssetFixture.id }),
  ).toBeVisible()
})

const notifications = () =>
  screen.getByRole('region', { name: 'Notificações do laboratório' })

describe('REQ-186 e REQ-187', () => {
  it.each(['Salvar rascunho', 'Publicar'])(
    'volta à coleção com toast ao usar %s numa carta nova',
    async (action) => {
      const router = renderEditor()
      await newCard('Atributo')
      fillForca('forca')
      fireEvent.click(within(form()).getByRole('button', { name: action }))
      if (action === 'Publicar') fireEvent.click(dialogButton('Publicar'))
      await waitFor(() =>
        expect(router.state.location.search).toBe('?colecao=fixture'),
      )
      expect(
        await screen.findByRole('region', { name: 'Cartas' }),
      ).toBeInTheDocument()
      expect(
        within(notifications())
          .getAllByRole('status')
          .map((item) => item.textContent),
      ).toEqual([
        action === 'Publicar' ? 'Carta publicada.' : 'Rascunho salvo.',
      ])
    },
  )

  it.each(['create', 'publish', 'publish after editing'])(
    'mantém os dados e o erro por campo após falha em %s',
    async (step) => {
      const failure = () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                message: 'Confira o atributo.',
                fields: [{ path: 'slug', message: 'Identificador recusado.' }],
              },
            },
          },
          { status: 400 },
        )
      server.use(
        http.post(step === 'create' ? cardsUrl : cardUrl + '/publish', failure),
      )
      const router = renderEditor()
      await newCard('Atributo')
      fillForca('forca')
      fireEvent.click(step === 'create' ? saveButton() : publishButton())
      if (step !== 'create') fireEvent.click(dialogButton('Publicar'))
      await waitFor(() =>
        expect(within(notifications()).getByRole('alert')).toHaveTextContent(
          'Confira o atributo.',
        ),
      )
      expect(within(notifications()).getByRole('alert')).toHaveTextContent(
        'Conteúdo inválido.',
      )
      expect(field('Identificador')).toHaveAccessibleDescription(
        'Identificador recusado.',
      )
      expect(field('Identificador')).toHaveValue('forca')
      expect(field('Nome')).toHaveValue('Força')
      expect(router.state.location.pathname.endsWith('/cartas/nova')).toBe(true)
      if (step !== 'create') {
        server.resetHandlers()
        const createAgain = vi.fn()
        const saveDraft = vi.fn()
        server.use(
          http.post(cardsUrl, () => {
            createAgain()
            return HttpResponse.error()
          }),
          http.put(cardUrl, async ({ request }) => {
            saveDraft(await request.json())
            return HttpResponse.json(forcaDraftFixture)
          }),
        )
        if (step === 'publish after editing') type('Nome', 'Força revisada')
        fireEvent.click(publishButton())
        fireEvent.click(dialogButton('Publicar'))
        await waitFor(() =>
          expect(router.state.location.search).toBe('?colecao=fixture'),
        )
        expect(createAgain).not.toHaveBeenCalled()
        if (step === 'publish after editing') {
          expect(saveDraft).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ name: 'Força revisada' }),
          )
        } else {
          expect(saveDraft).not.toHaveBeenCalled()
        }
      }
    },
  )

  it('mostra a ajuda de salvar por foco e a de publicar por hover', async () => {
    renderEditor()
    await newCard('Atributo')
    fillForca('forca')
    fireEvent.focus(saveButton())
    expect(screen.getByRole('tooltip')).toHaveTextContent(/rascunho.*editor/i)
    fireEvent.blur(saveButton())
    fireEvent.mouseEnter(publishButton())
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      /api.*catálogo.*jogo/i,
    )
  })

  it.each(['pointer', 'keyboard', 'menu'])(
    'exibe uma única arte e amplia por %s com retorno de foco',
    async (trigger) => {
      renderEditor()
      await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
      await waitFor(() =>
        expect(artOptions().getAllByRole('option')).toHaveLength(4),
      )
      chooseArt(redAssetFixture.id)
      const image = screen.getByRole('img', { name: 'Arte da carta' })
      expect(screen.getAllByRole('img', { name: /Arte/ })).toEqual([image])
      expect(
        screen.queryByRole('heading', {
          name: /Arte ampliada|Pré-visualização/,
        }),
      ).toBeNull()
      const target = screen.getByRole('button', {
        name: 'Ampliar arte da carta',
      })
      if (trigger === 'pointer') fireEvent.contextMenu(image)
      else
        fireEvent.keyDown(
          target,
          trigger === 'keyboard'
            ? { key: 'F10', shiftKey: true }
            : { key: 'ContextMenu' },
        )
      const dialog = screen.getByRole('dialog', { name: /Carta ampliada/ })
      expect(within(dialog).getByRole('img')).toHaveAttribute(
        'src',
        redAssetFixture.url,
      )
      expect(dialog).toHaveFocus()
      fireEvent.keyDown(dialog, { key: 'Escape' })
      expect(dialog).not.toBeVisible()
      expect(target).toHaveFocus()
    },
  )
})

describe('REQ-189: atributos, equipamento e fluxo de efeitos', () => {
  it('alterna o tipo de uma carta existente e conserva o efeito até salvar', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Força · Atributo · Publicada')
    const effects = rulesGroup('Efeitos')
    const add = within(effects).getByRole('button', { name: 'Adicionar' })
    expect(add).toBeDisabled()
    expect(field('Atributo 1')).toHaveValue('strength')
    expect(field('Ajuste de preço')).toHaveAccessibleDescription(/Mercado/)
    type('Tipo', 'enhanced')
    expect(add).toBeEnabled()
    const attributes = within(rulesGroup('Atributos'))
    fireEvent.click(attributes.getByRole('button', { name: 'Adicionar' }))
    type('Atributo 2', 'luck')
    addRule(effects, 'Recupera vida.')
    type('Tipo', 'basic')
    expect(field('Atributo 2')).toHaveValue('luck')
    expect(saveButton()).toBeDisabled()
    type('Tipo', 'synergy')
    const secondAttribute = attributes.getAllByRole('listitem')[1]
    fireEvent.click(
      within(secondAttribute).getByRole('button', { name: 'Remover' }),
    )
    expect(add).toBeDisabled()
    type('Tipo', 'enhanced')
    expect(effects).toHaveTextContent('Recupera vida.')
    type('Tipo', 'synergy')
    type('Ajuste de preço', '1.2')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        attributeKind: 'synergy',
        attributes: ['strength'],
        priceMultiplier: 1.2,
        effects: [],
      }),
    )
  })

  it('REQ-199 e REQ-200: edita etiqueta e valor do modificador e envia a ordem da lista', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    const tags = within(listRegion('Etiquetas'))
    fireEvent.click(
      tags.getByRole('button', { name: 'Editar etiqueta espada' }),
    )
    expect(field('Nome da etiqueta')).toHaveValue('espada')
    type('Nome da etiqueta', 'lâmina')
    fireEvent.click(tags.getByRole('button', { name: 'Confirmar' }))
    addTag('aço')
    const modifiers = within(listRegion('Modificadores'))
    fireEvent.click(
      modifiers.getByRole('button', { name: 'Editar modificador Ataque' }),
    )
    expect(modifiers.getByRole('radio', { name: 'Ataque' })).toBeChecked()
    expect(modifiers.queryByRole('radio', { name: 'Precisão' })).toBeNull()
    type('Valor do modificador', '4')
    fireEvent.click(modifiers.getByRole('button', { name: 'Confirmar' }))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        tags: ['lâmina', 'duas mãos', 'aço'],
        modifiers: [
          { modifier: 'attack', value: 4 },
          { modifier: 'accuracy', value: 1 },
        ],
      }),
    )
  })

  it.each(['Item', 'Zona'])(
    'explica cada seletor do efeito em %s',
    async (cardType) => {
      renderEditor()
      await newCard(cardType)
      fireEvent.click(
        within(rulesGroup('Efeitos')).getByRole('button', {
          name: 'Adicionar',
        }),
      )
      const dialog = within(screen.getByRole('dialog'))
      expect(dialog.getByRole('heading', { name: /Descrição/ })).toBeVisible()
      expect(field('Texto').tagName).toBe('TEXTAREA')
      expect(dialogButton('Voltar').parentElement).toBe(
        dialogButton('Avançar').parentElement,
      )
      type('Texto', 'Altera o ataque.')
      fireEvent.click(dialogButton('Avançar'))
      type('Tipo de ativação', 'modifierFlat')
      for (const select of dialog.getAllByRole('combobox')) {
        expect(select).toHaveAccessibleDescription(/\S/)
      }
      expect(field('Modificador')).toHaveAccessibleDescription(/valor/i)
      expect(
        field(cardType === 'Zona' ? 'Polaridade' : 'Marcação'),
      ).toHaveAccessibleDescription(/efeito/i)
    },
  )

  it('REQ-189: explica os seletores condicionais de gatilho, custo e duração do efeito', async () => {
    renderEditor()
    await newCard('Item')
    fireEvent.click(
      within(rulesGroup('Efeitos')).getByRole('button', { name: 'Adicionar' }),
    )
    const dialog = within(screen.getByRole('dialog'))
    type('Texto', 'Efeito condicional.')
    fireEvent.click(dialogButton('Avançar'))
    type('Tipo de custo', 'spendVigor')
    type('Tipo de duração', 'forOwnTurns')
    const selects = dialog.getAllByRole('combobox')
    expect(selects.length).toBeGreaterThan(3)
    const without = selects
      .filter((select) => !select.hasAttribute('aria-describedby'))
      .map((select) => (select as HTMLSelectElement).labels[0]?.textContent)
    expect(without).toEqual([])
  })
})

it('REQ-195: envia custos e atributos bloqueados durante a permanência na zona', async () => {
  const bodies = recordBodies()
  renderEditor()
  await newCard('Zona')
  type('Identificador', 'praca-restrita')
  type('Título', 'Praça restrita')
  type('Tipo de zona', 'urban')
  type('Local', 'Cidade')
  addRule(rulesGroup('Efeitos'), 'Bloqueia pagamentos.', undefined, () => {
    type('Tipo de ativação', 'restrictPayment')
    fireEvent.click(field('Ouro'))
    fireEvent.click(field('Pontos de ação'))
    fireEvent.click(field('Sanidade'))
    type('Tipo de duração', 'whileInThisZone')
  })
  fireEvent.click(saveButton())
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0].body).toMatchObject({
    effects: [
      {
        activation: [
          {
            kind: 'restrictPayment',
            costKinds: ['payGold', 'actionPoints'],
            attributes: ['sanity'],
          },
        ],
        duration: { kind: 'whileInThisZone' },
      },
    ],
  })
})

it('REQ-194: oferece perda de ouro e conserva as demais ativações ao adicionar uma entrada', async () => {
  const bodies = recordBodies()
  renderEditor()
  await newCard('Item')
  type('Identificador', 'efeito-composto')
  type('Nome', 'Efeito composto')
  type('Categoria', 'material')
  type('Raridade', 'common')
  addRule(rulesGroup('Efeitos'), 'Cura e perde ouro.', undefined, () => {
    type('Tipo de ativação', 'heal')
    fireEvent.click(dialogButton('Adicionar ativação'))
    type('Tipo de ativação 2', 'loseGold')
  })
  editRule(rulesGroup('Efeitos'))
  type('Tipo de ativação 2', 'gainPeak')
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0].body).toMatchObject({
    effects: [
      {
        activation: [{ kind: 'heal' }, { kind: 'gainPeak' }],
      },
    ],
  })
})

it('REQ-194: altera a cura de uma habilidade legada de montaria e preserva o segundo efeito na reabertura', async () => {
  const bodies = recordBodies()
  const imported: Effect[] = [
    {
      text: 'Cura e ganha ouro.',
      trigger: null,
      cost: [],
      activation: [
        { kind: 'heal', amount: 2 },
        { kind: 'gainGold', amount: 1 },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
    {
      text: 'Remove penalidades.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'removeDebuffs', target: 'self' }],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ]
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  let card = cardSchema.parse({
    ...warPonyFixture,
    abilities: [{ ...warPonyFixture.abilities[0], effects: imported }],
  })
  let reads = 0
  const url = '*/lab/content/cards/fixture.war-pony'
  server.use(
    http.get(url, () => {
      reads += 1
      return HttpResponse.json({ status: 'published', card })
    }),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Pônei de Guerra · Montaria · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  fireEvent.change(
    within(screen.getByRole('dialog')).getByLabelText(
      'Pontos de vida da cura 1.1',
    ),
    { target: { value: '5' } },
  )
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].method).toBe('PUT')
  const editedEffects: Effect[] = [
    {
      ...imported[0],
      activation: [{ kind: 'heal', amount: 5 }, imported[0].activation[1]],
    },
    imported[1],
  ]
  expect(bodies[0].body).toHaveProperty('abilities.0.effects', editedEffects)
  const readsBeforeReopen = reads
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(reads).toBeGreaterThan(readsBeforeReopen))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Pontos de vida da cura 1.1')).toHaveValue(5)
  expect(reopened.getByLabelText('Quantidade de ouro ganho 1.2')).toHaveValue(1)
  fireEvent.change(reopened.getByLabelText('Quantidade de ouro ganho 1.2'), {
    target: { value: '2' },
  })
  expect(
    within(
      reopened.getByRole('group', { name: 'Ativações em Preparar' }),
    ).getByText(imported[1].text),
  ).toBeVisible()

  fireEvent.click(
    reopened.getByRole('button', { name: 'Adicionar cura imediata' }),
  )
  fireEvent.change(reopened.getByLabelText('Pontos de vida da cura 3.1'), {
    target: { value: '4' },
  })
  fireEvent.click(
    reopened.getByRole('button', { name: 'Adicionar conserto próprio' }),
  )
  fireEvent.click(
    reopened.getByRole('button', { name: 'Adicionar ganho de ouro' }),
  )
  fireEvent.change(reopened.getByLabelText('Quantidade de ouro ganho 5.1'), {
    target: { value: '3' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(bodies).toHaveLength(2))
  expect(bodies[1].method).toBe('PUT')
  const effectsWithRepair: Effect[] = [
    {
      ...editedEffects[0],
      activation: [
        editedEffects[0].activation[0],
        { kind: 'gainGold', amount: 2 },
      ],
    },
    editedEffects[1],
    {
      text: 'Recupera pontos de vida.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'heal', amount: 4 }],
      duration: { kind: 'immediate' },
      mark: null,
    },
    {
      text: 'Conserta os próprios equipamentos em uso.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'repairEquipment', target: 'self' }],
      duration: { kind: 'immediate' },
      mark: null,
    },
    {
      text: 'Concede moedas de ouro.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'gainGold', amount: 3 }],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ]
  expect(bodies[1].body).toHaveProperty(
    'abilities.0.effects',
    effectsWithRepair,
  )
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const finalDialog = within(screen.getByRole('dialog'))
  expect(
    finalDialog.getByLabelText('Quantidade de ouro ganho 5.1'),
  ).toHaveValue(3)
  expect(
    finalDialog.getByRole('group', { name: 'Ativações em Preparar' }),
  ).toHaveTextContent('Equipamentos do próprio usuário')
  setAt('Alvo', 'opponent')
  expect(
    finalDialog.queryByRole('button', { name: 'Adicionar ganho de ouro' }),
  ).toBeNull()
  expect(
    finalDialog.queryByRole('button', { name: 'Adicionar dano de efeito' }),
  ).toBeNull()
  setAt('Momento de uso', 'combat')
  fireEvent.click(
    finalDialog.getByRole('button', { name: 'Adicionar dano de efeito' }),
  )
  fireEvent.change(
    finalDialog.getByLabelText('Quantidade de dano de efeito 6.1'),
    {
      target: { value: '6' },
    },
  )
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(bodies).toHaveLength(3))
  expect(bodies[2].body).toHaveProperty('abilities.0.effects', [
    ...effectsWithRepair,
    {
      text: 'Causa dano de efeito.',
      trigger: null,
      cost: [],
      activation: [{ kind: 'effectDamage', amount: 6 }],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ])
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  expect(screen.getByLabelText('Quantidade de dano de efeito 6.1')).toHaveValue(
    6,
  )
})

it('REQ-194: edita custos de efeitos diretos e preserva a habilidade legada na reabertura', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const direct: Effect = {
    text: 'Recupera vida.',
    trigger: null,
    cost: [
      { kind: 'spendVigor', amount: 2 },
      {
        kind: 'offerResources',
        requirements: [],
        constraint: 'none',
        exclude: [],
      },
    ],
    activation: [{ kind: 'heal', amount: 2 }],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const triggered: Effect = {
    ...direct,
    trigger: {
      kind: 'onAbilityUsed',
      slots: [],
      excludeSlots: [],
      tags: [],
      cardId: null,
    },
    text: 'Efeito disparado.',
  }
  const ability = {
    ...warPonyFixture.abilities[0],
    cost: [{ kind: 'payGold', amount: 7 }],
    cooldown: 2,
    usesPerTurn: 3,
    effects: [direct, triggered],
  }
  let card = cardSchema.parse({ ...warPonyFixture, abilities: [ability] })
  let reads = 0
  const url = '*/lab/content/cards/fixture.war-pony'
  server.use(
    http.get(url, () => {
      reads += 1
      return HttpResponse.json({ status: 'published', card })
    }),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Pônei de Guerra · Montaria · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  setAt('Forma', 'passive')
  expect(
    screen.queryByRole('group', { name: 'Custos por efeito' }),
  ).not.toBeInTheDocument()
  setAt('Forma', 'targeted')
  const costs = within(
    screen.getByRole('group', { name: 'Custos do efeito 1' }),
  )
  expect(
    screen.queryByRole('group', { name: 'Custos do efeito 2' }),
  ).not.toBeInTheDocument()
  fireEvent.change(costs.getByLabelText('Valor fixo'), {
    target: { value: '5' },
  })
  const add = costs.getByLabelText('Novo custo')
  expect(
    within(add).queryByRole('option', { name: 'Oferecer recursos' }),
  ).not.toBeInTheDocument()
  fireEvent.change(add, { target: { value: 'discardWholeHand' } })
  fireEvent.click(costs.getByRole('button', { name: 'Adicionar custo' }))
  fireEvent.change(add, { target: { value: 'manipulateAttributeCards' } })
  fireEvent.click(costs.getByRole('button', { name: 'Adicionar custo' }))
  const modes = within(costs.getByLabelText('Operação'))
  expect(
    modes
      .getAllByRole('option')
      .map((option) => option.getAttribute('value'))
      .filter(Boolean),
  ).toEqual(['millTop', 'millBottom', 'reshuffleDiscard', 'reshuffleHand'])
  fireEvent.click(costs.getByRole('button', { name: 'Remover custo 4' }))
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].method).toBe('PUT')
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        ...direct,
        cost: [
          { kind: 'spendVigor', amount: 5 },
          direct.cost[1],
          { kind: 'discardWholeHand', minimum: 1 },
        ],
      },
      triggered,
    ],
  })
  const readsBeforeReopen = reads
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(reads).toBeGreaterThan(readsBeforeReopen))
  editRule(rulesGroup('Habilidades'))
  const reopenedCosts = within(
    screen.getByRole('group', { name: 'Custos do efeito 1' }),
  )
  expect(reopenedCosts.getByLabelText('Valor fixo')).toHaveValue('5')
  expect(
    reopenedCosts.getByText('Configuração importada (offerResources)'),
  ).toBeVisible()
  expect(reopenedCosts.getByLabelText('Mínimo para descartar')).toHaveValue('1')
})

it('REQ-194: cria cura reativa de Água e reabre gatilhos sem alterar o efeito importado', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const heal: Effect = {
    text: 'Recupera vida.',
    trigger: null,
    cost: [],
    activation: [{ kind: 'heal', amount: 2 }],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const imported: Effect = {
    ...heal,
    trigger: { kind: 'onEnterThisZone' },
    activation: [...heal.activation, { kind: 'restoreVigor', amount: 1 }],
  }
  const modifier: Effect = {
    ...heal,
    text: 'Aumenta a Defesa.',
    activation: [
      { kind: 'modifierFlat', changes: [{ modifier: 'defense', amount: 1 }] },
    ],
  }
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'passive',
    target: 'self',
    timing: 'both',
    effects: [heal, imported, modifier],
  }
  let card = cardSchema.parse({ ...warPonyFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.war-pony'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Pônei de Guerra · Montaria · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  const addReactiveHealing = 'Adicionar cura ao receber dano de Água'
  setAt('Momento de uso', 'outsideCombat')
  expect(dialog.queryByRole('button', { name: addReactiveHealing })).toBeNull()
  expect(
    dialog
      .getByLabelText('Tipo de gatilho do efeito 1')
      .querySelector('option[value="onElementDamageTaken"]'),
  ).toBeNull()
  setAt('Momento de uso', 'both')
  fireEvent.click(dialog.getByRole('button', { name: addReactiveHealing }))
  fireEvent.change(dialog.getByLabelText('Pontos de vida da cura 4.1'), {
    target: { value: '4' },
  })
  const trigger = dialog.getByLabelText('Tipo de gatilho do efeito 1')
  trigger.focus()
  expect(trigger).toHaveFocus()
  fireEvent.change(trigger, { target: { value: 'onElementDamageTaken' } })
  const group = within(
    dialog.getByRole('group', { name: 'Gatilho do efeito 1' }),
  )
  fireEvent.change(group.getByLabelText('Elemento'), {
    target: { value: 'water' },
  })
  fireEvent.change(dialog.getByLabelText('Pontos de vida da cura 1.1'), {
    target: { value: '3' },
  })
  expect(dialog.queryByLabelText('Pontos de vida da cura 2.1')).toBeNull()
  expect(dialog.getByLabelText('Tipo de gatilho do efeito 2')).toHaveValue(
    'legacy',
  )
  expect(trigger.querySelector('option[value="onEnterThisZone"]')).toBeNull()
  expect(trigger.querySelector('option[value="whileEnemyCount"]')).toBeNull()
  const modifierGroup = within(
    dialog.getByRole('group', { name: 'Gatilho do efeito 3' }),
  )
  const modifierTrigger = modifierGroup.getByLabelText(
    'Tipo de gatilho do efeito 3',
  )
  fireEvent.change(modifierTrigger, {
    target: { value: 'whileUsedAbilitiesSameElement' },
  })
  expect(modifierTrigger).toHaveValue('whileUsedAbilitiesSameElement')
  fireEvent.change(modifierTrigger, { target: { value: 'whileEnemyCount' } })
  fireEvent.change(modifierGroup.getByLabelText('Inimigos vivos'), {
    target: { value: '2' },
  })
  fireEvent.change(modifierGroup.getByLabelText('Comparação'), {
    target: { value: 'gte' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].method).toBe('PUT')
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        ...heal,
        trigger: { kind: 'onElementDamageTaken', element: 'water' },
        activation: [{ kind: 'heal', amount: 3 }],
      },
      imported,
      {
        ...modifier,
        trigger: { kind: 'whileEnemyCount', count: 2, op: 'gte' },
      },
      {
        ...heal,
        text: 'Recupera pontos de vida.',
        trigger: { kind: 'onElementDamageTaken', element: 'water' },
        activation: [{ kind: 'heal', amount: 4 }],
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Tipo de gatilho do efeito 1')).toHaveValue(
    'onElementDamageTaken',
  )
  expect(reopened.getByLabelText('Pontos de vida da cura 1.1')).toHaveValue(3)
  expect(reopened.getByLabelText('Pontos de vida da cura 4.1')).toHaveValue(4)
  expect(
    within(
      reopened.getByRole('group', { name: 'Gatilho do efeito 1' }),
    ).getByLabelText('Elemento'),
  ).toHaveValue('water')
})

it('REQ-194: cria dano por vantagem elemental em área e preserva o efeito legado', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const imported: Effect = {
    text: 'Dano adicional importado.',
    trigger: { kind: 'onEnterThisZone' },
    cost: [],
    activation: [
      { kind: 'effectDamage', amount: 2 },
      { kind: 'gainGold', amount: 1 },
    ],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'area',
    target: 'allOpponents',
    timing: 'combat',
    element: 'water',
    power: 16,
    effects: [imported],
  }
  let card = cardSchema.parse({ ...warPonyFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.war-pony'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Pônei de Guerra · Montaria · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar dano ao acertar com vantagem elemental'
  for (const [label, excluded, eligible] of [
    ['Forma', 'targeted', 'area'],
    ['Alvo', 'opponent', 'allOpponents'],
    ['Momento de uso', 'outsideCombat', 'combat'],
    ['Elemento', '', 'water'],
    ['Poder', '', '16'],
  ]) {
    setAt(label, excluded)
    expect(dialog.queryByRole('button', { name: action })).toBeNull()
    setAt(label, eligible)
  }
  fireEvent.click(dialog.getByRole('button', { name: action }))
  const amountLabel = 'Quantidade de dano de efeito 2.1'
  expect(dialog.getByLabelText(amountLabel)).toHaveValue(1)
  fireEvent.change(dialog.getByLabelText(amountLabel), {
    target: { value: '4' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      imported,
      {
        text: 'Causa dano de efeito ao acertar com vantagem elemental.',
        trigger: { kind: 'onElementalAdvantageHit' },
        cost: [],
        activation: [{ kind: 'effectDamage', amount: 4 }],
        duration: { kind: 'immediate' },
        mark: null,
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(amountLabel)).toHaveValue(4)
  expect(reopened.getByLabelText('Tipo de gatilho do efeito 2')).toHaveValue(
    'onElementalAdvantageHit',
  )
})

it('REQ-194: cria cura reativa a Fogo com pagamento opcional e preserva o efeito legado', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const imported: Effect = {
    text: 'Dano adicional importado.',
    trigger: { kind: 'onEnterThisZone' },
    cost: [],
    activation: [
      { kind: 'effectDamage', amount: 2 },
      { kind: 'gainGold', amount: 1 },
    ],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'passive',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [imported],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar cura ao receber dano de Fogo'
  for (const [label, excluded, eligible] of [
    ['Forma', 'targeted', 'passive'],
    ['Alvo', 'opponent', 'self'],
    ['Momento de uso', 'outsideCombat', 'combat'],
  ]) {
    setAt(label, excluded)
    expect(dialog.queryByRole('button', { name: action })).toBeNull()
    setAt(label, eligible)
  }
  fireEvent.click(dialog.getByRole('button', { name: action }))
  const amountLabel = 'Pontos de vida da cura 2.1'
  expect(dialog.getByLabelText(amountLabel)).toHaveValue(1)
  fireEvent.change(dialog.getByLabelText(amountLabel), {
    target: { value: '4' },
  })
  const costs = within(
    dialog.getByRole('group', { name: 'Custos do efeito 2' }),
  )
  const addGold = () => {
    fireEvent.change(costs.getByLabelText('Novo custo'), {
      target: { value: 'payGold' },
    })
    fireEvent.click(costs.getByRole('button', { name: 'Adicionar custo' }))
  }
  addGold()
  fireEvent.click(costs.getByRole('button', { name: 'Remover custo 1' }))
  expect(costs.queryByRole('group', { name: 'Custo 1' })).toBeNull()
  addGold()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      imported,
      {
        text: 'Recupera pontos de vida.',
        trigger: { kind: 'onElementDamageTaken', element: 'fire' },
        cost: [{ kind: 'payGold', amount: 1 }],
        activation: [{ kind: 'heal', amount: 4 }],
        duration: { kind: 'immediate' },
        mark: null,
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(amountLabel)).toHaveValue(4)
  expect(
    reopened.getByRole('group', { name: 'Custos do efeito 2' }),
  ).toHaveTextContent('Pagar ouro')
  expect(
    within(
      reopened.getByRole('group', { name: 'Gatilho do efeito 2' }),
    ).getByLabelText('Elemento'),
  ).toHaveValue('fire')
  expect(reopened.getByLabelText('Tipo de gatilho do efeito 2')).toHaveValue(
    'onElementDamageTaken',
  )
})

it('REQ-194: fixa cura sem marca nos desfechos de êxito e revés do evento aleatório', async () => {
  const bodies = recordBodies()
  const imported = {
    type: 'effect',
    effect: {
      text: 'Cura e ganha ouro.',
      activation: [
        { kind: 'heal', amount: 2 },
        { kind: 'gainGold', amount: 1 },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
  }
  let card = cardSchema.parse({
    ...executableEventFixture,
    goodOutcome: { ...executableEventFixture.goodOutcome, steps: [imported] },
    // A fixture ganhou passos na coisa ruim (T-257); aqui ela começa vazia.
    badOutcome: { ...executableEventFixture.badOutcome, steps: [] },
  })
  const url = '*/lab/content/cards/fixture.event-cart-test'
  server.use(
    http.get(url, () => HttpResponse.json({ status: 'published', card })),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const cardName = 'Carroça na estrada · Evento aleatório · Publicada'
  await openCard(cardName)
  editRule(rulesGroup('Passos da coisa boa'))
  fireEvent.change(
    within(screen.getByRole('dialog')).getAllByLabelText('Valor')[0],
    { target: { value: '6' } },
  )
  fireEvent.click(dialogButton('Concluir'))
  for (const name of ['Passos da coisa boa', 'Passos da coisa ruim']) {
    addOutcomeStep(name, 'effect', () => {
      const dialog = within(screen.getByRole('dialog'))
      type('Descrição do efeito', 'Recupera vida.')
      addActivation()
      type('Tipo de ativação', 'heal')
      type('Valor', '3')
      expect(dialog.queryByRole('combobox', { name: 'Duração' })).toBeNull()
      expect(dialog.getByText(/cura imediata, sem marca/i)).toBeVisible()
    })
  }
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  const steps = [
    {
      type: 'effect',
      effect: {
        text: 'Recupera vida.',
        activation: [{ kind: 'heal', amount: 3 }],
        duration: { kind: 'immediate' },
        mark: null,
      },
    },
  ]
  expect(bodies[0].body).toMatchObject({
    goodOutcome: {
      steps: [
        {
          ...imported,
          effect: {
            ...imported.effect,
            activation: [
              { kind: 'heal', amount: 6 },
              imported.effect.activation[1],
            ],
          },
        },
        ...steps,
      ],
    },
    badOutcome: { steps },
  })
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(cardName)
  const values = (group: string, row: number) => {
    const rows = within(rulesGroup(group)).getAllByRole('row').slice(1)
    fireEvent.click(within(rows[row]).getByRole('button', { name: 'Editar' }))
    goToStep()
    const found = within(screen.getByRole('dialog'))
      .getAllByLabelText('Valor')
      .map((input) => (input as HTMLInputElement).value)
    fireEvent.click(dialogButton('Concluir'))
    return found
  }
  expect(values('Passos da coisa boa', 0)).toEqual(['6', '1'])
  expect(values('Passos da coisa boa', 1)).toEqual(['3'])
  expect(values('Passos da coisa ruim', 0)).toEqual(['3'])
})

it('REQ-194: cria Defesa de passiva inimiga por contagem de vivos e reabre o efeito', async () => {
  const bodies = recordBodies()
  const combat = executableCombatCardFixture
  const enemy = combat.enemies[0]
  const imported: Effect = {
    text: 'Efeito importado.',
    trigger: { kind: 'onElementDamageTaken', element: 'water' },
    cost: [],
    activation: [
      { kind: 'heal', amount: 2 },
      { kind: 'restoreVigor', amount: 1 },
    ],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const ability = {
    ...enemy.abilities[0],
    form: 'passive',
    target: 'self',
    timing: 'combat',
    power: null,
    effects: [imported],
  }
  let card = cardSchema.parse({
    ...combat,
    id: 'fixture.howling-wolves',
    enemies: [{ ...enemy, abilities: [ability] }, ...combat.enemies.slice(1)],
  })
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(cardUrl, read),
    http.put(cardUrl, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Lobos Uivantes · Evento de combate · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar Defesa por contagem de inimigos vivos'
  for (const [label, excluded, eligible] of [
    ['Forma', 'targeted', 'passive'],
    ['Alvo', 'opponent', 'self'],
    ['Momento de uso', 'outsideCombat', 'combat'],
  ]) {
    setAt(label, excluded)
    expect(dialog.queryByRole('button', { name: action })).toBeNull()
    setAt(label, eligible)
  }
  fireEvent.click(dialog.getByRole('button', { name: action }))
  expect(
    dialog.getByText('Defesa +4 enquanto houver exatamente um inimigo vivo.'),
  ).toBeVisible()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('enemies.0.abilities.0.effects', [
    imported,
    {
      text: 'Defesa +4 enquanto houver exatamente um inimigo vivo.',
      trigger: { kind: 'whileEnemyCount', count: 1, op: 'eq' },
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'defense', amount: 4 }] },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ])
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const editing = within(screen.getByRole('dialog'))
  expect(
    editing.getByText('Defesa +4 enquanto houver exatamente um inimigo vivo.'),
  ).toBeVisible()
  const amountLabel = 'Bônus de Defesa do efeito 2'
  const amount = editing.getByLabelText(amountLabel)
  expect(amount).toHaveValue(4)
  fireEvent.change(amount, { target: { value: '5' } })
  const trigger = within(
    editing.getByRole('group', { name: 'Gatilho do efeito 2' }),
  )
  expect(
    trigger.getByText('Defesa +5 enquanto houver exatamente um inimigo vivo.'),
  ).toBeVisible()
  expect(trigger.getByLabelText('Comparação')).toHaveValue('eq')
  expect(trigger.getByLabelText('Inimigos vivos')).toHaveValue('1')
  fireEvent.change(trigger.getByLabelText('Comparação'), {
    target: { value: 'gte' },
  })
  expect(
    trigger.getByText('Defesa +5 enquanto houver pelo menos um inimigo vivo.'),
  ).toBeVisible()
  fireEvent.change(trigger.getByLabelText('Inimigos vivos'), {
    target: { value: '2' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[1].body).toHaveProperty('enemies.0.abilities.0.effects', [
    imported,
    {
      text: 'Defesa +5 enquanto houver pelo menos 2 inimigos vivos.',
      trigger: { kind: 'whileEnemyCount', count: 2, op: 'gte' },
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'defense', amount: 5 }] },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ])
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(amountLabel)).toHaveValue(5)
  const reopenedTrigger = within(
    reopened.getByRole('group', { name: 'Gatilho do efeito 2' }),
  )
  expect(reopenedTrigger.getByLabelText('Comparação')).toHaveValue('gte')
  expect(reopenedTrigger.getByLabelText('Inimigos vivos')).toHaveValue('2')
  expect(
    reopenedTrigger.getByText(
      'Defesa +5 enquanto houver pelo menos 2 inimigos vivos.',
    ),
  ).toBeVisible()
})

it('REQ-194: cria Defesa de passiva inimiga por histórico elemental e reabre o efeito', async () => {
  const bodies = recordBodies()
  const combat = executableCombatCardFixture
  const enemy = combat.enemies[0]
  const imported: Effect = {
    text: 'Efeito importado.',
    trigger: { kind: 'onElementDamageTaken', element: 'water' },
    cost: [],
    activation: [
      { kind: 'heal', amount: 2 },
      { kind: 'restoreVigor', amount: 1 },
    ],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const ability = {
    ...enemy.abilities[0],
    form: 'passive',
    target: 'self',
    timing: 'combat',
    power: null,
    effects: [imported],
  }
  let card = cardSchema.parse({
    ...combat,
    id: 'fixture.howling-wolves',
    enemies: [{ ...enemy, abilities: [ability] }, ...combat.enemies.slice(1)],
  })
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(cardUrl, read),
    http.put(cardUrl, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Lobos Uivantes · Evento de combate · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar Defesa por histórico elemental'
  for (const [label, excluded, eligible] of [
    ['Forma', 'targeted', 'passive'],
    ['Alvo', 'opponent', 'self'],
    ['Momento de uso', 'outsideCombat', 'combat'],
  ]) {
    setAt(label, excluded)
    expect(dialog.queryByRole('button', { name: action })).toBeNull()
    setAt(label, eligible)
  }
  fireEvent.click(dialog.getByRole('button', { name: action }))
  expect(
    dialog.getByText(
      'Defesa +4 após o primeiro uso elemental, enquanto todos os usos de habilidade deste inimigo no combate tiverem o mesmo elemento.',
    ),
  ).toBeVisible()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('enemies.0.abilities.0.effects', [
    imported,
    {
      text: 'Defesa +4 após o primeiro uso elemental, enquanto todos os usos de habilidade deste inimigo no combate tiverem o mesmo elemento.',
      trigger: { kind: 'whileUsedAbilitiesSameElement' },
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'defense', amount: 4 }] },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ])
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const editing = within(screen.getByRole('dialog'))
  expect(
    editing.getByText(
      'Defesa +4 após o primeiro uso elemental, enquanto todos os usos de habilidade deste inimigo no combate tiverem o mesmo elemento.',
    ),
  ).toBeVisible()
  const amountLabel = 'Bônus de Defesa do efeito 2'
  const amount = editing.getByLabelText(amountLabel)
  expect(amount).toHaveValue(4)
  fireEvent.change(amount, { target: { value: '5' } })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[1].body).toHaveProperty('enemies.0.abilities.0.effects', [
    imported,
    {
      text: 'Defesa +5 após o primeiro uso elemental, enquanto todos os usos de habilidade deste inimigo no combate tiverem o mesmo elemento.',
      trigger: { kind: 'whileUsedAbilitiesSameElement' },
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'defense', amount: 5 }] },
      ],
      duration: { kind: 'immediate' },
      mark: null,
    },
  ])
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades do inimigo 1'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(amountLabel)).toHaveValue(5)
})

it('REQ-194: cria modificador por turnos de combate próprios na arma, troca para Defesa e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const imported: Effect = {
    text: 'Dano adicional importado.',
    trigger: { kind: 'onEnterThisZone' },
    cost: [],
    activation: [
      { kind: 'effectDamage', amount: 2 },
      { kind: 'gainGold', amount: 1 },
    ],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [imported],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar modificador por turnos de combate próprios'
  for (const [label, excluded, eligible] of [
    ['Forma', 'passive', 'targeted'],
    ['Alvo', 'opponent', 'self'],
    ['Momento de uso', 'outsideCombat', 'combat'],
    ['Momento de uso', 'both', 'combat'],
  ]) {
    setAt(label, excluded)
    expect(dialog.queryByRole('button', { name: action })).toBeNull()
    setAt(label, eligible)
  }
  fireEvent.click(dialog.getByRole('button', { name: action }))
  const modifierLabel = 'Modificador do efeito 2'
  const amountLabel = 'Bônus do efeito 2'
  const turnsLabel = 'Turnos de combate próprios do efeito 2'
  expect(dialog.getByLabelText(modifierLabel)).toHaveValue('attack')
  expect(dialog.getByLabelText(amountLabel)).toHaveValue(2)
  expect(dialog.getByLabelText(turnsLabel)).toHaveValue(2)
  expect(
    within(dialog.getByLabelText(modifierLabel))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual([
    'Ataque',
    'Defesa',
    'Precisão',
    'Esquiva',
    'Celeridade',
    'Perfuração',
    'Reflexão',
  ])
  fireEvent.change(dialog.getByLabelText(modifierLabel), {
    target: { value: 'defense' },
  })
  fireEvent.change(dialog.getByLabelText(amountLabel), {
    target: { value: '3' },
  })
  fireEvent.change(dialog.getByLabelText(turnsLabel), {
    target: { value: '1' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      imported,
      {
        text: 'Defesa +3 por 1 turno de combate próprio.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'defense', amount: 3 }],
          },
        ],
        duration: { kind: 'forOwnCombatTurns', turns: 1 },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(modifierLabel)).toHaveValue('defense')
  expect(reopened.getByLabelText(amountLabel)).toHaveValue(3)
  expect(reopened.getByLabelText(turnsLabel)).toHaveValue(1)
  fireEvent.change(reopened.getByLabelText(turnsLabel), {
    target: { value: '2' },
  })
  expect(
    reopened.getAllByText('Defesa +3 por 2 turnos de combate próprios.'),
  ).not.toHaveLength(0)
})

it('REQ-194: troca a duração do modificador para ciclos de combate e fim do turno próprio e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  const action = 'Adicionar modificador por turnos de combate próprios'
  fireEvent.click(dialog.getByRole('button', { name: action }))
  fireEvent.click(dialog.getByRole('button', { name: action }))
  const durationLabel = (n: number) => `Duração do efeito ${n}`
  expect(dialog.getByLabelText(durationLabel(1))).toHaveValue(
    'forOwnCombatTurns',
  )
  expect(
    within(dialog.getByLabelText(durationLabel(1)))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual([
    'Turnos de combate próprios',
    'Ciclos de combate',
    'Até o fim do turno de combate próprio',
    'Até fazer um ataque',
    'Até errar um ataque',
    'Até receber dano',
    'Até vencer o combate',
    'Até o fim do combate',
    'Combates (contando este)',
    'Até usar uma habilidade',
    'Habilidades usadas',
    'Até o fim da sua vez',
    'Até o início da sua próxima vez',
    'Vezes suas (contando esta)',
    'Até o fim da rodada',
    'Rodadas (contando esta)',
    'Até sair desta zona',
    'Infinita',
    'Até o fim da partida',
  ])
  fireEvent.change(dialog.getByLabelText(durationLabel(1)), {
    target: { value: 'forCombatCycles' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(2)
  fireEvent.change(dialog.getByLabelText('Ciclos de combate do efeito 1'), {
    target: { value: '1' },
  })
  fireEvent.change(dialog.getByLabelText(durationLabel(2)), {
    target: { value: 'untilOwnCombatTurnEnd' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 2'),
  ).toBeNull()
  expect(dialog.queryByLabelText('Ciclos de combate do efeito 2')).toBeNull()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  const buff = (text: string, duration: Effect['duration']) => ({
    text,
    trigger: null,
    cost: [],
    activation: [
      { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
    ],
    duration,
    mark: 'buff',
  })
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      buff('Ataque +2 por 1 ciclo de combate.', {
        kind: 'forCombatCycles',
        cycles: 1,
      }),
      buff('Ataque +2 até o fim do turno de combate próprio.', {
        kind: 'untilOwnCombatTurnEnd',
      }),
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText(durationLabel(1))).toHaveValue(
    'forCombatCycles',
  )
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    1,
  )
  expect(reopened.getByLabelText(durationLabel(2))).toHaveValue(
    'untilOwnCombatTurnEnd',
  )
  fireEvent.change(reopened.getByLabelText('Ciclos de combate do efeito 1'), {
    target: { value: '3' },
  })
  expect(
    reopened.getAllByText('Ataque +2 por 3 ciclos de combate.'),
  ).not.toHaveLength(0)
  fireEvent.change(reopened.getByLabelText(durationLabel(2)), {
    target: { value: 'forOwnCombatTurns' },
  })
  expect(
    reopened.getByLabelText('Turnos de combate próprios do efeito 2'),
  ).toHaveValue(2)
  expect(
    reopened.getAllByText('Ataque +2 por 2 turnos de combate próprios.'),
  ).not.toHaveLength(0)
})

it('REQ-194: grava a duração até fazer um ataque sem quantidade e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'untilAttackMade' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.queryByLabelText('Ciclos de combate do efeito 1')).toBeNull()
  expect(
    dialog.getAllByText('Ataque +2 até fazer um ataque.'),
  ).not.toHaveLength(0)
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 até fazer um ataque.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'untilAttackMade' },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'untilAttackMade',
  )
  fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombatCycles' },
  })
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    2,
  )
})

it('REQ-194: oferece «Enquanto esta habilidade contínua estiver ativa» só com uma Contínua na carta, grava a própria carta e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const base = {
    ...warPonyFixture.abilities[0],
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  const ability = { ...base, id: 'impulso', form: 'targeted', target: 'self' }
  const continuous = {
    ...base,
    id: 'postura',
    form: 'continuous',
    target: 'self',
    duration: { kind: 'forOwnCombatTurns', turns: 2 },
  }
  let card = cardSchema.parse({
    ...shortSwordFixture,
    abilities: [ability, continuous],
  })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  fireEvent.click(
    within(rulesGroup('Habilidades')).getAllByRole('button', {
      name: 'Editar',
    })[0],
  )
  goToStep()
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  const duration = dialog.getByLabelText('Duração do efeito 1')
  expect(
    within(duration)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toContain('Enquanto esta habilidade contínua estiver ativa')
  fireEvent.change(duration, { target: { value: 'whileAbilityActive' } })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(
    dialog.getAllByText(
      'Ataque +2 enquanto a habilidade contínua estiver ativa.',
    ),
  ).not.toHaveLength(0)
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0.effects', [
    {
      text: 'Ataque +2 enquanto a habilidade contínua estiver ativa.',
      trigger: null,
      cost: [],
      activation: [
        { kind: 'modifierFlat', changes: [{ modifier: 'attack', amount: 2 }] },
      ],
      duration: { kind: 'whileAbilityActive', cardId: 'fixture.short-sword' },
      mark: 'buff',
    },
  ])
  expect(bodies[0].body).toHaveProperty('abilities.1', continuous)
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  fireEvent.click(
    within(rulesGroup('Habilidades')).getAllByRole('button', {
      name: 'Editar',
    })[0],
  )
  goToStep()
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'whileAbilityActive',
  )
})

it('REQ-194: não oferece «Enquanto esta habilidade contínua estiver ativa» sem uma Contínua na carta', async () => {
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  const card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  server.use(
    http.get('*/lab/content/cards/fixture.short-sword', () =>
      HttpResponse.json({ status: 'published', card }),
    ),
  )
  renderEditor()
  await openCard('Espada Curta · Equipamento · Publicada')
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  expect(
    within(dialog.getByLabelText('Duração do efeito 1'))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).not.toContain('Enquanto esta habilidade contínua estiver ativa')
})

it.each([
  ['untilAttackMissed', 'Ataque +2 até errar um ataque.'],
  ['untilDamageTaken', 'Ataque +2 até receber dano.'],
  ['untilCombatWon', 'Ataque +2 até vencer o combate.'],
  ['untilNextCombatEnd', 'Ataque +2 até o fim do combate.'],
  ['untilEndOfTurn', 'Ataque +2 até o fim da sua vez.'],
  ['untilStartOfNextTurn', 'Ataque +2 até o início da sua próxima vez.'],
  ['untilEndOfRound', 'Ataque +2 até o fim da rodada.'],
  ['untilLeaveZone', 'Ataque +2 até sair desta zona.'],
  ['infinite', 'Ataque +2 até ser removido.'],
  ['untilPartyEnd', 'Ataque +2 até o fim da partida.'],
] as const)(
  'REQ-194: grava a duração %s sem quantidade e reabre',
  async (kind, text) => {
    const bodies = recordBodies()
    if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
    const ability = {
      ...warPonyFixture.abilities[0],
      form: 'targeted',
      target: 'self',
      timing: 'combat',
      element: null,
      power: null,
      effects: [],
    }
    let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
    const url = '*/lab/content/cards/fixture.short-sword'
    const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
    server.use(
      http.get(url, read),
      http.put(url, async ({ request }) => {
        const draft = (await request.json()) as Record<string, unknown>
        card = cardSchema.parse({ ...card, ...draft })
        return HttpResponse.json({ status: 'published', card })
      }),
    )
    renderEditor()
    const name = 'Espada Curta · Equipamento · Publicada'
    await openCard(name)
    editRule(rulesGroup('Habilidades'))
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.click(
      dialog.getByRole('button', {
        name: 'Adicionar modificador por turnos de combate próprios',
      }),
    )
    fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
      target: { value: kind },
    })
    expect(
      dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
    ).toBeNull()
    expect(dialog.queryByLabelText('Ciclos de combate do efeito 1')).toBeNull()
    expect(dialog.getAllByText(text)).not.toHaveLength(0)
    fireEvent.click(dialogButton('Concluir'))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    expect(bodies[0].body).toHaveProperty('abilities.0', {
      ...ability,
      effects: [
        {
          text,
          trigger: null,
          cost: [],
          activation: [
            {
              kind: 'modifierFlat',
              changes: [{ modifier: 'attack', amount: 2 }],
            },
          ],
          duration: { kind },
          mark: 'buff',
        },
      ],
    })
    const reads = read.mock.calls.length
    await waitFor(() => expect(saveButton()).toBeEnabled())
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    await openCard(name)
    await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
    editRule(rulesGroup('Habilidades'))
    const reopened = within(screen.getByRole('dialog'))
    expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(kind)
    fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
      target: { value: 'forCombatCycles' },
    })
    expect(
      reopened.getByLabelText('Ciclos de combate do efeito 1'),
    ).toHaveValue(2)
  },
)

it('REQ-194: grava a duração por combates contando este e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombats' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.getByLabelText('Combates do efeito 1')).toHaveValue(2)
  expect(
    dialog.getAllByText('Ataque +2 por 2 combates, contando este.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Combates do efeito 1'), {
    target: { value: '1' },
  })
  expect(
    dialog.getAllByText('Ataque +2 por 1 combate, contando este.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Combates do efeito 1'), {
    target: { value: '3' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 por 3 combates, contando este.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'forCombats', count: 3 },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'forCombats',
  )
  expect(reopened.getByLabelText('Combates do efeito 1')).toHaveValue(3)
  fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombatCycles' },
  })
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    3,
  )
})

it('REQ-194: grava a duração por vezes suas contando esta e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forOwnTurns' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.getByLabelText('Vezes do efeito 1')).toHaveValue(2)
  expect(
    dialog.getAllByText('Ataque +2 por 2 vezes suas, contando esta.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Vezes do efeito 1'), {
    target: { value: '1' },
  })
  expect(
    dialog.getAllByText('Ataque +2 por 1 vez sua, contando esta.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Vezes do efeito 1'), {
    target: { value: '3' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 por 3 vezes suas, contando esta.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'forOwnTurns', turns: 3 },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'forOwnTurns',
  )
  expect(reopened.getByLabelText('Vezes do efeito 1')).toHaveValue(3)
  fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombatCycles' },
  })
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    3,
  )
})

it('REQ-194: grava a duração por rodadas contando esta e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forRounds' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.getByLabelText('Rodadas do efeito 1')).toHaveValue(2)
  expect(
    dialog.getAllByText('Ataque +2 por 2 rodadas, contando esta.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Rodadas do efeito 1'), {
    target: { value: '1' },
  })
  expect(
    dialog.getAllByText('Ataque +2 por 1 rodada, contando esta.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Rodadas do efeito 1'), {
    target: { value: '3' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 por 3 rodadas, contando esta.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'forRounds', rounds: 3 },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'forRounds',
  )
  expect(reopened.getByLabelText('Rodadas do efeito 1')).toHaveValue(3)
  fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombatCycles' },
  })
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    3,
  )
})

it('REQ-194: grava a duração por habilidades usadas e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forAbilitiesUsed' },
  })
  expect(
    dialog.queryByLabelText('Turnos de combate próprios do efeito 1'),
  ).toBeNull()
  expect(dialog.getByLabelText('Habilidades usadas do efeito 1')).toHaveValue(2)
  expect(
    dialog.getAllByText('Ataque +2 durante as próximas 2 habilidades usadas.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Habilidades usadas do efeito 1'), {
    target: { value: '1' },
  })
  expect(
    dialog.getAllByText('Ataque +2 durante a próxima habilidade usada.'),
  ).not.toHaveLength(0)
  fireEvent.change(dialog.getByLabelText('Habilidades usadas do efeito 1'), {
    target: { value: '3' },
  })
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 durante as próximas 3 habilidades usadas.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'forAbilitiesUsed', count: 3 },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'forAbilitiesUsed',
  )
  expect(reopened.getByLabelText('Habilidades usadas do efeito 1')).toHaveValue(
    3,
  )
  fireEvent.change(reopened.getByLabelText('Duração do efeito 1'), {
    target: { value: 'forCombatCycles' },
  })
  expect(reopened.getByLabelText('Ciclos de combate do efeito 1')).toHaveValue(
    3,
  )
})

it('REQ-194: grava a duração até usar uma habilidade, com elemento, e reabre', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'))
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(
    dialog.getByRole('button', {
      name: 'Adicionar modificador por turnos de combate próprios',
    }),
  )
  fireEvent.change(dialog.getByLabelText('Duração do efeito 1'), {
    target: { value: 'untilAbilityUsed' },
  })
  expect(dialog.queryByLabelText('Combates do efeito 1')).toBeNull()
  expect(
    dialog.getByLabelText('Elemento da habilidade do efeito 1'),
  ).toHaveValue('')
  expect(
    dialog.getAllByText('Ataque +2 até usar uma habilidade.'),
  ).not.toHaveLength(0)
  expect(
    dialog.getByText(/continuam depois do fim do combate/),
  ).toHaveTextContent('«Até usar uma habilidade» e «Habilidades usadas»')
  fireEvent.change(
    dialog.getByLabelText('Elemento da habilidade do efeito 1'),
    {
      target: { value: 'fire' },
    },
  )
  expect(
    dialog.getAllByText('Ataque +2 até usar uma habilidade de Fogo.'),
  ).not.toHaveLength(0)
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0', {
    ...ability,
    effects: [
      {
        text: 'Ataque +2 até usar uma habilidade de Fogo.',
        trigger: null,
        cost: [],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 2 }],
          },
        ],
        duration: { kind: 'untilAbilityUsed', element: 'fire' },
        mark: 'buff',
      },
    ],
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'))
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração do efeito 1')).toHaveValue(
    'untilAbilityUsed',
  )
  expect(
    reopened.getByLabelText('Elemento da habilidade do efeito 1'),
  ).toHaveValue('fire')
  fireEvent.change(
    reopened.getByLabelText('Elemento da habilidade do efeito 1'),
    {
      target: { value: '' },
    },
  )
  expect(
    reopened.getAllByText('Ataque +2 até usar uma habilidade.'),
  ).not.toHaveLength(0)
})

it('REQ-194: edita desfechos de combate e preserva cura legada', async () => {
  const bodies = recordBodies()
  const steps = [
    {
      type: 'effect',
      effect: {
        text: 'Cura importada.',
        activation: [
          { kind: 'heal', amount: 2 },
          { kind: 'gainGold', amount: 4 },
        ],
        duration: { kind: 'immediate' },
        mark: null,
      },
    },
  ]
  let card = cardSchema.parse({
    ...executableCombatCardFixture,
    id: 'fixture.howling-wolves',
    goodOutcome: { text: 'Vitória.', steps },
    badOutcome: { text: 'Derrota.', steps },
  })
  server.use(
    http.get(cardUrl, () => HttpResponse.json({ status: 'published', card })),
    http.put(cardUrl, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const cardName = 'Lobos Uivantes · Evento de combate · Publicada'
  await openCard(cardName)
  for (const label of ['Passos da vitória', 'Passos da derrota']) {
    editRule(rulesGroup(label))
    const dialog = within(screen.getByRole('dialog'))
    const [legacy, gold] = dialog.getAllByLabelText('Tipo de ativação')
    expect(legacy).toHaveValue('heal')
    expect(gold.querySelector('option[value="heal"]')).toBeNull()
    const duration = dialog.getByLabelText('Duração')
    expect(
      duration.querySelector('option[value="untilEventPhaseEnd"]'),
    ).toBeNull()
    expect(duration.querySelector('option[value="untilEventEnd"]')).toBeNull()
    fireEvent.change(dialog.getAllByLabelText('Valor').at(-1)!, {
      target: { value: '7' },
    })
    fireEvent.click(dialogButton('Concluir'))
  }
  addOutcomeStep('Passos da vitória', 'drawRewards', () => {})
  steps[0].effect.activation[1].amount = 7
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toMatchObject({
    goodOutcome: { steps: [...steps, { type: 'drawRewards', count: 1 }] },
    badOutcome: { steps },
  })
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(cardName)
  for (const label of ['Passos da vitória', 'Passos da derrota']) {
    editRule(rulesGroup(label).querySelectorAll('tbody tr')[0] as HTMLElement)
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getAllByLabelText('Tipo de ativação')[0]).toHaveValue('heal')
    expect(dialog.getAllByLabelText('Valor').at(-1)).toHaveValue('7')
    fireEvent.click(dialogButton('Concluir'))
  }
  expect(
    within(
      within(rulesGroup('Passos da vitória')).getAllByRole('row')[2],
    ).getAllByRole('cell')[1],
  ).toHaveTextContent('Comprar recompensas')
})

it('REQ-194 edita recompensas de missão e preserva passos legados ao reabrir', async () => {
  const bodies = recordBodies()
  const legacy = { kind: 'heal', amount: 2 }
  const effect = {
    text: 'Pagamento da entrega.',
    activation: [legacy, { kind: 'gainGold', amount: 4 }],
    duration: { kind: 'immediate' },
    mark: null,
  }
  const legacyStep = {
    type: 'effect',
    effect: {
      ...effect,
      activation: [legacy],
      duration: { kind: 'infinite' },
      mark: 'buff',
    },
  }
  let card = cardSchema.parse({
    type: 'zoneQuest',
    id: 'fixture.reward-quest',
    collectionId: 'fixture',
    title: 'Entrega guiada',
    summary: 'Ajude o viajante.',
    stages: [
      {
        type: 'randomEvent',
        text: 'Ajude o viajante.',
        location: { type: 'zoneTitle', title: 'Porto' },
        eventCardId: 'fixture.wounded-traveler',
      },
    ],
    rewards: [{ type: 'effect', effect }, legacyStep],
  })
  server.use(
    http.get(cardsUrl, () => HttpResponse.json([{ status: 'draft', card }])),
    http.get(cardUrl, () => HttpResponse.json({ status: 'draft', card })),
    http.put(cardUrl, async ({ request }) => {
      card = cardSchema.parse({
        ...card,
        ...((await request.json()) as object),
      })
      return HttpResponse.json({ status: 'draft', card })
    }),
  )
  renderEditor()
  const name = /Entrega guiada.*Rascunho/
  await openCard(name)
  const rewards = within(rulesGroup('Recompensas'))
  const editReward = (index: number) => {
    fireEvent.click(
      within(rewards.getAllByRole('row')[index + 1]).getByRole('button', {
        name: 'Editar',
      }),
    )
    return within(screen.getByRole('dialog', { name: 'Editar recompensa' }))
  }
  let dialog = editReward(0)
  const [heal, gold] = dialog.getAllByLabelText('Tipo de ativação')
  expect(heal).toHaveValue('heal')
  expect(
    Array.from(
      (gold as HTMLSelectElement).options,
      (option) => option.value,
    ).filter(Boolean),
  ).toEqual(['gainGold', 'gainPeak'])
  fireEvent.change(dialog.getByLabelText('Valor'), { target: { value: '7' } })
  fireEvent.click(dialog.getAllByRole('button', { name: 'Adicionar' })[0])
  const activation = dialog.getAllByLabelText('Tipo de ativação')[2]
  fireEvent.change(activation, { target: { value: 'gainPeak' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Concluir' }))
  fireEvent.click(rewards.getByRole('button', { name: 'Adicionar' }))
  dialog = within(screen.getByRole('dialog', { name: 'Adicionar recompensa' }))
  const step = dialog.getByLabelText('Tipo de passo') as HTMLSelectElement
  expect(
    Array.from(step.options, (option) => option.value).filter(Boolean),
  ).toEqual(['effect', 'drawRewards', 'searchReward', 'grantReward'])
  fireEvent.change(step, { target: { value: 'drawRewards' } })
  fireEvent.click(dialog.getByRole('button', { name: 'Concluir' }))
  const expected = [
    {
      type: 'effect',
      effect: {
        ...effect,
        activation: [
          legacy,
          { kind: 'gainGold', amount: 7 },
          { kind: 'gainPeak', amount: 1 },
        ],
      },
    },
    legacyStep,
    { type: 'drawRewards', count: 1 },
  ]
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('rewards', expected)
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  const reopened = within(rulesGroup('Recompensas'))
  expect(
    within(reopened.getAllByRole('row')[3]).getAllByRole('cell')[1],
  ).toHaveTextContent('Comprar recompensas')
  fireEvent.click(
    within(reopened.getAllByRole('row')[1]).getByRole('button', {
      name: 'Editar',
    }),
  )
  const again = within(
    screen.getByRole('dialog', { name: 'Editar recompensa' }),
  )
  expect(
    again
      .getAllByLabelText('Tipo de ativação')
      .map((input) => (input as HTMLSelectElement).value),
  ).toEqual(['heal', 'gainGold', 'gainPeak'])
  expect(again.getAllByLabelText('Valor')[0]).toHaveValue('7')
})

it('REQ-194: oferece a duração da habilidade Contínua (turnos seus ou ciclos de combate), grava e reabre; outra forma grava null', async () => {
  const bodies = recordBodies()
  if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
  const ability = {
    ...warPonyFixture.abilities[0],
    id: 'postura',
    form: 'targeted',
    target: 'self',
    timing: 'combat',
    element: null,
    power: null,
    effects: [],
    duration: null,
  }
  let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
  const url = '*/lab/content/cards/fixture.short-sword'
  const read = vi.fn(() => HttpResponse.json({ status: 'published', card }))
  server.use(
    http.get(url, read),
    http.put(url, async ({ request }) => {
      const draft = (await request.json()) as Record<string, unknown>
      card = cardSchema.parse({ ...card, ...draft })
      return HttpResponse.json({ status: 'published', card })
    }),
  )
  renderEditor()
  const name = 'Espada Curta · Equipamento · Publicada'
  await openCard(name)
  editRule(rulesGroup('Habilidades'), 2)
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.queryByLabelText('Duração da habilidade')).toBeNull()
  fireEvent.change(dialog.getByLabelText('Forma'), {
    target: { value: 'continuous' },
  })
  const duration = dialog.getByLabelText('Duração da habilidade')
  expect(
    within(duration)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Por N turnos seus', 'Por N ciclos de combate'])
  expect(duration).toHaveValue('forOwnCombatTurns')
  expect(dialog.getByLabelText('Turnos seus da habilidade')).toHaveValue(1)
  fireEvent.change(duration, { target: { value: 'forCombatCycles' } })
  expect(dialog.queryByLabelText('Turnos seus da habilidade')).toBeNull()
  fireEvent.change(dialog.getByLabelText('Ciclos de combate da habilidade'), {
    target: { value: '2' },
  })
  goToStep()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(notifications()).toHaveTextContent('Carta salva.'))
  expect(bodies[0].body).toHaveProperty('abilities.0.form', 'continuous')
  expect(bodies[0].body).toHaveProperty('abilities.0.duration', {
    kind: 'forCombatCycles',
    cycles: 2,
  })
  const reads = read.mock.calls.length
  await waitFor(() => expect(saveButton()).toBeEnabled())
  fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
  await openCard(name)
  await waitFor(() => expect(read.mock.calls.length).toBeGreaterThan(reads))
  editRule(rulesGroup('Habilidades'), 2)
  const reopened = within(screen.getByRole('dialog'))
  expect(reopened.getByLabelText('Duração da habilidade')).toHaveValue(
    'forCombatCycles',
  )
  expect(
    reopened.getByLabelText('Ciclos de combate da habilidade'),
  ).toHaveValue(2)
  fireEvent.change(reopened.getByLabelText('Forma'), {
    target: { value: 'targeted' },
  })
  expect(reopened.queryByLabelText('Duração da habilidade')).toBeNull()
  goToStep()
  fireEvent.click(dialogButton('Concluir'))
  fireEvent.click(saveButton())
  await waitFor(() => expect(bodies).toHaveLength(2))
  expect(bodies[1].body).toHaveProperty('abilities.0.duration', null)
})

describe('REQ-201: steppers do Editor', () => {
  const stepper = () =>
    within(screen.getByRole('dialog', { name: 'Adicionar habilidade' }))

  async function openAbilityStepper(): Promise<void> {
    renderEditor()
    await newCard('Equipamento')
    fireEvent.click(
      within(rulesGroup('Habilidades')).getByRole('button', {
        name: 'Adicionar',
      }),
    )
  }

  function help(name: string, text: RegExp): void {
    const badge = stepper().getByRole('button', { name: `Ajuda: ${name}` })
    expect(helpText(badge)).toHaveTextContent(text)
    fireEvent.blur(badge)
  }

  it('REQ-201: a habilidade abre no modal padrão com indicador de etapas e seções com título', async () => {
    await openAbilityStepper()
    const indicator = stepper().getByRole('list', { name: 'Etapas' })
    expect(
      within(indicator)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['1Descrição', '2Uso', '3Números e custo', '4Efeitos'])
    expect(within(indicator).getAllByRole('listitem')[0]).toHaveAttribute(
      'aria-current',
      'step',
    )
    expect(stepper().getByRole('region', { name: 'Descrição' })).toBeVisible()
    expect(form().contains(screen.getByRole('dialog'))).toBe(false)
  })

  it('REQ-201: o rodapé tem Voltar, Avançar (desligado até preencher) e, na última etapa, Concluir', async () => {
    await openAbilityStepper()
    expect(dialogButton('Voltar')).toBeDisabled()
    expect(dialogButton('Avançar')).toBeDisabled()
    expect(
      within(screen.getByRole('dialog')).queryByRole('button', {
        name: 'Concluir',
      }),
    ).toBeNull()
    type('Nome', 'Golpe')
    type('Texto', 'Ataca o oponente.')
    fireEvent.click(dialogButton('Avançar'))
    expect(stepper().getByRole('region', { name: 'Uso' })).toBeVisible()
    expect(dialogButton('Voltar')).toBeEnabled()
    goToStep()
    expect(
      within(screen.getByRole('dialog')).queryByRole('button', {
        name: 'Avançar',
      }),
    ).toBeNull()
    goToStep(1)
    expect(field('Nome')).toHaveValue('Golpe')
    goToStep()
    fireEvent.click(dialogButton('Concluir'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(rulesGroup('Habilidades')).toHaveTextContent('Golpe')
    expect(rulesGroup('Habilidades')).toHaveTextContent('Ataca o oponente.')
  })

  it('REQ-201: "Fechar" e Esc descartam a habilidade em edição', async () => {
    await openAbilityStepper()
    type('Nome', 'Golpe')
    fireEvent.click(dialogButton('Fechar'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(within(rulesGroup('Habilidades')).queryByRole('list')).toBeNull()
    fireEvent.click(
      within(rulesGroup('Habilidades')).getByRole('button', {
        name: 'Adicionar',
      }),
    )
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('REQ-201: a etapa de descrição usa área de várias linhas para o texto da habilidade e do efeito', async () => {
    await openAbilityStepper()
    expect(field('Texto').tagName).toBe('TEXTAREA')
    fireEvent.click(dialogButton('Fechar'))
    fireEvent.click(
      within(rulesGroup('Efeitos')).getByRole('button', { name: 'Adicionar' }),
    )
    expect(
      within(
        screen.getByRole('dialog', { name: 'Adicionar efeito' }),
      ).getByRole('textbox', { name: 'Texto' }).tagName,
    ).toBe('TEXTAREA')
  })

  it('REQ-201: cada campo da habilidade tem "?" que diz o que é, como funciona e dá exemplo', async () => {
    await openAbilityStepper()
    help('Nome', /nome.*exemplo/i)
    help('Texto', /texto.*exemplo/i)
    type('Nome', 'Golpe')
    type('Texto', 'Ataca o oponente.')
    fireEvent.click(dialogButton('Avançar'))
    help('Habilidade executável', /Marcada:.*Desmarcada:/)
  })

  it('REQ-201: cada campo do efeito tem "?" no rótulo', async () => {
    renderEditor()
    await newCard('Item')
    fireEvent.click(
      within(rulesGroup('Efeitos')).getByRole('button', { name: 'Adicionar' }),
    )
    const dialog = within(
      screen.getByRole('dialog', { name: 'Adicionar efeito' }),
    )
    fireEvent.focus(dialog.getByRole('button', { name: 'Ajuda: Texto' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent(/exemplo/i)
    type('Texto', 'Altera o ataque.')
    fireEvent.click(dialogButton('Avançar'))
    for (const name of [
      'Tipo de gatilho',
      'Tipo de custo',
      'Tipo de ativação',
      'Tipo de duração',
      'Marcação',
    ])
      expect(
        dialog.getByRole('button', { name: `Ajuda: ${name}` }),
      ).toBeInTheDocument()
  })
})

describe('REQ-231: modal de habilidade em etapas', () => {
  const dialog = () =>
    within(screen.getByRole('dialog', { name: 'Adicionar habilidade' }))

  async function openAbility(): Promise<void> {
    renderEditor()
    await newCard('Equipamento')
    fireEvent.click(
      within(rulesGroup('Habilidades')).getByRole('button', {
        name: 'Adicionar',
      }),
    )
    type('Nome', 'Golpe')
    type('Texto', 'Ataca o oponente.')
  }

  const explanation = (label: string): string =>
    dialog()
      .getByLabelText(label)
      .closest('div')!
      .querySelector('.option-explanation')?.textContent ?? ''

  it('REQ-231: "Uso" tem identificador, executável, forma, alvo e momento de uso, um embaixo do outro, cada um com "?"', async () => {
    await openAbility()
    goToStep(2)
    expect(dialog().getByRole('region', { name: 'Uso' })).toBeVisible()
    fireEvent.click(field('Habilidade executável'))
    const labels = [
      'Habilidade executável',
      'Identificador da habilidade',
      'Forma',
      'Alvo',
      'Momento de uso',
    ]
    const controls = labels.map((label) => dialog().getByLabelText(label))
    controls.slice(1).forEach((control, index) => {
      expect(
        controls[index].compareDocumentPosition(control) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
    for (const label of labels)
      expect(
        dialog().getByRole('button', { name: `Ajuda: ${label}` }),
      ).toBeInTheDocument()
    expect(dialog().queryByLabelText('Poder')).toBeNull()
  })

  it.each(['Montaria', 'Inimigo'])(
    'REQ-271: disponibilidade em %s',
    async (source) => {
      renderEditor()
      const enemy = source === 'Inimigo'
      if (enemy)
        await openCard('Lobos Uivantes · Evento de combate · Publicada')
      else await newCard('Montaria')
      const group = rulesGroup(
        enemy ? 'Habilidades do inimigo 1' : 'Habilidades',
      )
      fireEvent.click(within(group).getByRole('button', { name: 'Adicionar' }))
      type('Nome', 'Golpe')
      type('Texto', 'Ataque.')
      goToStep(2)
      fireEvent.click(field('Habilidade executável'))
      type('Identificador da habilidade', 'golpe')
      goToStep(3)
      if (enemy) expect(dialog().queryByLabelText('Amplificar')).toBeNull()
      else expect(field('Amplificar')).not.toBeChecked()
    },
  )

  it('REQ-271: CONTENT_INVALID liga a recusa ao máximo de unidades ao reabrir', async () => {
    server.use(
      http.put(cardUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 'CONTENT_INVALID',
              message: 'Conteúdo inválido.',
              details: {
                fields: [
                  {
                    path: 'abilities.0.amplify.maxUnits',
                    message: 'Limite recusado.',
                  },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    const router = renderEditor()
    await act(() =>
      router.navigate('/lab/editor/colecoes/fixture/cartas/fixture.rune-axe'),
    )
    const list = within(
      await screen.findByRole('group', { name: 'Habilidades' }),
    )
    fireEvent.click(saveButton())
    await list.findByText('Limite recusado.')
    fireEvent.click(list.getByRole('button', { name: 'Editar' }))
    goToStep(3)
    expect(field('Máximo de unidades')).toHaveAccessibleDescription(
      'Limite recusado.',
    )
  })

  it('REQ-271: Amplificar limita unidades, exige ganho e sai ao mudar para Passiva', async () => {
    await openAbility()
    goToStep(2)
    fireEvent.click(field('Habilidade executável'))
    type('Identificador da habilidade', 'golpe')
    goToStep(3)
    fireEvent.click(field('Amplificar'))
    const costs = within(
      dialog().getByRole('group', { name: 'Custo de uma unidade' }),
    )
    type('Tipo de custo por unidade', 'donateLife')
    const add = costs.getByRole('button', { name: 'Adicionar' })
    fireEvent.click(add)
    fireEvent.click(add)
    expect(add).toBeDisabled()
    type('Texto do Amplificar', 'Amplificar por vida e cartas.')
    expect(dialogButton('Avançar')).toBeDisabled()
    fireEvent.click(dialog().getByText('Adicionar dano de efeito'))
    type('Máximo de unidades', '6')
    expect(dialogButton('Avançar')).toBeDisabled()
    type('Máximo de unidades', '5')
    expect(dialogButton('Avançar')).toBeEnabled()
    goToStep(2)
    type('Forma', 'passive')
    goToStep(3)
    expect(dialog().queryByLabelText('Amplificar')).toBeNull()
  })

  it('REQ-231: a opção escolhida de forma, alvo, momento de uso e elemento tem texto embaixo, citando o README', async () => {
    await openAbility()
    goToStep(2)
    fireEvent.click(field('Habilidade executável'))
    type('Identificador da habilidade', 'golpe')
    expect(explanation('Forma')).toMatch(
      /Escolhe 1 alvo.*exemplo.*README 17\.4/i,
    )
    type('Forma', 'area')
    expect(explanation('Forma')).toMatch(/todos os inimigos.*README 17\.4/i)
    expect(explanation('Alvo')).toMatch(/README 17/)
    type('Alvo', 'self')
    expect(explanation('Alvo')).toMatch(/próprio usuário/i)
    expect(explanation('Momento de uso')).toMatch(
      /turno de combate.*README 17/i,
    )
    type('Momento de uso', 'outsideCombat')
    expect(explanation('Momento de uso')).toMatch(/Preparar.*README 17/i)
    goToStep(3)
    expect(explanation('Elemento')).toMatch(/neutro.*README 16/i)
    type('Elemento', 'fire')
    expect(explanation('Elemento')).toMatch(/Fogo.*README 16/i)
  })

  it('REQ-231: "Números e custo" tem poder, recarga, usos por turno, elemento e o custo, com "Sem custo"', async () => {
    await openAbility()
    goToStep(2)
    fireEvent.click(field('Habilidade executável'))
    type('Identificador da habilidade', 'golpe')
    goToStep(3)
    expect(
      dialog().getByRole('region', { name: 'Números e custo' }),
    ).toBeVisible()
    for (const label of ['Poder', 'Recarga', 'Usos por turno', 'Elemento'])
      expect(
        dialog().getByRole('button', { name: `Ajuda: ${label}` }),
      ).toBeInTheDocument()
    const cost = dialog().getByLabelText('Tipo de custo da habilidade')
    expect(cost).toHaveValue('none')
    expect(
      within(cost)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toContain('Sem custo')
    expect(dialog().queryByLabelText('Forma')).toBeNull()
  })

  it('REQ-231: o custo da habilidade escolhido no formulário é gravado e reaberto', async () => {
    const bodies = recordBodies()
    if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
    const ability = {
      ...warPonyFixture.abilities[0],
      id: 'postura',
      cost: [],
      effects: [],
    }
    let card = cardSchema.parse({ ...shortSwordFixture, abilities: [ability] })
    const url = '*/lab/content/cards/fixture.short-sword'
    server.use(
      http.get(url, () => HttpResponse.json({ status: 'published', card })),
      http.put(url, async ({ request }) => {
        const draft = (await request.json()) as Record<string, unknown>
        card = cardSchema.parse({ ...card, ...draft })
        return HttpResponse.json({ status: 'published', card })
      }),
    )
    renderEditor()
    const name = 'Espada Curta · Equipamento · Publicada'
    await openCard(name)
    editRule(rulesGroup('Habilidades'), 3)
    expect(
      within(screen.getByRole('dialog')).getByLabelText(
        'Tipo de custo da habilidade',
      ),
    ).toHaveValue('none')
    type('Tipo de custo da habilidade', 'spendVigor')
    type('Vigor a pagar', '4')
    goToStep()
    fireEvent.click(dialogButton('Concluir'))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(notifications()).toHaveTextContent('Carta salva.'),
    )
    expect(bodies[0].body).toHaveProperty('abilities.0.cost', [
      { kind: 'spendVigor', amount: 4 },
    ])
    await waitFor(() => expect(saveButton()).toBeEnabled())
    fireEvent.click(screen.getByRole('link', { name: 'Voltar à coleção' }))
    await openCard(name)
    editRule(rulesGroup('Habilidades'), 3)
    expect(
      within(screen.getByRole('dialog')).getByLabelText(
        'Tipo de custo da habilidade',
      ),
    ).toHaveValue('spendVigor')
  })

  it('REQ-231: "Efeitos" mostra cada ativação num bloco com "Limpar" (zera os custos) e "Remover" (apaga o efeito)', async () => {
    if (warPonyFixture.type !== 'mount') throw new Error('Fixture de montaria')
    const direct: Effect = {
      text: 'Recupera vida.',
      trigger: null,
      cost: [{ kind: 'spendVigor', amount: 2 }],
      activation: [{ kind: 'heal', amount: 2 }],
      duration: { kind: 'immediate' },
      mark: null,
    }
    const ability = {
      ...warPonyFixture.abilities[0],
      form: 'targeted' as const,
      target: 'self' as const,
      timing: 'combat' as const,
      power: null,
      element: null,
      effects: [direct, { ...direct, text: 'Outra cura.', cost: [] }],
    }
    const card = cardSchema.parse({ ...warPonyFixture, abilities: [ability] })
    server.use(
      http.get('*/lab/content/cards/fixture.war-pony', () =>
        HttpResponse.json({ status: 'published', card }),
      ),
    )
    renderEditor()
    await openCard('Pônei de Guerra · Montaria · Publicada')
    editRule(rulesGroup('Habilidades'))
    expect(
      within(screen.getByRole('dialog')).getByRole('region', {
        name: 'Efeitos',
      }),
    ).toBeVisible()
    const costs = () =>
      screen.getByRole('group', { name: 'Custos do efeito 1' })
    expect(within(costs()).getByLabelText('Valor fixo')).toHaveValue('2')
    fireEvent.click(
      screen.getByRole('button', { name: 'Limpar custos do efeito 1' }),
    )
    expect(
      screen.queryByRole('button', { name: 'Limpar custos do efeito 1' }),
    ).toBeNull()
    expect(within(costs()).queryByLabelText('Valor fixo')).toBeNull()
    expect(screen.getAllByText('Outra cura.')[0]).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Remover efeito 1' }))
    expect(screen.queryByText('Recupera vida.')).toBeNull()
    expect(screen.getAllByText('Outra cura.')[0]).toBeVisible()
  })
})

describe('REQ-202: modal de efeito organizado', () => {
  async function openEffectStep(): Promise<ReturnType<typeof within>> {
    renderEditor()
    await newCard('Item')
    fireEvent.click(
      within(rulesGroup('Efeitos')).getByRole('button', { name: 'Adicionar' }),
    )
    const dialog = within(
      screen.getByRole('dialog', { name: 'Adicionar efeito' }),
    )
    type('Texto', 'Altera o ataque.')
    fireEvent.click(dialogButton('Avançar'))
    return dialog
  }

  it('REQ-202: a configuração fica à esquerda e o resumo à direita, em seções lado a lado', async () => {
    const dialog = await openEffectStep()
    const config = dialog.getByRole('region', { name: 'Configuração' })
    const summary = dialog.getByRole('region', { name: 'Resumo do efeito' })
    expect(config.parentElement).toBe(summary.parentElement)
    expect(config.parentElement).toHaveClass('guided-split')
    expect(summary).toHaveTextContent('Altera o ataque.')
    expect(summary).toHaveTextContent('Gatilho: Sem gatilho')
    type('Tipo de custo', 'spendVigor')
    expect(summary).toHaveTextContent('Custo: Gastar vigor')
    type('Tipo de ativação', 'heal')
    expect(summary).toHaveTextContent('Ativação: Recuperar vida')
  })

  const explanation = (
    dialog: ReturnType<typeof within>,
    label: string,
  ): string =>
    dialog
      .getByLabelText(label)
      .closest('div')!
      .querySelector('.option-explanation')?.textContent ?? ''

  it('REQ-202: cada seletor explica a opção escolhida e a explicação muda com ela', async () => {
    const dialog = await openEffectStep()
    expect(explanation(dialog, 'Tipo de gatilho')).toMatch(
      /não depende de um acontecimento/i,
    )
    type('Tipo de custo', 'spendVigor')
    expect(explanation(dialog, 'Tipo de custo')).toMatch(/gasta vigor/i)
    type('Tipo de custo', 'reducePeak')
    expect(explanation(dialog, 'Tipo de custo')).toMatch(/reduz o pico/i)
    expect(explanation(dialog, 'Tipo de custo')).not.toMatch(/gasta vigor/i)
    type('Tipo de ativação', 'heal')
    expect(explanation(dialog, 'Tipo de ativação')).toMatch(/recupera vida/i)
    type('Tipo de duração', 'forRounds')
    expect(explanation(dialog, 'Tipo de duração')).toMatch(/rodadas/i)
    type('Marcação', 'buff')
    expect(explanation(dialog, 'Marcação')).toMatch(/bônus/i)
  })

  it('REQ-202: toda opção de gatilho, custo, ativação e duração tem explicação', async () => {
    const dialog = await openEffectStep()
    for (const label of [
      'Tipo de gatilho',
      'Tipo de custo',
      'Tipo de ativação',
      'Tipo de duração',
    ]) {
      const select = dialog.getByLabelText(label) as HTMLSelectElement
      const values = [...select.options].map((option) => option.value)
      expect(values.length).toBeGreaterThan(1)
      for (const value of values) {
        type(label, value)
        const box = dialog.getByLabelText(label).closest('div')!
        expect(
          box.querySelector('.option-explanation'),
          `${label}: ${value}`,
        ).not.toBeNull()
      }
    }
  })
})

describe('REQ-203: ajuda da importação de JSON', () => {
  it('REQ-203: "Como importar" abre o modal com formato, exemplo, efeito sobre os itens e erros; "Importar JSON" continua', async () => {
    renderEditor()
    await newCard('Item')
    const effects = within(rulesGroup('Efeitos'))
    expect(effects.getByLabelText('Importar JSON')).toBeInTheDocument()
    fireEvent.click(effects.getByRole('button', { name: 'Como importar' }))
    const dialog = within(
      screen.getByRole('dialog', { name: 'Como importar efeitos' }),
    )
    expect(dialog.getByText(/lista de objetos/i)).toBeVisible()
    expect(dialog.getByText(/"text": "Recupera 5 de vida\."/)).toBeVisible()
    expect(dialog.getByText(/acrescentados ao fim da lista/i)).toBeVisible()
    expect(dialog.getByText(/nada é importado/i)).toBeVisible()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(effects.getByRole('button', { name: 'Como importar' })).toHaveFocus()
  })
})

describe('REQ-204: encantamento e efeitos do equipamento explicados', () => {
  function tip(name: string, text: RegExp): void {
    const badge = within(form()).getByRole('button', {
      name: `Ajuda: ${name}`,
    })
    expect(helpText(badge)).toHaveTextContent(text)
    fireEvent.blur(badge)
  }

  it('REQ-204: as seções de encantamento e de efeitos começam com uma frase do que configuram', async () => {
    renderEditor()
    await newCard('Equipamento')
    expect(
      within(form()).getByText(
        /Define se este equipamento pode ser encantado no Ferreiro/,
      ),
    ).toBeVisible()
    expect(
      within(rulesGroup('Efeitos')).getByText(
        /Efeitos próprios do equipamento: cada um diz quando ativa/,
      ),
    ).toBeVisible()
  })

  it('REQ-204: cada campo do encantamento tem "?" com o que é, como preencher, exemplo e impacto', async () => {
    renderEditor()
    await newCard('Equipamento')
    tip('Encantamento', /Marcado:.*Desmarcado:.*Exemplo/s)
    fireEvent.click(field('Encantamento'))
    tip('Slots', /vaga.*Exemplo/s)
    fireEvent.click(
      within(rulesGroup('Slots')).getByRole('button', { name: 'Adicionar' }),
    )
    const dialog = within(
      screen.getByRole('dialog', { name: 'Adicionar slot' }),
    )
    for (const [name, text] of [
      ['Tipo 1', /elemento.*Exemplo/s],
      ['Refino mínimo 1', /refino.*desligado.*Exemplo/is],
    ] as const) {
      const badge = dialog.getByRole('button', { name: `Ajuda: ${name}` })
      expect(helpText(badge)).toHaveTextContent(text)
      fireEvent.blur(badge)
    }
  })

  it('REQ-225: "Refino" abre com uma frase; "Nível máximo" e "Materiais" têm "?" com o que são e exemplo', async () => {
    renderEditor()
    await newCard('Equipamento')
    expect(
      within(form()).getByText(/Define se este equipamento pode ser refinado/),
    ).toBeVisible()
    fireEvent.click(field('Refino'))
    tip('Nível máximo', /nível.*Exemplo/is)
    tip('Materiais', /materiais.*Exemplo/is)
  })

  it('REQ-204: "Ajuste de preço" e "Coletada com" dizem o valor, onde aparece e dão exemplo', async () => {
    renderEditor()
    await newCard('Equipamento')
    tip('Ajuste de preço', /Mercado.*Exemplo/s)
    tip('Coletada com', /Vasculhar.*Exemplo/s)
  })
})

describe('REQ-205: padrões replicados nos formulários', () => {
  function explained(label: string, value: string, text: RegExp): void {
    fireEvent.change(field(label), { target: { value } })
    expect(field(label).parentElement).toHaveTextContent(text)
  }

  it('REQ-205: o evento aleatório tem a seção "Regras executáveis" em vez do botão que troca o conteúdo', async () => {
    renderEditor()
    await newCard('Evento aleatório')
    expect(
      within(form()).queryByRole('button', {
        name: 'Configurar regras executáveis',
      }),
    ).toBeNull()
    const section = within(listRegion('Regras executáveis'))
    expect(section.getByText(/Marcado:.*Desmarcado:/s)).toBeVisible()
    expect(field('Usar regras executáveis')).not.toBeChecked()
    expect(section.queryByRole('group')).toBeNull()
    expect(listRegion('Requisitos')).toBeVisible()

    fireEvent.click(field('Usar regras executáveis'))
    expect(
      section.getByRole('group', { name: 'Requisitos executáveis' }),
    ).toBeVisible()
    expect(
      section.getByRole('group', { name: 'Passos da coisa boa' }),
    ).toBeVisible()
    expect(
      section.getByLabelText('Limiar de fuga (vazio usa o padrão)'),
    ).toBeVisible()
    expect(
      within(form()).queryByRole('region', { name: 'Requisitos' }),
    ).toBeNull()
    expect(field('Título')).toBeVisible()
    expect(field('Coisa boa')).toBeVisible()
    expect(field('Sem fuga')).toBeVisible()

    fireEvent.click(field('Usar regras executáveis'))
    expect(field('Usar regras executáveis')).not.toBeChecked()
    expect(listRegion('Requisitos')).toBeVisible()
  })

  it('REQ-205: uma carta com regras executáveis abre com a seção marcada e salva o mesmo formato', async () => {
    const bodies = recordBodies()
    renderEditor()
    await openCard('Carroça na estrada · Evento aleatório · Publicada')
    expect(field('Usar regras executáveis')).toBeChecked()
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        escapeThreshold: null,
        requirements: executableEventFixture.requirements,
      }),
    )
  })

  it('REQ-205: os requisitos descritivos usam a lista editável: vazio e repetido são recusados, Enter confirma', async () => {
    const bodies = recordBodies()
    renderEditor()
    await newCard('Evento aleatório')
    type('Identificador', 'ponte')
    type('Título', 'Ponte')
    type('Coisa boa', 'Bom.')
    type('Coisa ruim', 'Ruim.')
    const region = within(listRegion('Requisitos'))
    fireEvent.click(region.getByRole('button', { name: 'Adicionar requisito' }))
    type('Texto do requisito', '   ')
    fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
    expect(region.getByRole('alert')).toHaveTextContent(
      'Informe o texto do requisito.',
    )
    type('Texto do requisito', 'Ter uma corda.')
    fireEvent.keyDown(field('Texto do requisito'), { key: 'Enter' })
    addRequirement('Ter uma tocha.')
    fireEvent.click(region.getByRole('button', { name: 'Adicionar requisito' }))
    type('Texto do requisito', 'Ter uma corda.')
    fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
    expect(region.getByRole('alert')).toHaveTextContent(
      'Já existe um requisito com este texto.',
    )
    fireEvent.keyDown(field('Texto do requisito'), { key: 'Escape' })
    fireEvent.click(
      region.getByRole('button', { name: 'Editar requisito Ter uma tocha.' }),
    )
    type('Texto do requisito', 'Ter fogo.')
    fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(bodies[0]?.body).toMatchObject({
        requirements: [{ text: 'Ter uma corda.' }, { text: 'Ter fogo.' }],
      }),
    )
  })

  it('REQ-205: coleções estendidas e reprints usam a lista editável, sem ID vazio nem repetido', async () => {
    renderEditor()
    await newCard('Dimensão')
    for (const [name, noun] of [
      ['Coleções estendidas', 'coleção estendida'],
      ['Reprints', 'reprint'],
    ] as const) {
      const region = within(listRegion(name))
      fireEvent.click(region.getByRole('button', { name: `Adicionar ${noun}` }))
      fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
      expect(region.getByRole('alert')).toHaveTextContent(
        'Informe o ID da coleção.',
      )
      type('ID da coleção', 'older')
      fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
      fireEvent.click(region.getByRole('button', { name: `Adicionar ${noun}` }))
      type('ID da coleção', 'older')
      fireEvent.click(region.getByRole('button', { name: 'Confirmar' }))
      expect(region.getByRole('alert')).toHaveTextContent(
        'Esta coleção já está na lista.',
      )
      fireEvent.keyDown(field('ID da coleção'), { key: 'Escape' })
      expect(rowsOf(name)).toHaveLength(1)
    }
  })

  it('REQ-205: a raridade explica a opção escolhida no item, no atributo, na montaria e no equipamento', async () => {
    for (const cardType of ['Item', 'Atributo', 'Montaria', 'Equipamento']) {
      renderEditor()
      await newCard(cardType)
      explained('Raridade', 'common', /menor preço base/)
      explained('Raridade', 'legendary', /maior preço base/)
      cleanup()
    }
  })

  it('REQ-205: a categoria do item e o slot do equipamento explicam a opção escolhida', async () => {
    renderEditor()
    await newCard('Item')
    explained('Categoria', 'consumable', /ativação do jogador/)
    explained('Categoria', 'relic', /Não se equipam/)
    cleanup()
    renderEditor()
    await newCard('Equipamento')
    explained('Slot', 'weapon', /manoplas/)
    explained('Slot', 'head', /capacetes/i)
  })

  it('REQ-205: categoria e comportamento do inimigo explicam a opção escolhida', async () => {
    renderEditor()
    await newCard('Evento de combate')
    fireEvent.click(
      within(rulesGroup('Inimigos')).getByRole('button', { name: 'Adicionar' }),
    )
    explained('Categoria do inimigo 1', 'elite', /raro/)
    explained('Comportamento do inimigo 1', 'hunter', /menor vida atual/)
  })
})

describe('REQ-224: formulário em coluna, com prévia ao vivo', () => {
  const preview = () =>
    screen.getByRole('complementary', { name: 'Prévia da carta' })
  const follows = (a: Element, b: Element): boolean =>
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  const tip = (name: string): void => {
    const badge = within(form()).getByRole('button', { name: `Ajuda: ${name}` })
    expect(helpText(badge)).toHaveTextContent(/Regras.*Exemplo/s)
    fireEvent.blur(badge)
  }

  it('REQ-224: "Arte" e "Enviar imagem" ficam dentro do formulário, na mesma coluna dos campos', async () => {
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    const fields = within(form()).getByLabelText('Nome').closest('form')
    expect(fields).not.toBeNull()
    expect(field('Arte').closest('form')).toBe(fields)
    expect(field('Enviar imagem').closest('form')).toBe(fields)
  })

  it('REQ-224: no equipamento, "Ajuste de preço" e "Coletada com" vêm antes de "Habilidades" e "Encantamento" é a última seção', async () => {
    renderEditor()
    await newCard('Equipamento')
    const abilities = rulesGroup('Habilidades')
    expect(follows(field('Bloqueia escudo'), field('Ajuste de preço'))).toBe(
      true,
    )
    expect(follows(field('Ajuste de preço'), field('Coletada com'))).toBe(true)
    expect(follows(field('Coletada com'), abilities)).toBe(true)
    const enchantment = field('Encantamento')
    for (const earlier of [
      abilities,
      rulesGroup('Efeitos'),
      field('Refino'),
      field('Coletada com'),
    ])
      expect(follows(earlier, enchantment)).toBe(true)
    fireEvent.click(enchantment)
    const slots = rulesGroup('Slots')
    const actions = within(form()).getByRole('button', {
      name: 'Salvar rascunho',
    })
    expect(follows(slots, actions)).toBe(true)
    for (const label of ['Ajuste de preço', 'Coletada com', 'Refino'])
      expect(follows(slots, field(label))).toBe(false)
  })

  it('REQ-224: a coluna da direita mostra o frame com os valores do formulário e acompanha cada alteração', async () => {
    renderEditor()
    await openCard('Lâmina do Crepúsculo · Equipamento · Publicada')
    expect(within(form()).queryByRole('complementary')).toBeNull()
    expect(preview()).toHaveTextContent('Lâmina do Crepúsculo')
    type('Nome', 'Lâmina Nova')
    expect(preview()).toHaveTextContent('Lâmina Nova')
    expect(preview()).not.toHaveTextContent('Lâmina do Crepúsculo')
  })

  it('REQ-230: com o formulário incompleto, a prévia já mostra a carta com textos provisórios e acompanha o que é digitado', async () => {
    renderEditor()
    await newCard('Item')
    expect(preview()).not.toHaveTextContent('A prévia aparece quando')
    expect(preview()).toHaveTextContent('Sem título')
    type('Nome', 'Poção Nova')
    expect(preview()).toHaveTextContent('Poção Nova')
    expect(preview()).not.toHaveTextContent('Sem título')
  })

  it.each([
    'Equipamento',
    'Item',
    'Montaria',
    'Atributo',
    'Evento aleatório',
    'Evento de combate',
  ])(
    'REQ-230: em "%s" novo, a prévia aparece desde o início, sem aviso',
    async (typeLabel) => {
      renderEditor()
      await newCard(typeLabel)
      expect(preview()).not.toHaveTextContent('A prévia aparece quando')
      expect(preview()).toHaveTextContent('Sem título')
    },
  )

  it('REQ-230: a tela se divide ao meio, campos à esquerda e frame à direita', () => {
    expect(editorCss).toMatch(
      /\.lab-card-detail\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    )
  })

  it('REQ-236: o frame fica centralizado e limitado pela coluna e pela altura visível', () => {
    expect(previewCss).toMatch(
      /\.lab-card-preview\s*\{[^}]*block-size:\s*var\(--lab-preview-height\)[^}]*place-items:\s*center/,
    )
    expect(previewCss).toMatch(
      /\.lab-card-preview > \.ma-card-root\s*\{[^}]*inline-size:\s*min\(\s*100%,\s*max\(0px, var\(--lab-preview-height\) - 3rem\)\s*\*\s*var\(--ma-base-w\)\s*\/\s*var\(--ma-base-h\)\s*\)/,
    )
    expect(previewCss).toContain('100dvh')
  })

  it('REQ-224: a coluna da prévia fica fixa na tela durante a rolagem', () => {
    expect(previewCss).toMatch(
      /\.lab-card-preview\s*\{[^}]*position:\s*sticky[^}]*\}/,
    )
  })

  it('REQ-224: "Pico mínimo", "Restrição de classe", "Bloqueia escudo", "Salvar rascunho" e "Publicar" têm "?" com o efeito (README) e exemplo', async () => {
    renderEditor()
    await newCard('Equipamento')
    for (const name of [
      'Pico mínimo',
      'Restrição de classe',
      'Bloqueia escudo',
      'rascunho',
      'publicação',
    ])
      tip(name)
  })
})
