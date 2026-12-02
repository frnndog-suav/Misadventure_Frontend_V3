import { expect, test } from '@playwright/test'
import { testImageUrl, withImages } from '../images'

test('REQ-05: no build de dev, /lab abre a tela com o título "Laboratório"', async ({
  page,
}) => {
  await page.goto('/lab')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Laboratório' }),
  ).toBeVisible()
})

test('REQ-160: no build de dev, a tela inicial leva ao laboratório', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Campanha' })
    .getByRole('link', { name: 'Laboratório' })
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Laboratório' }),
  ).toBeVisible()
})

test('REQ-06: carrega, salva e restaura a configuração (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const status = page
    .getByRole('region', { name: 'Configuração' })
    .getByRole('status')
  const actionPoints = page.getByRole('spinbutton', {
    name: 'Pontos de ação por vez',
  })
  const save = page.getByRole('button', { name: 'Salvar' })

  await expect(actionPoints).toHaveValue('3')
  await expect(page.getByText('Padrão: 3 · Mín. 1 · Máx. 10')).toBeVisible()
  await expect(save).toBeDisabled()

  await actionPoints.fill('4')
  await expect(save).toBeEnabled()
  await save.click()
  await expect(status).toHaveText('Configuração salva.')
  await expect(actionPoints).toHaveValue('4')

  await page.getByRole('button', { name: 'Restaurar padrões' }).click()
  await expect(status).toHaveText('Padrões restaurados.')
  await expect(actionPoints).toHaveValue('3')
})

test('REQ-106: consulta, reordena, salva e restaura prioridades (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=comportamento')
  const group = page.getByRole('group', { name: 'Prioridades dos ajudantes' })
  const items = group.getByRole('listitem')
  const labels = items.getByText(/^(Evitar|Avançar|Fazer|Ganhar)/)
  const defaults = [
    'Evitar nocaute',
    'Avançar a conclusão da dimensão',
    'Fazer missões',
    'Ganhar Pico',
    'Ganhar ouro',
  ]
  const status = page
    .getByRole('region', { name: 'Configuração' })
    .getByRole('status')
  const save = page.getByRole('button', { name: 'Salvar', exact: true })

  await expect(labels).toHaveText(defaults)
  await expect(
    group.getByRole('button', { name: 'Subir: Evitar nocaute' }),
  ).toBeDisabled()
  await expect(
    group.getByRole('button', { name: 'Descer: Ganhar ouro' }),
  ).toBeDisabled()
  await group.getByRole('button', { name: 'Subir: Ganhar ouro' }).click()
  const reordered = [...defaults.slice(0, 3), defaults[4], defaults[3]]
  await expect(labels).toHaveText(reordered)

  const patchRequest = page.waitForRequest(
    (request) =>
      request.method() === 'PATCH' &&
      new URL(request.url()).pathname.endsWith('/lab/config'),
  )
  await save.click()
  expect((await patchRequest).postDataJSON()).toEqual({
    aiPlayerPriorities: [
      'avoidKnockout',
      'dimensionCompletion',
      'quests',
      'gold',
      'peak',
    ],
  })
  await expect(status).toHaveText('Configuração salva.')
  await expect(labels).toHaveText(reordered)
  await expect(save).toBeDisabled()

  await group.getByRole('button', { name: 'Descer: Evitar nocaute' }).click()
  await page.getByRole('button', { name: 'Restaurar padrões' }).click()
  await expect(status).toHaveText('Padrões restaurados.')
  await expect(labels).toHaveText(defaults)
  await expect(save).toBeDisabled()
})

test('REQ-06: campo vazio desabilita "Salvar"', async ({ page }) => {
  await page.goto('/lab')
  const gold = page.getByRole('spinbutton', { name: 'Ouro inicial' })
  await expect(gold).toHaveValue('10')
  await gold.fill('')
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled()
})

test('REQ-07: a seção "Componentes" mostra o termo e as categorias de teste', async ({
  page,
}) => {
  await page.goto('/lab?aba=componentes')
  const section = page.getByRole('region', { name: 'Componentes' })
  await expect(section.getByText('Força')).toBeVisible()
  await expect(section.getByText('Sorte')).toBeVisible()
  await expect(
    section.getByRole('img', { name: 'Relíquia de teste' }),
  ).toBeVisible()
  await expect(section.getByText('Categoria pendente')).toBeVisible()

  await section.getByText('Força').hover()
  await expect(page.getByRole('tooltip')).toBeVisible()
})

