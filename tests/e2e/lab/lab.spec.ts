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

test('REQ-211: "Voltar ao início" leva do laboratório à tela inicial', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('navigation', { name: 'Campanha' })).toBeVisible()
})

test('REQ-06: carrega, salva e restaura a configuração (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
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
  await page.goto('/lab/configuracoes?aba=comportamento')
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
  await page.goto('/lab/configuracoes')
  const gold = page.getByRole('spinbutton', { name: 'Ouro inicial' })
  await expect(gold).toHaveValue('10')
  await gold.fill('')
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled()
})

test('REQ-155: o visualizador mostra a arte da carta pela imageUrl (MSW)', async ({
  page,
}) => {
  await withImages(page, {
    ids: { 'fixture.whispering-grove': testImageUrl },
  })
  await page.goto('/lab/editor?colecao=fixture')
  const section = page.getByRole('region', { name: 'Visualizador' })
  await page
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button', { name: 'Bosque Sussurrante · Zona · Publicada' })
    .click()
  await expect(
    section
      .getByRole('article', { name: /^Bosque Sussurrante/ })
      .locator('img.ma-art-image'),
  ).toHaveAttribute('src', testImageUrl)
})

test('REQ-27: a configuração mostra os campos da FEAT-06 (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
  const region = page.getByRole('tabpanel', { name: 'Valores do jogo' })
  await expect(
    region.getByRole('spinbutton', { name: 'Tamanho mínimo da build' }),
  ).toBeVisible()
  await expect(
    region.getByRole('spinbutton', { name: 'Reflexão padrão' }),
  ).toBeVisible()
})

test('REQ-43: "Capacidade do inventário" e "Capacidade da bolsa" com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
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
  await page.goto('/lab/configuracoes')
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

test('REQ-46: a Doação lista os saves pedindo pageSize=50', async ({
  page,
}) => {
  const searches: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (request.method() === 'GET' && url.pathname === '/parties') {
      searches.push(url.search)
    }
  })
  await page.goto('/lab/ferramentas/doacao')
  const section = page.getByRole('region', { name: 'Doação' })
  await expect(
    section.getByRole('radio', { name: 'Os Teimosos (Lia)' }),
  ).toBeVisible()
  expect(searches).toEqual(['?pageSize=50'])
})

