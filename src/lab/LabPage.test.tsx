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
import { MemoryRouter, Routes, useLocation } from 'react-router-dom'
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
  internalErrorFixture,
  labConfigDefaultsFixture,
  labConfigInvalidFixture,
  labConfigMarketFactorFixture,
  labConfigMinAboveMaxFixture,
  labConfigNotIntegerFixture,
  labConfigSumMismatchFixture,
  labConfigUpdatedFixture,
  notFoundFixture,
} from '../mocks/fixtures'
import { handlers } from '../mocks/handlers'
import { behaviorHelp, fieldHelp } from './configHelp'
import LabPage from './LabPage'
import { labRoute } from './labRoute'

// Para achar o rótulo de cada campo e botão, o jsdom percorre a página inteira, e
// repete tudo a cada mudança: nesta página, uma busca por rótulo levava segundos.
// Esta versão olha só os rótulos e dá o mesmo resultado (`for` ou rótulo em volta).
const labelsByField = {
  configurable: true,
  get(this: HTMLElement) {
    return [...document.querySelectorAll('label')].filter((label) =>
      label.htmlFor ? label.htmlFor === this.id : label.contains(this),
    )
  },
}
const labelable = [HTMLInputElement, HTMLSelectElement, HTMLButtonElement].map(
  ({ prototype }) =>
    [prototype, Object.getOwnPropertyDescriptor(prototype, 'labels')!] as const,
)
beforeAll(() => {
  for (const [prototype] of labelable)
    Object.defineProperty(prototype, 'labels', labelsByField)
})
afterAll(() => {
  for (const [prototype, original] of labelable)
    Object.defineProperty(prototype, 'labels', original)
})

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

let queryClient: QueryClient

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})
/** Mostra a busca da URL para os testes do `?aba=` (REQ-161). */
function SearchSpy() {
  return <output data-testid="search">{useLocation().search}</output>
}
const currentSearch = () => screen.getByTestId('search').textContent