test('REQ-08: o Catálogo filtra por tipo e mostra a carta escolhida (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  await expect(
    section.getByRole('radio', { name: 'Coleção de Teste' }),
  ).toBeChecked()
  const list = section.getByRole('list', { name: 'Cartas' })
  // A fixture inclui o Fragmento da FEAT-19.
  await expect(list.getByRole('button')).toHaveCount(32)

  await section.getByRole('radio', { name: 'Zona (4)' }).check()
  await expect(list.getByRole('button')).toHaveCount(4)
  await list.getByRole('button', { name: 'Bosque Sussurrante · Zona' }).click()
  await expect(
    section.getByRole('article', { name: 'Bosque Sussurrante' }),
  ).toBeVisible()
})

test('REQ-155: o Catálogo mostra a arte da carta pela imageUrl (MSW)', async ({
  page,
}) => {
  await withImages(page, {
    ids: { 'fixture.whispering-grove': testImageUrl },
  })
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  await section.getByRole('radio', { name: 'Zona (4)' }).check()
  await section
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button', { name: 'Bosque Sussurrante · Zona' })
    .click()
  await expect(
    section
      .getByRole('article', { name: 'Bosque Sussurrante' })
      .locator('img.game-card-art'),
  ).toHaveAttribute('src', testImageUrl)
})

test('REQ-27: a configuração mostra os campos da FEAT-06 (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  await expect(
    region.getByRole('spinbutton', { name: 'Tamanho mínimo da build' }),
  ).toBeVisible()
  await expect(
    region.getByRole('spinbutton', { name: 'Reflexão padrão' }),
  ).toBeVisible()
})

test('REQ-28: o filtro "Dimensão" mostra a Carta de Dimensão (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  await section.getByRole('radio', { name: 'Dimensão (1)' }).check()
  const list = section.getByRole('list', { name: 'Cartas' })
  await expect(list.getByRole('button')).toHaveCount(1)
  await list
    .getByRole('button', { name: 'Dimensão de Teste · Dimensão' })
    .click()
  const card = section.getByRole('article', { name: 'Dimensão de Teste' })
  await expect(card.getByText('Ordem de lançamento 1')).toBeVisible()
  await expect(card.getByText('Zona de chegada: Porto Cinzento')).toBeVisible()
})

test('REQ-43: "Capacidade do inventário" e "Capacidade da bolsa" com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  await expect(
    page.getByRole('spinbutton', { name: 'Capacidade do inventário' }),
  ).toHaveValue('10')
  await expect(
    page.getByRole('spinbutton', { name: 'Capacidade da bolsa' }),
  ).toHaveAccessibleDescription('Padrão: 300 · Mín. 0 · Máx. 1000000')
})

test('REQ-47: os 3 campos do cofre com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  await expect(
    region.getByRole('spinbutton', { name: 'Capacidade do cofre' }),
  ).toHaveValue('30')
  await expect(
    region.getByRole('spinbutton', {
      name: 'Slots de decks do cofre (a build em uso ocupa um)',
    }),
  ).toHaveAccessibleDescription('Padrão: 10 · Mín. 1 · Máx. 100')
  await expect(
    region.getByRole('spinbutton', { name: 'Capacidade de ouro do cofre' }),
  ).toBeVisible()
})

test('REQ-48: ferramenta, "Coletada com" e "Decks de recompensas" no catálogo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  const list = section.getByRole('list', { name: 'Cartas' })

  await section.getByRole('radio', { name: 'Item (12)' }).check()
  await list.getByRole('button', { name: 'Vara de Pesca · Item' }).click()
  const rod = section.getByRole('article', { name: 'Vara de Pesca' })
  await expect(rod.getByText('Ferramenta: fishing-rod')).toBeVisible()
  await expect(
    rod.getByText('Vasculha em: Costeira, Fluvial, Lacustre, Urbana'),
  ).toBeVisible()

  await list.getByRole('button', { name: 'Peixe Prateado · Item' }).click()
  await expect(
    section
      .getByRole('article', { name: 'Peixe Prateado' })
      .getByText('Coletada com: fishing-rod'),
  ).toBeVisible()

  await section.getByRole('radio', { name: 'Dimensão (1)' }).check()
  await list
    .getByRole('button', { name: 'Dimensão de Teste · Dimensão' })
    .click()
  const decks = section
    .getByRole('article', { name: 'Dimensão de Teste' })
    .getByRole('list', { name: 'Urbana' })
  await expect(decks.getByRole('listitem')).toHaveText([
    '1× Peixe Prateado',
    '1× Minério de Ferro',
    '2× Poção de Cura',
  ])
})