test('REQ-46: doa carta e ouro na seção "Doação" (MSW)', async ({ page }) => {
  await page.goto('/lab/ferramentas/doacao')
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
  await page.goto('/lab/configuracoes')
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

test('REQ-77: a configuração mostra as chaves do ferreiro com padrão e limites (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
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

test('REQ-82: a configuração mostra as chaves da montaria e a doação lista a montaria (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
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

  await page.goto('/lab/ferramentas/doacao')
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

test('REQ-125 a REQ-127: chaves da simulação, simulação e erro na seção "Métricas da IA" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes?aba=ia')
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
    await page.goto('/lab/configuracoes?aba=ia')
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

test('REQ-106: tolerância das prioridades: 0 e 50, recusas e restauração (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes?aba=comportamento')
  const group = page.getByRole('group', { name: 'Prioridades dos ajudantes' })
  const input = group.getByRole('spinbutton', {
    name: 'Tolerância entre prioridades (%)',
  })
  const status = page
    .getByRole('region', { name: 'Configuração' })
    .getByRole('status')
  const save = page.getByRole('button', { name: 'Salvar', exact: true })
  const patched = () =>
    page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname.endsWith('/lab/config'),
    )

  await expect(input).toHaveValue('5')
  await expect(input).toHaveAccessibleDescription(
    'Padrão: 5 · Mín. 0 · Máx. 50',
  )
  for (const value of ['0', '50']) {
    await input.fill(value)
    const response = patched()
    await save.click()
    expect((await response).request().postDataJSON()).toEqual({
      aiPriorityTolerancePercent: Number(value),
    })
    await expect(status).toHaveText('Configuração salva.')
    await expect(input).toHaveValue(value)
  }
  for (const value of ['2.5', '-1', '51']) {
    await input.fill(value)
    const response = patched()
    await save.click()
    expect((await response).status()).toBe(400)
    await expect(
      page.getByRole('tab', { name: 'Comportamento, com erros' }),
    ).toBeVisible()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  }
  await page.getByRole('button', { name: 'Restaurar padrões' }).click()
  await expect(status).toHaveText('Padrões restaurados.')
  await expect(input).toHaveValue('5')
})

test('REQ-161: abas pela URL, por clique e pelo teclado', async ({ page }) => {
  await page.goto('/lab/configuracoes?aba=ia')
  await expect(page.getByRole('tab', { name: 'IA' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(
    page.getByRole('region', { name: 'Métricas da IA' }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Comportamento' }).click()
  await expect(page).toHaveURL(/\?aba=comportamento$/)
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
  await page.goto('/lab/configuracoes')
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
  await page.getByRole('tab', { name: 'IA' }).click()
  await expect(bar).toBeInViewport()
  await page.getByRole('tab', { name: /^Valores do jogo/ }).click()
  await expect(
    page.getByRole('spinbutton', { name: 'Pontos de ação por vez' }),
  ).toHaveValue('4')
})

test('REQ-162: grupos, busca por rótulo e ajuda "?" com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes')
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

test('REQ-179: o menu cobre a página e leva à ferramenta de doação', async ({
  page,
}) => {
  await page.goto('/lab')
  const trigger = page.getByRole('button', { name: 'Menu do laboratório' })
  await trigger.click()
  const menu = page.getByRole('dialog', { name: 'Menu do laboratório' })
  const close = menu.getByRole('button', { name: 'Fechar' })
  await expect(close).toBeFocused()
  const viewport = page.viewportSize()!
  expect(await page.locator('.lab-menu-backdrop').boundingBox()).toEqual({
    x: 0,
    y: 0,
    ...viewport,
  })
  await page.mouse.click(viewport.width - 10, 10)
  await expect(menu).toBeVisible()
  await close.focus()
  await page.keyboard.press('Shift+Tab')
  await expect(menu.getByRole('link', { name: 'Doação' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await menu.getByRole('link', { name: 'Doação' }).click()
  await expect(page).toHaveURL(/\/lab\/ferramentas\/doacao$/)
  await expect(page.getByRole('region', { name: 'Doação' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Configuração' })).toHaveCount(
    0,
  )
})

test('REQ-90 e REQ-91: valores e doação da conclusão', async ({ page }) => {
  await page.goto('/lab/configuracoes')
  await expect(
    page.getByLabel('Pico de derrotar um Chefe', { exact: true }),
  ).toHaveValue('15')
  await expect(
    page.getByLabel('Pico de concluir a dimensão', { exact: true }),
  ).toHaveValue('25')
  await page.goto('/lab/ferramentas/doacao')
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

test('REQ-60: prioridades de alvo dos inimigos: salvar, recusar e restaurar (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/configuracoes?aba=comportamento')
  const input = page
    .getByRole('group', { name: 'Prioridades de alvo dos inimigos' })
    .getByRole('textbox', { name: 'Alvo: Agressivo' })
  const save = page.getByRole('button', { name: 'Salvar', exact: true })
  const patched = () =>
    page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname.endsWith('/lab/config'),
    )
  await expect(input).toHaveValue('lowestDefense')
  await input.fill('knockoutChance, healer, lowestDefense')
  const accepted = patched()
  await save.click()
  expect((await accepted).request().postDataJSON()).toEqual({
    enemyTargetPriorities: {
      aggressive: ['knockoutChance', 'healer', 'lowestDefense'],
      defensive: ['lastAttacker', 'lowestDefense'],
      support: ['lowestDefense'],
      hunter: ['lowestHealth'],
    },
  })
  await expect(input).toHaveValue('knockoutChance, healer, lowestDefense')
  for (const value of ['', 'healer, healer', 'nope']) {
    await input.fill(value)
    const refused = patched()
    await save.click()
    expect((await refused).status()).toBe(400)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveValue(value)
  }
  await page.getByRole('button', { name: 'Restaurar padrões' }).click()
  await expect(input).toHaveValue('lowestDefense')
})

test('REQ-363: o menu do laboratório leva à vitrine, e cada sobreposição abre e fecha', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/lab')
  await page.getByRole('button', { name: 'Menu do laboratório' }).click()
  await page.getByRole('link', { name: 'Componentes' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Componentes' }),
  ).toBeVisible()
  await expect(page.getByRole('region', { name: 'Tokens' })).toBeVisible()

  for (const name of [
    'Abrir modal estreito',
    'Abrir modal médio',
    'Abrir modal largo',
    'Abrir modal sem caixa',
    'Abrir popover',
    'Abrir popover ao lado',
    'Abrir popover para o centro',
    'Abrir etapas',
    'Abrir etapas com avanço travado',
    'Abrir regras',
    'Abrir regras completas',
    'Abrir carta em destaque',
    'Abrir carta sem explicações',
    'Abrir informações da carta',
    'Abrir sem os desfechos',
  ]) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }

  await page
    .getByRole('region', { name: 'Marquee (CardFrame.tsx)' })
    .locator('.ds-marquee')
    .hover()
  await expect(page.locator('.ds-marquee .ma-marquee-track')).toHaveCSS(
    'animation-name',
    'ma-marquee-rtl',
  )

  // Sem "Fechar" nem Esc: só a escolha de dentro fecha.
  await page
    .getByRole('button', { name: 'Abrir modal que exige escolha' })
    .click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  expect(errors).toEqual([])
})