function renderLab(url = '/lab/configuracoes', fullLab = false): void {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        {fullLab ? <Routes>{labRoute}</Routes> : <LabPage />}
        <SearchSpy />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

// T-70 (autor, 2026-11-23): com as 37 chaves da FEAT-16 a página tem cerca de
// 100 campos e cada consulta por papel fica lenta no jsdom; na suíte inteira
// um teste passava dos 5 s. Só o prazo muda, nenhuma asserção. T-75: com as 19
// chaves da FEAT-17, o prazo passa a valer desde o primeiro teste do arquivo.
// T-155: os botões "?" (REQ-162) dobram os nós da página; só o prazo muda.
vi.setConfig({ testTimeout: 40_000 })

it('REQ-65: exibe os ajustes de nocaute, salva, associa erros e restaura os padrões', async () => {
  renderLab()
  const fields = [
    ['Vida no respawn (% da vida máxima)', 10, '1', '100'],
    ['Perda de Pico no nocaute (%)', 10, '0', '100'],
    ['Teto de Vigor no respawn (% do Pico)', 50, '0', '100'],
    ['Perda de ouro da bolsa no nocaute solo (%)', 10, '0', '100'],
    ['Rodadas de espera no nocaute solo', 1, '0', '10'],
  ] as const
  const inputs = []
  for (const [name, value, min, max] of fields) {
    const input = await screen.findByRole('spinbutton', { name })
    expect(input).toHaveValue(value)
    expect(input).toHaveAttribute('min', min)
    expect(input).toHaveAttribute('max', max)
    expect(input).toHaveAccessibleDescription(
      expect.stringContaining(String(value)),
    )
    inputs.push(input)
  }
  const health = inputs[0]!
  const wait = inputs[4]!
  fireEvent.change(health, { target: { value: '0' } })
  fireEvent.change(wait, { target: { value: '1.5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(() => {
    expect(health).toHaveAttribute('aria-invalid', 'true')
    expect(wait).toHaveAccessibleDescription(
      expect.stringContaining('Use um número inteiro.'),
    )
  })
  fireEvent.change(health, { target: { value: '10' } })
  fireEvent.change(wait, { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Configuração salva.')).toBeVisible()
  expect(wait).toHaveValue(0)
  fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
  await waitFor(() => expect(wait).toHaveValue(1))
})

const labels = [
  ['minPlayers', 'Jogadores (mínimo)'],
  ['maxPlayers', 'Jogadores (máximo)'],
  ['actionPointsPerTurn', 'Pontos de ação por vez'],
  ['initialPeak', 'Pico inicial'],
  ['initialVigor', 'Vigor inicial'],
  ['baseHealth', 'Vida base'],
  ['initialGold', 'Ouro inicial'],
  ['initialHandSize', 'Mão inicial'],
  // FEAT-06 (REQ-27)
  ['minDeckSize', 'Tamanho mínimo da build'],
  ['lockOneEssential', 'Trava (classe com 1 essencial)'],
  ['lockTwoEssentials', 'Trava (classe com 2 essenciais)'],
  ['mapMaxAttempts', 'Tentativas do gerador de mapa'],
  ['defaultAttack', 'Ataque padrão'],
  ['defaultDefense', 'Defesa padrão'],
  ['defaultAccuracy', 'Precisão padrão'],
  ['defaultEvasion', 'Esquiva padrão'],
  ['defaultCelerity', 'Celeridade padrão'],
  ['defaultPiercing', 'Perfuração padrão'],
  ['defaultReflection', 'Reflexão padrão'],
  // FEAT-09 (REQ-39)
  ['maxCopiesPerCard', 'Cópias máximas por carta no deck'],
  ['tcgFolderCapacity', 'Capacidade da pasta de TCG'],
  ['recoverHealthPercent', 'Recuperar: % da vida máxima'],
  ['recoverVigorPercent', 'Recuperar: % do Pico em Vigor'],
  ['recoverHandSize', 'Recuperar: comprar até (cartas na mão)'],
  // FEAT-10 (REQ-43)
  ['inventoryCapacity', 'Capacidade do inventário'],
  ['purseCapacity', 'Capacidade da bolsa'],
  // FEAT-32 (REQ-47)
  ['vaultCapacity', 'Capacidade do cofre'],
  ['vaultDeckSlots', 'Slots de decks do cofre (a build em uso ocupa um)'],
  ['vaultGoldCapacity', 'Capacidade de ouro do cofre'],
] as const

/** FEAT-16 (REQ-71): as 37 chaves, na ordem da tela, depois das anteriores. */
const marketLabels = [
  ['singlesShowcaseSlots', 'Slots da vitrine de singles'],
  ['singlesDecayMax', 'Decaimento dos singles (D20 até)'],
  ['singlesPoolSize', 'Tamanho do pool de singles'],
  ['marketFactorMinPercent', 'Fator do mercado mínimo (%)'],
  ['marketFactorMaxPercent', 'Fator do mercado máximo (%)'],
  ['singlesStockCommon', 'Estoque de single Comum'],
  ['singlesStockUncommon', 'Estoque de single Incomum'],
  ['singlesStockRare', 'Estoque de single Rara'],
  ['singlesStockEpic', 'Estoque de single Épica'],
  ['singlesStockLegendary', 'Estoque de single Lendária'],
  ['singlesPriceCommon', 'Preço base Comum'],
  ['singlesPriceUncommon', 'Preço base Incomum'],
  ['singlesPriceRare', 'Preço base Rara'],
  ['singlesPriceEpic', 'Preço base Épica'],
  ['singlesPriceLegendary', 'Preço base Lendária'],
  ['scarcityStepPercent', 'Escassez por cópia vendida (%)'],
  ['treasureValueCommon', 'Valor de tesouro Comum'],
  ['treasureValueUncommon', 'Valor de tesouro Incomum'],
  ['treasureValueRare', 'Valor de tesouro Rara'],
  ['treasureValueEpic', 'Valor de tesouro Épica'],
  ['treasureValueLegendary', 'Valor de tesouro Lendária'],
  ['boosterPrice', 'Preço do booster'],
  ['boosterCardCount', 'Cartas por booster'],
  ['boosterSalePrice', 'Venda do booster fechado'],
  ['boosterChanceCommon', 'Chance Comum no booster (milésimos)'],
  ['boosterChanceUncommon', 'Chance Incomum no booster (milésimos)'],
  ['boosterChanceRare', 'Chance Rara no booster (milésimos)'],
  ['boosterChanceEpic', 'Chance Épica no booster (milésimos)'],
  ['boosterChanceLegendary', 'Chance Lendária no booster (milésimos)'],
  ['vaultExpansionSlots', 'Slots por expansão do cofre'],
  ['vaultExpansionBasePrice', 'Preço base da expansão do cofre'],
  ['deckSlotExpansionSlots', 'Slots por expansão de deck'],
  ['deckSlotExpansionBasePrice', 'Preço base do slot de deck'],
  ['tcgFolderExpansionSlots', 'Cartas por expansão da pasta de TCG'],
  ['tcgFolderExpansionBasePrice', 'Preço base da expansão da pasta de TCG'],
  [
    'purseExpansionPricePercent',
    'Preço da expansão da bolsa (% da capacidade)',
  ],
  [
    'vaultGoldExpansionPricePercent',
    'Preço da expansão do ouro do cofre (% da capacidade)',
  ],
] as const

/** FEAT-17 e FEAT-41 (REQ-77 e REQ-264): as 21 chaves, na ordem da tela, depois das anteriores. */
const blacksmithLabels = [
  ['repairBaseGold', 'Conserto: ouro base'],
  ['repairGoldPerLevel', 'Conserto: ouro por nível de refino'],
  ['repairMarkPercent', 'Desvalorização por marca de reparo (%)'],
  ['realignGold', 'Realinhar — ouro'],
  ['realignThreshold', 'Realinhar — limiar no D20'],
  ['refineGoldPerLevel', 'Refino: ouro por nível'],
  ['refineThreshold1to3', 'Limiar do refino +1 a +3'],
  ['refineThreshold4to6', 'Limiar do refino +4 a +6'],
  ['refineThreshold7to9', 'Limiar do refino +7 a +9'],
  ['refineThreshold10', 'Limiar do refino +10'],
  ['refineBreakFromLevel', 'Refino quebra a partir do nível'],
  ['refineBonusPercent', 'Bônus por nível de refino (%)'],
  ['enchantElementGold', 'Encantamento de elemento: ouro'],
  ['enchantEffectGold', 'Encantamento de efeito: ouro'],
  ['enchantElementThreshold', 'Limiar do encantamento de elemento'],
  ['enchantEffectThreshold', 'Limiar do encantamento de efeito'],
  ['saleRefinePercent', 'Valorização na venda por refino (%)'],
  ['saleEnchantPercent', 'Valorização na venda por encantamento (%)'],
  ['artificerRepairDiscountPercent', 'Desconto do conserto na Oficina (%)'],
  ['artificerMaxRefineLevel', 'Refino máximo na Oficina'],
  ['artificerD20Bonus', 'Bônus do Artífice no D20'],
] as const

/** FEAT-18 (REQ-82): as 7 chaves, na ordem da tela, depois das da FEAT-17. */
const mountLabels = [
  ['mountPriceCommon', 'Montaria comum: preço base'],
  ['mountPriceUncommon', 'Montaria incomum: preço base'],
  ['mountPriceRare', 'Montaria rara: preço base'],
  ['mountPriceEpic', 'Montaria épica: preço base'],
  ['mountPriceLegendary', 'Montaria lendária: preço base'],
  ['mountInventorySlots', 'Slots do inventário extra da montaria'],
  ['mountFolderCapacity', 'Capacidade da pasta extra da montaria'],
] as const

/** FEAT-52 (REQ-361): as 11 chaves, no fim do grupo "Combate". */
const boostLabels = [
  ['boostMainPercent', 'Reforço: carta principal, até a 5ª (%)'],
  ['boostSecondaryPercent', 'Reforço: carta secundária, até a 5ª (%)'],
  ['boostExtraMainPercent', 'Reforço: carta principal, da 6ª em diante (%)'],
  [
    'boostExtraSecondaryPercent',
    'Reforço: carta secundária, da 6ª em diante (%)',
  ],
  ['boostQuantityPercent', 'Reforço: por carta além da 1ª, até a 5ª (%)'],
  ['boostPairPercent', 'Reforço: dupla do mesmo atributo (%)'],
  ['boostTriplePercent', 'Reforço: trinca do mesmo atributo (%)'],
  ['boostQuadPercent', 'Reforço: quadra do mesmo atributo (%)'],
  ['boostQuintPercent', 'Reforço: 5 ou mais do mesmo atributo (%)'],
  ['boostMixedPairPercent', 'Reforço: dupla mista (%)'],
  ['boostMaxPercent', 'Reforço: teto do bônus (%)'],
] as const

/** FEAT-53 (REQ-362): as 3 chaves, no fim do grupo "Build e deck". */
const techniqueLabels = [
  [
    'techniqueDiscardCount',
    'Técnica de classe: cartas descartadas',
    'Mín. 1 · Máx. 10',
  ],
  [
    'techniqueVigorPercent',
    'Técnica de classe: custo (% do Pico em Vigor)',
    'Mín. 0 · Máx. 100',
  ],
  [
    'techniqueUsesPerTurn',
    'Técnica de classe: usos por vez',
    'Mín. 0 · Máx. 10',
  ],
] as const

/** REQ-162: rótulos dos campos de um grupo, na ordem da tela. */
function groupNames(title: string): (string | undefined)[] {
  return within(screen.getByRole('group', { name: title }))
    .getAllByRole('spinbutton')
    .map((input) => (input as HTMLInputElement).labels?.[0]?.textContent)
}

/** T-154: procura pelo rótulo, que acha o campo mesmo com o painel oculto. */
async function loaded(): Promise<void> {
  await screen.findByLabelText('Pontos de ação por vez')
}

const field = (name: string) => screen.getByRole('spinbutton', { name })
const saveButton = () => screen.getByRole('button', { name: 'Salvar' })
/** Área de status da seção "Configuração" (o Catálogo tem a sua, T-15). */
const configStatus = () =>
  within(screen.getByRole('region', { name: 'Configuração' })).getByRole(
    'status',
  )

function setField(name: string, value: string): void {
  fireEvent.change(field(name), { target: { value } })
}

describe('REQ-06: configuração ajustável do jogo', () => {
  it('REQ-06: com o GET em andamento, a área de status mostra "Carregando configuração…"', async () => {
    renderLab()
    expect(configStatus()).toHaveTextContent('Carregando configuração…')
    await loaded()
  })

  it('REQ-06: cada chave tem campo numérico rotulado com o valor de values e o texto de padrão e limites', async () => {
    renderLab()
    await loaded()
    for (const [key, label] of labels) {
      const input = field(label)
      expect(input).toHaveValue(labConfigDefaultsFixture.values[key])
      const { min, max } = labConfigDefaultsFixture.limits[key]
      const def = labConfigDefaultsFixture.defaults[key]
      expect(input).toHaveAccessibleDescription(
        `Padrão: ${def} · Mín. ${min} · Máx. ${max}`,
      )
    }
    expect(field('Pontos de ação por vez')).toHaveAccessibleDescription(
      'Padrão: 3 · Mín. 1 · Máx. 10',
    )
    expect(screen.getByText('Padrão: 3 · Mín. 1 · Máx. 10')).toBeVisible()
  })

  it('REQ-27: os 11 campos da FEAT-06 vêm depois dos 8 do REQ-06, nesta ordem, com padrão e limites', async () => {
    renderLab()
    await loaded()
    // REQ-162: a ordem é a dos grupos (D-80), não a de chegada das FEATs.
    expect(groupNames('Build e deck').slice(0, 6)).toEqual([
      'Tamanho mínimo da build',
      'Trava (classe com 1 essencial)',
      'Trava (classe com 2 essenciais)',
      'Cópias máximas por carta no deck',
      'Trava de especialização (atributo adicional)',
      'Trava de especialização (reforço de essencial)',
    ])
    expect(groupNames('Atributos padrão')).toHaveLength(7)
    expect(groupNames('Mapa')).toEqual(['Tentativas do gerador de mapa'])
  })

  it('REQ-39: os 5 campos da FEAT-09 vêm depois dos do REQ-27, nesta ordem, com padrão e limites', async () => {
    renderLab()
    await loaded()
    expect(groupNames('Recuperação, nocaute e fuga').slice(0, 3)).toEqual([
      'Recuperar: % da vida máxima',
      'Recuperar: % do Pico em Vigor',
      'Recuperar: comprar até (cartas na mão)',
    ])
    expect(field('Recuperar: % da vida máxima')).toHaveAccessibleDescription(
      'Padrão: 15 · Mín. 0 · Máx. 100',
    )
  })

  it('REQ-43: os 2 campos da FEAT-10 vêm depois dos do REQ-39, nesta ordem, com padrão e limites', async () => {
    renderLab()
    await loaded()
    expect(groupNames('Armazenamento e cofre').slice(0, 3)).toEqual([
      'Capacidade da pasta de TCG',
      'Capacidade do inventário',
      'Capacidade da bolsa',
    ])
    expect(field('Capacidade da bolsa')).toHaveAccessibleDescription(
      'Padrão: 300 · Mín. 0 · Máx. 1000000',
    )
  })

  it('REQ-47: os 3 campos da FEAT-32 vêm depois dos do REQ-43, nesta ordem, com padrão e limites', async () => {
    renderLab()
    await loaded()
    expect(groupNames('Armazenamento e cofre').slice(2, 6)).toEqual([
      'Capacidade da bolsa',
      'Capacidade do cofre',
      'Slots de decks do cofre (a build em uso ocupa um)',
      'Capacidade de ouro do cofre',
    ])
    expect(field('Capacidade do cofre')).toHaveAccessibleDescription(
      'Padrão: 30 · Mín. 0 · Máx. 1000',
    )
    expect(
      field('Slots de decks do cofre (a build em uso ocupa um)'),
    ).toHaveAccessibleDescription('Padrão: 10 · Mín. 1 · Máx. 100')
    expect(field('Capacidade de ouro do cofre')).toHaveAccessibleDescription(
      'Padrão: 2000 · Mín. 0 · Máx. 10000000',
    )
  })

  it('REQ-06: "Salvar" fica desabilitado sem campo alterado e com campo vazio', async () => {
    renderLab()
    await loaded()
    expect(saveButton()).toBeDisabled()
    setField('Pontos de ação por vez', '4')
    expect(saveButton()).toBeEnabled()
    setField('Ouro inicial', '')
    expect(saveButton()).toBeDisabled()
  })

  it('REQ-06: voltar ao valor original desabilita "Salvar" de novo', async () => {
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '4')
    setField('Pontos de ação por vez', '3')
    expect(saveButton()).toBeDisabled()
  })

  it('REQ-06: salvar envia só as chaves alteradas; com 200 mostra o values devolvido e "Configuração salva."', async () => {
    let sentBody: unknown
    server.use(
      http.patch('*/lab/config', async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(labConfigUpdatedFixture)
      }),
    )
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '4')
    fireEvent.click(saveButton())

    expect(await screen.findByText('Configuração salva.')).toBeVisible()
    expect(configStatus()).toHaveTextContent('Configuração salva.')
    expect(sentBody).toEqual({ actionPointsPerTurn: 4 })
    expect(field('Pontos de ação por vez')).toHaveValue(4)
    expect(saveButton()).toBeDisabled()
  })

  it('REQ-06: os campos mostram o values devolvido pelo backend, não o digitado', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json({
          ...labConfigDefaultsFixture,
          values: { ...labConfigDefaultsFixture.values, initialGold: 99 },
        }),
      ),
    )
    renderLab()
    await loaded()
    setField('Ouro inicial', '50')
    fireEvent.click(saveButton())
    await screen.findByText('Configuração salva.')
    expect(field('Ouro inicial')).toHaveValue(99)
  })

  it('REQ-06: 400 outOfRange mostra a message, mantém o digitado e liga "Use um valor entre {min} e {max}." ao campo; unknownKey fica só com a message', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigInvalidFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '0')
    fireEvent.click(saveButton())

    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Configuração do laboratório inválida.',
      ),
    )
    const input = field('Pontos de ação por vez')
    expect(input).toHaveValue(0)
    expect(input).toHaveAccessibleDescription(
      expect.stringContaining('Use um valor entre 1 e 10.'),
    )
    expect(screen.getAllByText(/^Use /)).toHaveLength(1)
  })

  it('REQ-06: 400 notInteger liga "Use um número inteiro." ao campo', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigNotIntegerFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Ouro inicial', '2.5')
    fireEvent.click(saveButton())

    await waitFor(() =>
      expect(field('Ouro inicial')).toHaveAccessibleDescription(
        expect.stringContaining('Use um número inteiro.'),
      ),
    )
    expect(field('Ouro inicial')).toHaveValue(2.5)
  })

  it('REQ-06: 400 minAboveMax liga o texto aos dois campos de jogadores', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigMinAboveMaxFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Jogadores (mínimo)', '5')
    setField('Jogadores (máximo)', '3')
    fireEvent.click(saveButton())

    const text = 'O mínimo de jogadores não pode passar do máximo.'
    await waitFor(() =>
      expect(field('Jogadores (mínimo)')).toHaveAccessibleDescription(
        expect.stringContaining(text),
      ),
    )
    expect(field('Jogadores (máximo)')).toHaveAccessibleDescription(
      expect.stringContaining(text),
    )
  })

  it('REQ-71: as 37 chaves do mercado têm rótulo pt-BR, na ordem da tela', async () => {
    renderLab()
    await loaded()
    // REQ-162: as 8 chaves de expansão (as últimas) ficam em "Armazenamento e cofre".
    const wanted = marketLabels.slice(0, -8).map(([, label]) => label as string)
    const names = screen
      .getAllByRole('spinbutton')
      .map(
        (input) => (input as HTMLInputElement).labels?.[0]?.textContent ?? '',
      )
      .filter((name) => wanted.includes(name))
    expect(names).toEqual(wanted)
    expect(marketLabels).toHaveLength(37)
  })

  it('REQ-77/REQ-264: as 21 chaves do ferreiro têm rótulo pt-BR, na ordem da tela', async () => {
    renderLab()
    await loaded()
    const wanted = blacksmithLabels.map(([, label]) => label as string)
    const names = screen
      .getAllByRole('spinbutton')
      .map(
        (input) => (input as HTMLInputElement).labels?.[0]?.textContent ?? '',
      )
      .filter((name) => wanted.includes(name))
    expect(names).toEqual(wanted)
    expect(blacksmithLabels).toHaveLength(21)
  })

  it('REQ-77/REQ-264: cada chave mostra "Padrão: … · Mín. … · Máx. …" e leva os limites ao campo', async () => {
    renderLab()
    await loaded()
    const expected = [
      ['Realinhar — ouro', '50', '0', '1000000'],
      ['Realinhar — limiar no D20', '10', '0', '21'],
      ['Refino quebra a partir do nível', '7', '1', '11'],
      ['Limiar do refino +10', '16', '0', '21'],
      ['Bônus do Artífice no D20', '2', '0', '20'],
      ['Conserto: ouro base', '5', '0', '1000000'],
    ] as const
    for (const [name, value, min, max] of expected) {
      expect(field(name)).toHaveValue(Number(value))
      expect(field(name)).toHaveAttribute('min', min)
      expect(field(name)).toHaveAttribute('max', max)
      expect(field(name)).toHaveAccessibleDescription(
        `Padrão: ${value} · Mín. ${min} · Máx. ${max}`,
      )
    }
  })

  it('REQ-264: salva os extremos de Realinhar e restaura os padrões', async () => {
    renderLab()
    await loaded()
    const gold = 'Realinhar — ouro'
    const threshold = 'Realinhar — limiar no D20'
    const help = screen.getByRole('button', { name: `Sobre ${threshold}` })
    fireEvent.focus(help)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      '0 é automático e 21 é impossível',
    )
    fireEvent.blur(help)
    setField(gold, '0')
    setField(threshold, '21')
    fireEvent.click(saveButton())
    await screen.findByText('Configuração salva.')
    expect(field(gold)).toHaveValue(0)
    expect(field(threshold)).toHaveValue(21)
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    await screen.findByText('Padrões restaurados.')
    expect(field(gold)).toHaveValue(50)
    expect(field(threshold)).toHaveValue(10)
  })

  it('REQ-77: outOfRange e notInteger de uma chave do ferreiro usam os textos do REQ-06', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(
          {
            error: {
              code: 'LAB_CONFIG_INVALID',
              message: 'Configuração do laboratório inválida.',
              details: {
                fields: [
                  { field: 'refineThreshold10', reason: 'outOfRange' },
                  { field: 'artificerD20Bonus', reason: 'notInteger' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderLab()
    await loaded()
    setField('Limiar do refino +10', '30')
    setField('Bônus do Artífice no D20', '1.5')
    fireEvent.click(saveButton())

    await waitFor(() =>
      expect(field('Limiar do refino +10')).toHaveAccessibleDescription(
        expect.stringContaining('Use um valor entre 0 e 21.'),
      ),
    )
    expect(field('Bônus do Artífice no D20')).toHaveAccessibleDescription(
      expect.stringContaining('Use um número inteiro.'),
    )
  })

  it('REQ-82: as 7 chaves da montaria têm rótulo pt-BR, na ordem da tela, depois das da FEAT-17', async () => {
    renderLab()
    await loaded()
    const wanted = [
      'Bônus do Artífice no D20',
      ...mountLabels.map(([, label]) => label as string),
    ]
    const names = screen
      .getAllByRole('spinbutton')
      .map(
        (input) => (input as HTMLInputElement).labels?.[0]?.textContent ?? '',
      )
    const start = names.indexOf('Bônus do Artífice no D20')
    expect(names.slice(start, start + wanted.length)).toEqual(wanted)
    expect(mountLabels).toHaveLength(7)
  })

  it('REQ-82: cada chave da montaria mostra "Padrão: … · Mín. … · Máx. …" e leva os limites ao campo', async () => {
    renderLab()
    await loaded()
    const expected = [
      ['Montaria comum: preço base', '80', '0', '1000000'],
      ['Montaria lendária: preço base', '1100', '0', '1000000'],
      ['Slots do inventário extra da montaria', '4', '0', '100'],
      ['Capacidade da pasta extra da montaria', '10', '0', '1000'],
    ] as const
    for (const [name, value, min, max] of expected) {
      expect(field(name)).toHaveValue(Number(value))
      expect(field(name)).toHaveAttribute('min', min)
      expect(field(name)).toHaveAttribute('max', max)
      expect(field(name)).toHaveAccessibleDescription(
        `Padrão: ${value} · Mín. ${min} · Máx. ${max}`,
      )
    }
  })

  it('REQ-82: outOfRange e notInteger de uma chave da montaria usam os textos do REQ-06', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(
          {
            error: {
              code: 'LAB_CONFIG_INVALID',
              message: 'Configuração do laboratório inválida.',
              details: {
                fields: [
                  { field: 'mountInventorySlots', reason: 'outOfRange' },
                  { field: 'mountPriceRare', reason: 'notInteger' },
                ],
              },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderLab()
    await loaded()
    setField('Slots do inventário extra da montaria', '200')
    setField('Montaria rara: preço base', '1.5')
    fireEvent.click(saveButton())

    await waitFor(() =>
      expect(
        field('Slots do inventário extra da montaria'),
      ).toHaveAccessibleDescription(
        expect.stringContaining('Use um valor entre 0 e 100.'),
      ),
    )
    expect(field('Montaria rara: preço base')).toHaveAccessibleDescription(
      expect.stringContaining('Use um número inteiro.'),
    )
  })

  it('REQ-71: 400 sumMismatch liga o texto às cinco chances do booster', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigSumMismatchFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Chance Comum no booster (milésimos)', '700')
    fireEvent.click(saveButton())

    const text = 'As cinco chances do booster precisam somar 1000 milésimos.'
    for (const name of [
      'Chance Comum no booster (milésimos)',
      'Chance Incomum no booster (milésimos)',
      'Chance Rara no booster (milésimos)',
      'Chance Épica no booster (milésimos)',
      'Chance Lendária no booster (milésimos)',
    ]) {
      await waitFor(() =>
        expect(field(name)).toHaveAccessibleDescription(
          expect.stringContaining(text),
        ),
      )
    }
  })

  it('REQ-71: 400 minAboveMax do fator do mercado usa o texto do mercado', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigMarketFactorFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Fator do mercado mínimo (%)', '130')
    fireEvent.click(saveButton())

    const text = 'O fator mínimo do mercado não pode passar do máximo.'
    for (const name of [
      'Fator do mercado mínimo (%)',
      'Fator do mercado máximo (%)',
    ]) {
      await waitFor(() =>
        expect(field(name)).toHaveAccessibleDescription(
          expect.stringContaining(text),
        ),
      )
      expect(field(name)).not.toHaveAccessibleDescription(
        expect.stringContaining('jogadores'),
      )
    }
  })

  it('REQ-06: 400 invalidBody (field null) fica só com a message', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(
          {
            error: {
              code: 'LAB_CONFIG_INVALID',
              message: 'Configuração do laboratório inválida.',
              details: { fields: [{ field: null, reason: 'invalidBody' }] },
            },
          },
          { status: 400 },
        ),
      ),
    )
    renderLab()
    await loaded()
    setField('Vida base', '30')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Configuração do laboratório inválida.',
      ),
    )
    expect(screen.queryByText(/^Use /)).not.toBeInTheDocument()
  })

  it('REQ-06: um novo salvamento com sucesso tira os erros por campo', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigInvalidFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '0')
    fireEvent.click(saveButton())
    await screen.findByText('Use um valor entre 1 e 10.')

    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigUpdatedFixture),
      ),
    )
    setField('Pontos de ação por vez', '4')
    fireEvent.click(saveButton())
    await screen.findByText('Configuração salva.')
    expect(
      screen.queryByText('Use um valor entre 1 e 10.'),
    ).not.toBeInTheDocument()
  })

  it('REQ-06 e REQ-175: "Restaurar padrões" envia POST /lab/config/reset; com 200 mostra os valores devolvidos e o toast', async () => {
    let resetCalled = false
    server.use(
      http.get('*/lab/config', () =>
        HttpResponse.json(labConfigUpdatedFixture),
      ),
      http.post('*/lab/config/reset', () => {
        resetCalled = true
        return HttpResponse.json(labConfigDefaultsFixture)
      }),
    )
    renderLab('/lab/configuracoes', true)
    await loaded()
    expect(field('Pontos de ação por vez')).toHaveValue(4)
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))

    const notifications = await screen.findByRole('region', {
      name: 'Notificações do laboratório',
    })
    expect(within(notifications).getByRole('status')).toHaveTextContent(
      'Padrões restaurados.',
    )
    expect(resetCalled).toBe(true)
    expect(field('Pontos de ação por vez')).toHaveValue(3)
  })

  it('REQ-06: restaurar padrões descarta o que estava digitado', async () => {
    renderLab()
    await loaded()
    setField('Ouro inicial', '50')
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    await screen.findByText('Padrões restaurados.')
    expect(field('Ouro inicial')).toHaveValue(10)
    expect(saveButton()).toBeDisabled()
  })

  it('REQ-06: 404 NOT_FOUND no GET mostra a message recebida sem exceção', async () => {
    server.use(
      http.get('*/lab/config', () =>
        HttpResponse.json(notFoundFixture, { status: 404 }),
      ),
    )
    renderLab()
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent('Recurso não encontrado.'),
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Configurações' }),
    ).toBeVisible()
  })

  it('REQ-06: falha de rede no GET mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.get('*/lab/config', () => HttpResponse.error()))
    renderLab()
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-06: resposta fora do contrato no GET mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.get('*/lab/config', () => HttpResponse.json({})))
    renderLab()
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-06: erro §1.4 no salvar mostra a message; falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Vida base', '30')
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Erro inesperado no servidor. Tente novamente.',
      ),
    )

    server.use(http.patch('*/lab/config', () => HttpResponse.error()))
    fireEvent.click(saveButton())
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
    expect(field('Vida base')).toHaveValue(30)
  })

  it('REQ-06: erro no restaurar mostra a message recebida', async () => {
    server.use(
      http.post('*/lab/config/reset', () =>
        HttpResponse.json(notFoundFixture, { status: 404 }),
      ),
    )
    renderLab()
    await loaded()
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    await waitFor(() =>
      expect(configStatus()).toHaveTextContent('Recurso não encontrado.'),
    )
  })
})