test('REQ-53: mostra a marca e o texto recebido no catálogo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const catalog = page.getByRole('region', { name: 'Catálogo' })
  await catalog.getByRole('radio', { name: 'Item (12)' }).check()
  await catalog.getByRole('button', { name: 'Tônico de Força · Item' }).click()
  const effects = catalog
    .getByRole('article', { name: 'Tônico de Força' })
    .getByRole('list', { name: 'Efeitos' })
  await expect(effects.getByRole('listitem')).toHaveText(
    'Buff: +3 de Ataque durante 2 vezes suas.',
  )
})

test('REQ-46: doa carta e ouro na seção "Doação" (MSW)', async ({ page }) => {
  await page.goto('/lab?aba=doacao')
  const section = page.getByRole('region', { name: 'Doação' })
  const status = section.getByRole('status')
  const grant = section.getByRole('button', { name: 'Doar' })

  await section.getByRole('radio', { name: 'Os Teimosos (Lia)' }).check()
  await expect(
    section.getByRole('radio', { name: 'Lia', exact: true }),
  ).toBeChecked()
  await expect(grant).toBeDisabled()

  const card = section.getByRole('combobox', { name: 'Carta' })
  await expect(
    card.getByRole('option', { name: 'Poção de Cura · Item' }),
  ).toBeAttached()
  await card.selectOption({ label: 'Poção de Cura · Item' })
  await section.getByRole('spinbutton', { name: 'Quantidade' }).fill('2')
  await grant.click()
  await expect(status).toHaveText(
    'Doação feita. Lia: ouro 10, 1 slots no inventário, 0 cartas diferentes na pasta.',
  )

  await section.getByRole('radio', { name: 'Ouro' }).check()
  const amount = section.getByRole('spinbutton', { name: 'Quantidade de ouro' })
  await expect(grant).toBeDisabled()
  await amount.fill('295')
  await grant.click()
  await expect(status).toHaveText(
    'Doação feita. Lia: ouro 300, 0 slots no inventário, 0 cartas diferentes na pasta.',
  )
})

test('REQ-71: a configuração mostra as chaves do mercado com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  const boosterPrice = region.getByRole('spinbutton', {
    name: 'Preço do booster',
  })
  await expect(boosterPrice).toBeVisible()
  await expect(boosterPrice).toHaveAccessibleDescription(/Padrão: .* Mín\. .*/)
  await expect(
    region.getByRole('spinbutton', {
      name: 'Chance Lendária no booster (milésimos)',
    }),
  ).toBeVisible()
  await expect(
    region.getByRole('spinbutton', { name: 'Fator do mercado mínimo (%)' }),
  ).toBeVisible()
})

test('REQ-72: o Catálogo mostra o preço da carta e o mercado da zona (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  const list = section.getByRole('list', { name: 'Cartas' })
  await list.getByRole('button', { name: 'Flechas · Item' }).click()
  const arrows = section.getByRole('article', { name: 'Flechas' })
  await expect(arrows.getByText('Preço ×1')).toBeVisible()
  await expect(arrows.getByText('Preço de estoque 3')).toBeVisible()

  await list.getByRole('button', { name: 'Porto Cinzento · Zona' }).click()
  const harbor = section.getByRole('article', { name: 'Porto Cinzento' })
  await expect(harbor.getByRole('list', { name: 'Estoque' })).toBeVisible()
  await expect(harbor.getByText('Vende singles')).toBeVisible()
})

test('REQ-77: a configuração mostra as chaves do ferreiro com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  const breakFrom = region.getByRole('spinbutton', {
    name: 'Refino quebra a partir do nível',
  })
  await expect(breakFrom).toBeVisible()
  await expect(breakFrom).toHaveAccessibleDescription(
    'Padrão: 7 · Mín. 1 · Máx. 11',
  )
  await expect(
    region.getByRole('spinbutton', { name: 'Bônus do Artífice no D20' }),
  ).toBeVisible()
  await expect(
    region.getByRole('spinbutton', {
      name: 'Desconto do conserto na Oficina (%)',
    }),
  ).toBeVisible()
})

test('REQ-78: o Catálogo mostra Refino, Encantamento, Receita e Ferreiro (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  const list = section.getByRole('list', { name: 'Cartas' })

  await list.getByRole('button', { name: 'Espada Curta · Equipamento' }).click()
  const sword = section.getByRole('article', { name: 'Espada Curta' })
  const refine = sword.getByRole('region', { name: 'Refino' })
  await expect(refine.getByText('Até +10')).toBeVisible()
  await expect(
    refine.getByRole('list', { name: 'Materiais por tentativa' }),
  ).toContainText('1× Minério de Ferro')
  await expect(
    sword
      .getByRole('region', { name: 'Encantamento' })
      .getByText('Slot 1: elemento, a partir do refino +2'),
  ).toBeVisible()

  await list
    .getByRole('button', { name: 'Projeto: Espada Curta · Item' })
    .click()
  const blueprint = section.getByRole('article', {
    name: 'Projeto: Espada Curta',
  })
  const recipe = blueprint.getByRole('region', { name: 'Receita' })
  await expect(recipe.getByText('Cria Espada Curta')).toBeVisible()
  await expect(recipe.getByText('15 de ouro')).toBeVisible()

  await list.getByRole('button', { name: 'Porto Cinzento · Zona' }).click()
  const harbor = section.getByRole('article', { name: 'Porto Cinzento' })
  await expect(
    harbor
      .getByRole('region', { name: 'Ferreiro' })
      .getByText('Fio de Brasa — elemento Fogo (+10%)'),
  ).toBeVisible()
})

test('REQ-82: a configuração mostra as chaves da montaria e a doação lista a montaria (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  const slots = region.getByRole('spinbutton', {
    name: 'Slots do inventário extra da montaria',
  })
  await expect(slots).toBeVisible()
  await expect(slots).toHaveAccessibleDescription(
    'Padrão: 4 · Mín. 0 · Máx. 100',
  )
  await expect(
    region.getByRole('spinbutton', { name: 'Montaria lendária: preço base' }),
  ).toHaveAccessibleDescription('Padrão: 1100 · Mín. 0 · Máx. 1000000')

  await page.getByRole('tab', { name: 'Doação' }).click()
  const section = page.getByRole('region', { name: 'Doação' })
  await section.getByRole('radio', { name: 'Os Teimosos (Lia)' }).check()
  const card = section.getByRole('combobox', { name: 'Carta' })
  await expect(
    card.getByRole('option', { name: 'Pônei de Guerra · Montaria' }),
  ).toBeAttached()
  await card.selectOption({ label: 'Pônei de Guerra · Montaria' })
  await section.getByRole('button', { name: 'Doar' }).click()
  await expect(section.getByRole('status')).toContainText('Doação feita.')
})

test('REQ-83: o Catálogo mostra a carta de montaria e o Estábulo da zona (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=catalogo')
  const section = page.getByRole('region', { name: 'Catálogo' })
  await section.getByRole('radio', { name: 'Montaria (2)' }).check()
  const list = section.getByRole('list', { name: 'Cartas' })
  await list.getByRole('button', { name: 'Pônei de Guerra · Montaria' }).click()
  const pony = section.getByRole('article', { name: 'Pônei de Guerra' })
  await expect(pony.getByText('Montaria', { exact: true })).toBeVisible()
  await expect(pony.getByText('Tipos: Fera')).toBeVisible()
  await expect(pony.getByText('Criatura: Pônei')).toBeVisible()
  await expect(pony.getByRole('list', { name: 'Habilidades' })).toContainText(
    'Trote',
  )

  await section.getByRole('radio', { name: /^Todos/ }).check()
  await list.getByRole('button', { name: 'Mina Velha · Zona' }).click()
  const mine = section.getByRole('article', { name: 'Mina Velha' })
  await expect(mine.getByRole('list', { name: 'Estábulo' })).toHaveText(
    'Cavalo de Arado',
  )
})