it('REQ-56: shows escape configuration and links the indexed MSW error to the reserve weight', async () => {
  renderLab('/lab/configuracoes?aba=comportamento')
  expect(
    await screen.findByLabelText('Custo de fuga (% do Pico em Vigor)'),
  ).toHaveValue(20)
  const weight = screen.getByLabelText('Peso da entrada 1')
  fireEvent.change(weight, { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(() =>
    expect(weight).toHaveAccessibleDescription('Use um peso de pelo menos 1.'),
  )
  expect(weight).toHaveValue(0)
})

it('REQ-56: saves a weighted gold and card reserve with MSW and restores defaults', async () => {
  renderLab('/lab/configuracoes?aba=comportamento')
  const escape = await screen.findByLabelText(
    'Custo de fuga (% do Pico em Vigor)',
  )
  fireEvent.change(escape, { target: { value: '25' } })
  fireEvent.change(screen.getByLabelText('Peso da entrada 1'), {
    target: { value: '2' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar entrada' }))
  fireEvent.change(screen.getByLabelText('Tipo da entrada 2'), {
    target: { value: 'card' },
  })
  fireEvent.change(screen.getByLabelText('Carta da entrada 2'), {
    target: { value: 'fixture.healing-potion' },
  })
  fireEvent.change(screen.getByLabelText('Peso da entrada 2'), {
    target: { value: '3' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await screen.findByText('Configuração salva.')
  expect(escape).toHaveValue(25)
  expect(screen.getByLabelText('Peso da entrada 2')).toHaveValue(3)
  fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
  await screen.findByText('Padrões restaurados.')
  expect(escape).toHaveValue(20)
  expect(screen.queryByLabelText('Peso da entrada 2')).not.toBeInTheDocument()
})
it('REQ-60: saves zero escape threshold and restores MSW defaults', async () => {
  renderLab()
  await loaded()
  const threshold = screen.getByRole('spinbutton', {
    name: 'Limiar de fuga em combate',
  })
  expect(threshold).toHaveValue(10)
  setField('Limiar de fuga em combate', '0')
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await screen.findByText('Configuração salva.')
  expect(threshold).toHaveValue(0)
  fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
  await screen.findByText('Padrões restaurados.')
  expect(threshold).toHaveValue(10)
})

it('REQ-60: submits priorities in order and binds a refusal to the behavior', async () => {
  const sent = vi.fn()
  server.use(
    http.patch('*/lab/config', async ({ request }) => {
      sent(await request.json())
      return HttpResponse.json(
        {
          error: {
            code: 'LAB_CONFIG_INVALID',
            message: 'Prioridades inválidas.',
            details: {
              fields: [
                {
                  field: 'enemyAbilityPriorities.defensive.1',
                  reason: 'invalidBody',
                },
              ],
            },
          },
        },
        { status: 400 },
      )
    }),
  )
  renderLab('/lab/configuracoes?aba=comportamento')
  await loaded()
  const defense = screen.getByRole('textbox', { name: 'Defensivo' })
  const draft = 'highestPower, highestPower, selfBuff'
  fireEvent.change(defense, { target: { value: draft } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(() =>
    expect(defense).toHaveAccessibleDescription(/Prioridades inválidas/),
  )
  expect(defense).toHaveValue(draft)
  expect(sent).toHaveBeenCalledWith({
    enemyAbilityPriorities: {
      ...labConfigDefaultsFixture.values.enemyAbilityPriorities,
      defensive: ['highestPower', 'highestPower', 'selfBuff'],
    },
  })
})
it('REQ-70 shows the quest board setting from MSW', async () => {
  renderLab()
  expect(
    await screen.findByLabelText('Vagas no quadro de missões'),
  ).toHaveValue(3)
})

it('REQ-70 shows the two quest completion Peak settings from MSW', async () => {
  renderLab()
  expect(await screen.findByLabelText('Pico por missão de zona')).toHaveValue(3)
  expect(screen.getByLabelText('Pico por missão genérica')).toHaveValue(5)
})

it('REQ-125: as 4 chaves da simulação ficam na aba "IA", com erro e reset', async () => {
  renderLab('/lab/configuracoes?aba=ia')
  await loaded()
  const runs = screen.getByRole('spinbutton', {
    name: 'Simulação da IA: máximo de execuções',
  })
  expect(runs).toHaveValue(20)
  expect(runs).toHaveAccessibleDescription('Padrão: 20 · Mín. 1 · Máx. 100')
  expect(
    screen.getByLabelText('Simulação da IA: rodadas por execução'),
  ).toHaveValue(200)
  expect(
    screen.getByLabelText('Meta da IA: nocautes por 100 rodadas'),
  ).toHaveValue(10)
  expect(screen.getByLabelText('Meta da IA: rodadas até concluir')).toHaveValue(
    60,
  )
  expect(screen.getByRole('tabpanel', { name: 'IA' })).toContainElement(runs)
  fireEvent.change(runs, { target: { value: '0' } })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(() =>
    expect(runs).toHaveAccessibleDescription(
      'Padrão: 20 · Mín. 1 · Máx. 100 Use um valor entre 1 e 100.',
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
  await screen.findByText('Padrões restaurados.')
  expect(runs).toHaveValue(20)
})

const tabNames = ['Valores do jogo', 'Comportamento', 'IA']

describe('REQ-161: laboratório em abas', () => {
  it('REQ-161: a lista "Seções do laboratório" tem as 3 abas nesta ordem; sem aba abre "Valores do jogo"', async () => {
    renderLab()
    const list = screen.getByRole('tablist', { name: 'Seções do laboratório' })
    expect(
      within(list)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(tabNames)
    expect(
      screen.getByRole('tab', { name: 'Valores do jogo', selected: true }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1)
    expect(
      screen.getByRole('tabpanel', { name: 'Valores do jogo' }),
    ).toBeVisible()
    await loaded()
  })

  it.each([
    ['valores', 'Valores do jogo'],
    ['comportamento', 'Comportamento'],
    ['ia', 'IA'],
    ['xyz', 'Valores do jogo'],
  ])('REQ-161: /lab/configuracoes?aba=%s abre "%s"', async (id, name) => {
    renderLab(`/lab/configuracoes?aba=${id}`)
    expect(screen.getByRole('tab', { name, selected: true })).toBeVisible()
    expect(screen.getByRole('tabpanel', { name })).toBeVisible()
    await loaded()
  })

  it('REQ-161: cada aba de configuração mostra o seu conteúdo', async () => {
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    for (const name of [
      'Deck de reserva',
      'Prioridades de habilidades dos inimigos',
      'Prioridades dos ajudantes',
    ])
      expect(screen.getByRole('group', { name })).toBeVisible()
    expect(
      screen.queryByRole('spinbutton', { name: 'Pontos de ação por vez' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'IA' }))
    const ia = screen.getByRole('tabpanel', { name: 'IA' })
    expect(
      within(ia).getByRole('region', { name: 'Métricas da IA' }),
    ).toBeVisible()
    expect(
      within(ia).getAllByRole('spinbutton', {
        name: /^(Simulação|Meta) da IA/,
      }),
    ).toHaveLength(4)
    fireEvent.click(screen.getByRole('tab', { name: 'Valores do jogo' }))
    expect(
      screen.queryByRole('spinbutton', {
        name: 'Simulação da IA: máximo de execuções',
      }),
    ).not.toBeInTheDocument()
    expect(field('Pontos de ação por vez')).toBeVisible()
  })

  it('REQ-161: setas, Home e End movem entre as abas; só a ativa entra no Tab', async () => {
    renderLab()
    await loaded()
    const tab = (name: string) => screen.getByRole('tab', { name })
    expect(tab('Valores do jogo')).toHaveAttribute('tabindex', '0')
    expect(tab('IA')).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(tab('Valores do jogo'), { key: 'ArrowRight' })
    expect(tab('Comportamento')).toHaveAttribute('aria-selected', 'true')
    expect(tab('Comportamento')).toHaveFocus()
    fireEvent.keyDown(tab('Comportamento'), { key: 'End' })
    expect(tab('IA')).toHaveFocus()
    fireEvent.keyDown(tab('IA'), { key: 'ArrowRight' })
    expect(tab('Valores do jogo')).toHaveFocus()
    fireEvent.keyDown(tab('Valores do jogo'), { key: 'ArrowLeft' })
    expect(tab('IA')).toHaveFocus()
    fireEvent.keyDown(tab('IA'), { key: 'Home' })
    expect(tab('Valores do jogo')).toHaveAttribute('aria-selected', 'true')
    expect(currentSearch()).toBe('?aba=valores')
  })

  it('REQ-161: aba com alteração mostra "•"; com erro de campo, "!" (o erro vence)', async () => {
    server.use(
      http.patch('*/lab/config', () =>
        HttpResponse.json(labConfigInvalidFixture, { status: 400 }),
      ),
    )
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '4')
    expect(
      screen.getByRole('tab', { name: 'Valores do jogo, com alterações' }),
    ).toHaveTextContent('•')
    expect(screen.getByRole('tab', { name: 'IA' })).toBeInTheDocument()
    setField('Pontos de ação por vez', '0')
    fireEvent.click(saveButton())
    expect(
      await screen.findByRole('tab', { name: 'Valores do jogo, com erros' }),
    ).toHaveTextContent('!')
    fireEvent.click(screen.getByRole('tab', { name: 'Comportamento' }))
    fireEvent.click(screen.getByRole('button', { name: 'Subir: Ganhar ouro' }))
    expect(
      screen.getByRole('tab', { name: 'Comportamento, com alterações' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-106: tolerância das prioridades dos ajudantes', () => {
  const name = 'Tolerância entre prioridades (%)'

  it('REQ-106: o campo fica no quadro das prioridades, com padrão, limites e ajuda, e não nas outras abas', async () => {
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    const group = screen.getByRole('group', {
      name: 'Prioridades dos ajudantes',
    })
    const input = within(group).getByRole('spinbutton', { name })
    expect(input).toHaveValue(5)
    expect(input).toHaveAccessibleDescription('Padrão: 5 · Mín. 0 · Máx. 50')
    expect(
      within(group).getByRole('button', { name: `Sobre ${name}` }),
    ).toBeVisible()
    expect(screen.getAllByLabelText(name)).toHaveLength(1)
  })

  it.each([
    ['2.5', 'notInteger', /inteiro/i],
    ['-1', 'outOfRange', /0.*50/],
    ['51', 'outOfRange', /0.*50/],
  ])(
    'REQ-106: %s é recusado pelo backend (%s) e o erro aparece no campo e na aba',
    async (value, _reason, message) => {
      renderLab('/lab/configuracoes?aba=comportamento')
      await loaded()
      setField(name, value)
      expect(
        screen.getByRole('tab', { name: 'Comportamento, com alterações' }),
      ).toBeVisible()
      fireEvent.click(saveButton())
      expect(
        await screen.findByRole('tab', { name: 'Comportamento, com erros' }),
      ).toBeVisible()
      expect(field(name)).toBeInvalid()
      expect(
        document.getElementById('lab-aiPriorityTolerancePercent-error'),
      ).toHaveTextContent(message)
      expect(
        screen.getByRole('tab', { name: 'Valores do jogo' }),
      ).toBeInTheDocument()
    },
  )
})

describe('REQ-163: barra fixa de Salvar e Restaurar', () => {
  it('REQ-163: nas abas de configuração a barra traz Salvar, Restaurar e o status', async () => {
    renderLab()
    await loaded()
    for (const name of ['Valores do jogo', 'Comportamento', 'IA']) {
      fireEvent.click(screen.getByRole('tab', { name }))
      const bar = screen.getByRole('region', { name: 'Configuração' })
      expect(bar).toHaveClass('lab-bar')
      expect(within(bar).getByRole('button', { name: 'Salvar' })).toBeVisible()
      expect(
        within(bar).getByRole('button', { name: 'Restaurar padrões' }),
      ).toBeVisible()
      expect(within(bar).getByRole('status')).toBeInTheDocument()
    }
  })

  it('REQ-163: alterações de várias abas sobrevivem à troca e vão num único PATCH', async () => {
    const sent = vi.fn()
    server.use(
      http.patch('*/lab/config', async ({ request }) => {
        sent(await request.json())
        return HttpResponse.json(labConfigUpdatedFixture)
      }),
    )
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '4')
    fireEvent.click(screen.getByRole('tab', { name: 'Comportamento' }))
    fireEvent.change(screen.getByLabelText('Peso da entrada 1'), {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('tab', { name: 'IA' }))
    setField('Simulação da IA: máximo de execuções', '30')
    fireEvent.click(
      screen.getByRole('tab', { name: 'Valores do jogo, com alterações' }),
    )
    expect(field('Pontos de ação por vez')).toHaveValue(4)
    fireEvent.click(saveButton())
    await screen.findByText('Configuração salva.')
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent.mock.calls[0]![0]).toMatchObject({
      actionPointsPerTurn: 4,
      aiSimulationMaxRuns: 30,
      reserveDeck: [expect.objectContaining({ weight: 2 })],
    })
  })
})

describe('REQ-162: grupos, busca e ajuda dos valores', () => {
  const titles = [
    'Partida e personagem',
    'Atributos padrão',
    'Build e deck',
    'Combate',
    'Recuperação, nocaute e fuga',
    'Missões e progressão',
    'Armazenamento e cofre',
    'Mercado e boosters',
    'Ferreiro',
    'Montarias',
    'Mapa',
  ]
  const search = () => screen.getByRole('searchbox', { name: 'Buscar valor' })
  const type = (value: string) =>
    fireEvent.change(search(), { target: { value } })

  it('REQ-162: "Valores do jogo" mostra os 11 grupos com título, na ordem da D-80', async () => {
    renderLab()
    await loaded()
    const panel = screen.getByRole('tabpanel', { name: 'Valores do jogo' })
    const groups = within(panel)
      .getAllByRole('group')
      .map((group) => group.querySelector('legend')?.textContent)
    expect(groups).toEqual(titles)
    expect(groupNames('Partida e personagem')).toEqual(
      labels.slice(0, 8).map(([, label]) => label),
    )
    expect(groupNames('Armazenamento e cofre')).toHaveLength(14)
    expect(groupNames('Mercado e boosters')).toHaveLength(29)
  })

  it('REQ-361: o grupo "Combate" termina com os 11 valores do Reforço, com padrão e limites', async () => {
    renderLab()
    await loaded()
    expect(groupNames('Combate').slice(-boostLabels.length)).toEqual(
      boostLabels.map(([, label]) => label),
    )
    for (const [key, label] of boostLabels)
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
        `Padrão: ${labConfigDefaultsFixture.defaults[key]} · Mín. 0 · Máx. 1000`,
      )
  })

  it('REQ-362: o grupo "Build e deck" termina com os 3 valores da Técnica de classe, com padrão e limites', async () => {
    renderLab()
    await loaded()
    expect(groupNames('Build e deck').slice(-techniqueLabels.length)).toEqual(
      techniqueLabels.map(([, label]) => label),
    )
    for (const [key, label, range] of techniqueLabels)
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
        `Padrão: ${labConfigDefaultsFixture.defaults[key]} · ${range}`,
      )
  })

  it('REQ-162: campo cujo valor não veio do backend não aparece, e grupo sem campos some', async () => {
    const values: Record<string, unknown> = {
      ...labConfigDefaultsFixture.values,
    }
    // As chaves de combate são opcionais no contrato (REQ-39): sem elas, o grupo some.
    for (const key of [
      'maxCombatCycles',
      'combatEscapeThreshold',
      'combatEscapePeakLoss',
      'exhaustionPenaltyPercent',
      'projectileAccuracyBonusPercent',
      'areaDamagePercent',
      'shieldProjectileDamagePercent',
      'channelInterruptDamagePercent',
      'elementAdvantageBonusPercent',
      'elementDisadvantagePenaltyPercent',
      ...boostLabels.map(([key]) => key),
    ])
      delete values[key]
    server.use(
      http.get('http://localhost:3000/lab/config', () =>
        HttpResponse.json({ ...labConfigDefaultsFixture, values }),
      ),
    )
    renderLab()
    await loaded()
    expect(screen.queryByLabelText('Máximo de ciclos de combate')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Combate' })).toBeNull()
    expect(screen.getByRole('group', { name: 'Mapa' })).toBeVisible()
    expect(screen.getByRole('group', { name: 'Ferreiro' })).toBeVisible()
  })

  it('REQ-162: "Buscar valor" filtra pelo rótulo sem diferenciar maiúsculas nem acentos', async () => {
    renderLab()
    await loaded()
    type('CAPACIDADE DO COFRE')
    expect(screen.getByLabelText('Capacidade do cofre')).toBeVisible()
    expect(screen.queryByLabelText('Capacidade da bolsa')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Ferreiro' })).toBeNull()
    type('preco')
    expect(screen.getByLabelText('Preço do booster')).toBeVisible()
    expect(screen.queryByLabelText('Capacidade do cofre')).toBeNull()
  })

  it('REQ-162: busca sem resultado mostra "Nenhum valor encontrado."', async () => {
    renderLab()
    await loaded()
    type('zzz')
    expect(screen.getByText('Nenhum valor encontrado.')).toBeVisible()
    expect(screen.queryAllByRole('group')).toHaveLength(0)
  })

  it('REQ-162: campo oculto pela busca guarda o que foi digitado e entra no "Salvar"', async () => {
    renderLab()
    await loaded()
    setField('Pontos de ação por vez', '4')
    type('booster')
    expect(screen.queryByLabelText('Pontos de ação por vez')).toBeNull()
    expect(saveButton()).toBeEnabled()
    type('')
    expect(field('Pontos de ação por vez')).toHaveValue(4)
    type('booster')
    fireEvent.click(saveButton())
    expect(await screen.findByText('Configuração salva.')).toBeVisible()
    type('')
    expect(field('Pontos de ação por vez')).toHaveValue(4)
  })

  it('REQ-162: cada campo tem "Sobre {rótulo}"; focar abre o tooltip com o texto de ajuda', async () => {
    renderLab()
    await loaded()
    const help = screen.getByRole('button', { name: 'Sobre Vida base' })
    expect(screen.queryByRole('tooltip')).toBeNull()
    fireEvent.focus(help)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      fieldHelp.baseHealth,
    )
    fireEvent.blur(help)
    expect(screen.queryByRole('tooltip')).toBeNull()
    expect(field('Vida base')).toBeVisible()
  })

  it('REQ-162: a aba "IA" tem "Sobre …" nos 4 valores', async () => {
    renderLab('/lab/configuracoes?aba=ia')
    await loaded()
    for (const name of [
      'Sobre Simulação da IA: máximo de execuções',
      'Sobre Simulação da IA: rodadas por execução',
      'Sobre Meta da IA: nocautes por 100 rodadas',
      'Sobre Meta da IA: rodadas até concluir',
    ])
      expect(screen.getByRole('button', { name })).toBeVisible()
  })

  it('REQ-162: "Comportamento" tem "Sobre" nos 4 quadros e em cada prioridade de inimigo', async () => {
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    for (const name of [
      'Sobre Deck de reserva',
      'Sobre Prioridades de habilidades dos inimigos',
      'Sobre Prioridades de alvo dos inimigos',
      'Sobre Prioridades dos ajudantes',
      'Sobre Agressivo',
      'Sobre Defensivo',
      'Sobre Suporte',
      'Sobre Caçador',
    ])
      expect(screen.getByRole('button', { name })).toBeVisible()
    fireEvent.focus(screen.getByRole('button', { name: 'Sobre Agressivo' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      behaviorHelp.aggressive,
    )
  })
})

describe('REQ-60: prioridades de alvo dos inimigos (CONTRATO FEAT-46)', () => {
  const group = () =>
    screen.getByRole('group', { name: 'Prioridades de alvo dos inimigos' })

  it('REQ-60: mostra os valores e padrões, envia os quatro perfis em ordem e restaura', async () => {
    const sent = vi.fn()
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PATCH')
        void request
          .clone()
          .json()
          .then((body: unknown) => sent(body))
    })
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    for (const [name, value] of [
      ['Alvo: Agressivo', 'lowestDefense'],
      ['Alvo: Defensivo', 'lastAttacker, lowestDefense'],
      ['Alvo: Suporte', 'lowestDefense'],
      ['Alvo: Caçador', 'lowestHealth'],
    ]) {
      const input = within(group()).getByRole('textbox', { name })
      expect(input).toHaveValue(value)
      expect(input).toHaveAccessibleDescription(
        new RegExp(`curandeiro.*Padrão: ${value}$`),
      )
      expect(
        within(group()).getByRole('button', { name: `Sobre ${name}` }),
      ).toBeVisible()
    }
    const aggressive = within(group()).getByRole('textbox', {
      name: 'Alvo: Agressivo',
    })
    fireEvent.change(aggressive, {
      target: { value: 'knockoutChance, healer, lowestDefense' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await screen.findByText('Configuração salva.', {
      selector: '[role=status]',
    })
    server.events.removeAllListeners()
    expect(sent).toHaveBeenCalledWith({
      enemyTargetPriorities: {
        ...labConfigDefaultsFixture.values.enemyTargetPriorities,
        aggressive: ['knockoutChance', 'healer', 'lowestDefense'],
      },
    })
    expect(aggressive).toHaveValue('knockoutChance, healer, lowestDefense')
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    await waitFor(() => expect(aggressive).toHaveValue('lowestDefense'))
  })

  it('REQ-60: a recusa fica no campo de alvo, guarda o texto e marca a aba', async () => {
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    const input = screen.getByRole('textbox', { name: 'Alvo: Agressivo' })
    fireEvent.change(input, { target: { value: 'healer, healer' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(
      await screen.findByRole('tab', { name: 'Comportamento, com erros' }),
    ).toBeVisible()
    expect(input).toBeInvalid()
    expect(input).toHaveValue('healer, healer')
    expect(input).toHaveAccessibleDescription(
      /Configuração do laboratório inválida/,
    )
    expect(screen.getByRole('textbox', { name: 'Agressivo' })).toBeValid()
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar padrões' }))
    await waitFor(() => expect(input).toHaveValue('lowestDefense'))
  })

  it('REQ-60: sem a chave na API, o quadro não aparece', async () => {
    const values = {
      ...labConfigDefaultsFixture.values,
      enemyTargetPriorities: undefined,
    }
    server.use(
      http.get('*/lab/config', () =>
        HttpResponse.json({
          ...labConfigDefaultsFixture,
          values,
          defaults: values,
        }),
      ),
    )
    renderLab('/lab/configuracoes?aba=comportamento')
    await loaded()
    expect(
      screen.queryByRole('group', { name: 'Prioridades de alvo dos inimigos' }),
    ).not.toBeInTheDocument()
  })
})