test('REQ-90 e REQ-91: valores, doação e catálogo da conclusão', async ({
  page,
}) => {
  await page.goto('/lab')
  await expect(
    page.getByLabel('Pico de derrotar um Chefe', { exact: true }),
  ).toHaveValue('15')
  await expect(
    page.getByLabel('Pico de concluir a dimensão', { exact: true }),
  ).toHaveValue('25')
  await page.getByRole('tab', { name: 'Catálogo' }).click()
  const catalog = page.getByRole('region', { name: 'Catálogo' })
  await catalog
    .getByRole('button', { name: 'Dimensão de Teste · Dimensão', exact: true })
    .click()
  await expect(catalog.getByText('Zona de conclusão: Mina Velha')).toBeVisible()
  await expect(catalog.getByText('100 de ouro', { exact: true })).toBeVisible()
  await expect(catalog.getByRole('list', { name: 'Requisito' })).toHaveText(
    '3× Fragmento',
  )
  await catalog
    .getByRole('button', { name: 'Fragmento · Item', exact: true })
    .click()
  await expect(
    catalog.getByText('Item de conclusão', { exact: true }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Doação' }).click()
  const grant = page.getByRole('region', { name: 'Doação' })
  await grant.getByRole('radio', { name: 'Os Teimosos (Lia)' }).check()
  await grant
    .getByRole('combobox', { name: 'Carta' })
    .selectOption({ label: 'Fragmento · item de conclusão' })
  await grant.getByLabel('Quantidade', { exact: true }).fill('3')
  await grant.getByRole('button', { name: 'Doar' }).click()
  await expect(grant.getByRole('status')).toContainText('Doação feita.')
  await expect(
    grant.getByRole('list', { name: 'Itens de conclusão' }),
  ).toHaveText('3× Fragmento')
})

test('REQ-125 a REQ-127: chaves da simulação, simulação e erro na seção "Métricas da IA" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab?aba=ia')
  await expect(
    page.getByRole('spinbutton', {
      name: 'Simulação da IA: máximo de execuções',
    }),
  ).toHaveValue('20')
  const section = page.getByRole('region', { name: 'Métricas da IA' })
  await section
    .getByRole('combobox', { name: 'Dimensão' })
    .selectOption({ label: 'Dimensão de Teste' })
  await section.getByRole('spinbutton', { name: 'Ajudantes de IA' }).fill('2')
  await section.getByRole('spinbutton', { name: 'Execuções' }).fill('3')
  await section.getByRole('spinbutton', { name: 'Semente' }).fill('42')
  await section.getByRole('button', { name: 'Simular' }).click()
  await expect(section.getByText('Taxa de conclusão: 67%')).toBeVisible()
  await expect(
    section.getByRole('table', { name: 'Execuções' }).getByRole('row'),
  ).toHaveCount(4)

  await section.getByRole('spinbutton', { name: 'Ajudantes de IA' }).fill('0')
  await section.getByRole('button', { name: 'Simular' }).click()
  await expect(section.getByRole('status')).toHaveText(
    'Simulação do laboratório inválida.',
  )
  await expect(section.getByText('Use um valor entre 1 e 6.')).toBeVisible()
  await expect(section.getByText('Taxa de conclusão: 67%')).toBeVisible()
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test(`REQ-135: métricas legíveis em ${viewport.width}×${viewport.height}, metas com ícone e status sem deslocar o relatório (MSW)`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/lab?aba=ia')
    const section = page.getByRole('region', { name: 'Métricas da IA' })
    await expect(
      section.locator('option', { hasText: 'Dimensão de Teste' }),
    ).toBeAttached()
    await section
      .getByRole('combobox', { name: 'Dimensão' })
      .selectOption({ label: 'Dimensão de Teste' })
    await section.getByRole('spinbutton', { name: 'Ajudantes de IA' }).fill('2')
    await section.getByRole('spinbutton', { name: 'Execuções' }).fill('3')
    await section.getByRole('spinbutton', { name: 'Semente' }).fill('1')
    await section.getByRole('button', { name: 'Simular' }).click()
    const report = section.getByRole('heading', { name: 'Relatório' })
    await expect(report).toBeVisible()

    // Sem rolagem horizontal da página; a tabela rola no próprio bloco.
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    const table = section.getByRole('table', { name: 'Execuções' })
    const scroller = await table.evaluate(
      (el) => getComputedStyle(el.parentElement as Element).overflowX,
    )
    expect(scroller).toBe('auto')

    // Atingida e Não atingida: ícone além da cor e do texto.
    const icon = (text: string) =>
      section
        .getByText(text, { exact: false })
        .first()
        .evaluate((el) => getComputedStyle(el, '::before').content)
    const met = await icon('· Atingida')
    const unmet = await icon('· Não atingida')
    expect(met).not.toBe('none')
    expect(unmet).not.toBe('none')
    expect(met).not.toBe(unmet)

    // O erro aparece no status sem deslocar o relatório anterior.
    const before = await report.boundingBox()
    await section.getByRole('spinbutton', { name: 'Ajudantes de IA' }).fill('0')
    await section.getByRole('button', { name: 'Simular' }).click()
    await expect(section.getByRole('status')).toHaveText(
      'Simulação do laboratório inválida.',
    )
    await expect(section.getByText('Use um valor entre 1 e 6.')).toBeVisible()
    const after = await report.boundingBox()
    expect(after?.y).toBeCloseTo(before?.y ?? -1, 0)
  })
}

test('REQ-137: modal cobre a tela inteira, popover fica junto da âncora e tooltip aparece ao focar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/lab?aba=componentes')
  const section = page.getByRole('region', { name: 'Componentes' })

  const openModal = section.getByRole('button', {
    name: 'Abrir modal de exemplo',
  })
  await openModal.click()
  const modal = page.getByRole('dialog', { name: 'Modal de exemplo' })
  await expect(modal).toBeVisible()
  const backdrop = await page.locator('.overlay-backdrop').boundingBox()
  expect(backdrop).toEqual({ x: 0, y: 0, width: 1280, height: 720 })
  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
  await expect(openModal).toBeFocused()

  const openPopover = section.getByRole('button', {
    name: 'Abrir popover de exemplo',
  })
  await openPopover.click()
  const popover = page.getByRole('dialog', { name: 'Popover de exemplo' })
  await expect(popover).toBeVisible()
  const anchorBox = await openPopover.boundingBox()
  const popoverBox = await popover.boundingBox()
  expect(anchorBox).not.toBeNull()
  expect(popoverBox).not.toBeNull()
  if (anchorBox !== null && popoverBox !== null) {
    const overlaps =
      popoverBox.y < anchorBox.y + anchorBox.height &&
      popoverBox.y + popoverBox.height > anchorBox.y
    expect(overlaps).toBe(false)
  }
  await page.getByRole('heading', { level: 1, name: 'Laboratório' }).click()
  await expect(popover).toBeHidden()

  const tip = section.getByRole('button', { name: 'Tooltip de exemplo' })
  await tip.focus()
  await expect(page.getByRole('tooltip')).toHaveText('Texto curto do tooltip.')
  await expect(tip).toHaveAccessibleDescription('Texto curto do tooltip.')
})

test('REQ-161: abas pela URL, por clique e pelo teclado', async ({ page }) => {
  await page.goto('/lab?aba=ia')
  await expect(page.getByRole('tab', { name: 'IA' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(
    page.getByRole('region', { name: 'Métricas da IA' }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Doação' }).click()
  await expect(page).toHaveURL(/\?aba=doacao$/)
  await expect(page.getByRole('region', { name: 'Doação' })).toBeVisible()
  await page.keyboard.press('Home')
  await expect(page.getByRole('tab', { name: 'Valores do jogo' })).toBeFocused()
  await expect(page).toHaveURL(/\?aba=valores$/)
  await page.keyboard.press('ArrowRight')
  await expect(
    page.getByRole('group', { name: 'Deck de reserva' }),
  ).toBeVisible()
})

test('REQ-161 e REQ-163: marcador de alteração e barra fixa no rodapé', async ({
  page,
}) => {
  await page.goto('/lab')
  const bar = page.getByRole('region', { name: 'Configuração' })
  await page
    .getByRole('spinbutton', { name: 'Pontos de ação por vez' })
    .fill('4')
  await expect(
    page.getByRole('tab', { name: 'Valores do jogo, com alterações' }),
  ).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Salvar' })).toBeInViewport()
  const box = await bar.boundingBox()
  const height = page.viewportSize()!.height
  expect(Math.round(box!.y + box!.height)).toBeGreaterThanOrEqual(height - 1)
  await page.getByRole('tab', { name: 'Catálogo' }).click()
  await expect(bar).toHaveCount(0)
  await page.getByRole('tab', { name: /^Valores do jogo/ }).click()
  await expect(
    page.getByRole('spinbutton', { name: 'Pontos de ação por vez' }),
  ).toHaveValue('4')
})

test('REQ-162: grupos, busca por rótulo e ajuda "?" com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab')
  await expect(page.getByRole('group', { name: 'Combate' })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar valor' }).fill('PRECO')
  await expect(
    page.getByRole('spinbutton', { name: 'Preço do booster' }),
  ).toBeVisible()
  await expect(page.getByRole('group', { name: 'Combate' })).toHaveCount(0)
  await page.getByRole('searchbox', { name: 'Buscar valor' }).fill('zzz')
  await expect(page.getByText('Nenhum valor encontrado.')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar valor' }).fill('vida base')
  await page.getByRole('button', { name: 'Sobre Vida base' }).focus()
  await expect(page.getByRole('tooltip')).toContainText('vida máxima')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})
