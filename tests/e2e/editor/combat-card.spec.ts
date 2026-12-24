import { expect, test } from '@playwright/test'
import { chooseCollection, newCard, openCard } from './helpers'

for (const size of [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`REQ-252: carta de combate no layout do evento na prévia do Editor (${size.width}×${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/lab/editor')
    await chooseCollection(page, /Coleção de Teste/)
    await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
    const preview = page.getByLabel('Prévia da carta')
    const card = preview.locator('article.ma-card-root')
    await expect(card.locator('.ma-lower-third')).toHaveCount(0)
    await expect(card.locator('.ma-modifiers-bar')).toHaveCount(0)
    const body = card.getByRole('region', { name: 'Texto da carta' })
    const enemy = body.getByRole('group', {
      name: 'Inimigo 1 de 2: Lobo Cinzento',
    })
    await expect(enemy).toBeVisible()
    const grid = enemy.getByRole('list', {
      name: 'Modificadores: Lobo Cinzento',
    })
    await expect(grid.getByRole('listitem')).toHaveCount(7)
    await expect(grid.getByRole('img', { name: 'Perfuração: 0' })).toBeVisible()
    // Duas colunas: Ataque e Defesa na mesma linha.
    // Mede depois da entrada dos blocos (animação), com o layout parado.
    await expect
      .poll(async () => {
        const [a, d] = await grid
          .getByRole('listitem')
          .evaluateAll((items) =>
            items.slice(0, 2).map((li) => li.getBoundingClientRect().top),
          )
        return Math.abs(a! - d!)
      })
      .toBeLessThan(2)
    const attack = await grid.getByRole('listitem').nth(0).boundingBox()
    const defense = await grid.getByRole('listitem').nth(1).boundingBox()
    expect(defense!.x).toBeGreaterThan(attack!.x)
    await expect(body.getByRole('group', { name: 'Coisa boa' })).toBeVisible()
    await body
      .getByRole('group', { name: 'Coisa ruim' })
      .scrollIntoViewIfNeeded()
    await expect(body.getByRole('group', { name: 'Coisa ruim' })).toBeVisible()
  })
}

test('REQ-257: ícones do inimigo na linha do nome, à direita, com a vida primeiro e tooltip', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const body = card.getByRole('region', { name: 'Texto da carta' })
  const enemy = body.getByRole('group', {
    name: 'Inimigo 1 de 2: Lobo Cinzento',
  })
  const row = enemy.getByRole('list', { name: 'Inimigo: Lobo Cinzento' })
  await expect(row.getByRole('img')).toHaveCount(3)
  await expect(row.getByRole('img').first()).toHaveAccessibleName('Vida: 6')
  await expect(card.locator('.ma-header-box .ma-enemy-row')).toHaveCount(0)
  // Espera a entrada dos blocos (animação) terminar antes de medir e passar o mouse.
  let last = -1
  await expect
    .poll(async () => {
      const y = (await row.boundingBox())!.y
      const still = y === last
      last = y
      return still
    })
    .toBe(true)
  const title = (await enemy.getByRole('heading').boundingBox())!
  const box = (await row.boundingBox())!
  const block = (await enemy.boundingBox())!
  // Mesma linha do nome, encostada na direita do bloco.
  expect(box.y).toBeLessThan(title.y + title.height)
  expect(box.y + box.height).toBeGreaterThan(title.y)
  expect(box.x).toBeGreaterThanOrEqual(title.x + title.width - 1)
  expect(block.x + block.width - (box.x + box.width)).toBeLessThan(16)
  await row.getByRole('img', { name: 'Comportamento: Agressivo' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Comportamento: Agressivo')
})

test('REQ-257: corpo com rolagem termina com a mesma margem do topo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const area = card.locator('.ma-event-body .ma-scroll-area')
  expect(await area.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
    true,
  )
  await area.evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
  const gaps = await card.evaluate((root) => {
    const box = (s: string) => root.querySelector(s)!.getBoundingClientRect()
    const window = box('.ma-event-body .ma-rpg-window')
    return {
      top: window.top - box('.ma-header-box').bottom,
      bottom: box('.ma-psx-border-band--bottom').top - window.bottom,
    }
  })
  // A janela não encosta na moldura: o espaço embaixo é o mesmo do topo.
  expect(gaps.top).toBeGreaterThan(4)
  expect(gaps.bottom).toBeGreaterThanOrEqual(gaps.top - 1)
})

test('REQ-254: carrossel de inimigos na prévia — setas, volta infinita, teclado e Vigor alinhado', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  // A carta traz dois lobos iguais (REQ-312): sai um, entra a bruxa.
  await form.getByRole('button', { name: 'Duplicar inimigo' }).first().click()
  await expect(form.getByLabel('Nome do inimigo 3')).toHaveValue(
    'Lobo Cinzento',
  )
  const wolves = form.getByRole('group', { name: 'Inimigos' })
  for (let i = 0; i < 2; i++)
    await wolves
      .getByRole('button', { name: 'Remover', exact: true })
      .last()
      .click()
  await wolves.getByRole('button', { name: 'Adicionar' }).last().click()
  await form.getByLabel('Nome do inimigo 2').fill('Bruxa do Mangue')
  await form.getByLabel('Vida do inimigo 2').fill('9')
  await form.getByLabel('Vigor do inimigo 2').fill('4')

  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const body = card.getByRole('region', { name: 'Texto da carta' })
  const enemy = body.getByRole('group', { name: /^Inimigo \d de 2:/ })
  await expect(enemy).toHaveAccessibleName('Inimigo 1 de 2: Lobo Cinzento')
  await expect(card.getByRole('list', { name: /^Inimigo:/ })).toHaveCount(1)

  const next = card.getByRole('button', { name: 'Próximo inimigo' })
  const previous = card.getByRole('button', { name: 'Inimigo anterior' })
  // Setas sobre as laterais da moldura: cada uma cobre a faixa do seu lado.
  for (const [arrow, side] of [
    [previous, 'left'],
    [next, 'right'],
  ] as const) {
    const band = (await card
      .locator(`.ma-psx-border-band--${side}`)
      .boundingBox())!
    const box = (await arrow.boundingBox())!
    expect(box.x).toBeLessThanOrEqual(band.x + band.width)
    expect(box.x + box.width).toBeGreaterThanOrEqual(band.x)
  }

  await next.click()
  await expect(enemy).toHaveAccessibleName('Inimigo 2 de 2: Bruxa do Mangue')
  await expect(
    card.getByRole('list', { name: 'Inimigo: Bruxa do Mangue' }),
  ).toBeVisible()
  // REQ-262: índice "#n" antes do nome e rótulos "Propriedade: valor".
  await expect(enemy.getByRole('heading')).toHaveText('#2 Bruxa do Mangue')
  await expect(
    card
      .getByRole('list', { name: 'Inimigo: Bruxa do Mangue' })
      .getByRole('img')
      .first(),
  ).toHaveAccessibleName('Vida: 9')
  // Vigor no mesmo encaixe dos modificadores (2ª coluna, como Defesa).
  const grid = enemy.getByRole('list', {
    name: 'Modificadores: Bruxa do Mangue',
  })
  // Mede depois do deslize do carrossel, com o layout parado (T-259): tudo
  // numa leitura só, e só quando duas leituras seguidas dão o mesmo valor.
  // Antes, a espera passava no meio do deslize e as medidas lidas depois
  // vinham com 2 a 3px de diferença.
  const measure = () =>
    grid.evaluate((list) => {
      const rect = (el: Element | null | undefined) => {
        const r = el?.getBoundingClientRect()
        return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null
      }
      const icon = (name: RegExp) =>
        [...list.querySelectorAll('[role="img"]')].find((el) =>
          name.test(el.getAttribute('aria-label') ?? ''),
        )
      const vigor = icon(/^Vigor/)
      return {
        defense: rect(icon(/^Defesa/)),
        vigor: rect(vigor),
        row: rect(vigor?.closest('li')),
      }
    })
  let previousMeasure = ''
  await expect
    .poll(async () => {
      const current = JSON.stringify(await measure())
      const stable = current === previousMeasure
      previousMeasure = current
      return stable
    })
    .toBe(true)
  const {
    defense: defenseIcon,
    vigor: vigorIcon,
    row: vigorRow,
  } = JSON.parse(previousMeasure) as Record<
    'defense' | 'vigor' | 'row',
    { x: number; y: number; width: number; height: number }
  >
  expect(Math.abs(vigorIcon.width - defenseIcon.width)).toBeLessThan(1)
  expect(Math.abs(vigorIcon.height - defenseIcon.height)).toBeLessThan(1)
  expect(Math.abs(vigorIcon.x - defenseIcon.x)).toBeLessThan(1)
  expect(vigorIcon.y).toBeGreaterThanOrEqual(vigorRow.y - 1)
  expect(vigorIcon.y + vigorIcon.height).toBeLessThanOrEqual(
    vigorRow.y + vigorRow.height + 1,
  )

  await next.click()
  await expect(enemy).toHaveAccessibleName('Inimigo 1 de 2: Lobo Cinzento')
  await previous.focus()
  await page.keyboard.press('Enter')
  await expect(enemy).toHaveAccessibleName('Inimigo 2 de 2: Bruxa do Mangue')
  await next.focus()
  await page.keyboard.press('Space')
  await expect(enemy).toHaveAccessibleName('Inimigo 1 de 2: Lobo Cinzento')
  await next.hover()
  await expect(page.getByRole('tooltip')).toHaveText('Próximo inimigo')
})

test('REQ-256: ícones compostos com selo e fileira alinhada na prévia, com 1, 2 e 3 tipos de inimigo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  // A carta traz dois lobos iguais (REQ-312): fica um.
  await form
    .getByRole('group', { name: 'Inimigos' })
    .getByRole('button', { name: 'Remover', exact: true })
    .last()
    .click()
  await form.getByLabel('Comportamento').selectOption({ label: 'Caçador' })
  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const row = card.getByRole('list', { name: 'Inimigo: Lobo Cinzento' })
  const types = form.getByRole('group', { name: 'Tipos' })

  for (const [extra, total] of [
    [[], 3],
    [['Humanoide'], 4],
    [['Humanoide', 'Morto-vivo'], 5],
  ] as const) {
    for (const label of ['Humanoide', 'Morto-vivo']) {
      await types
        .getByLabel(label)
        .setChecked((extra as readonly string[]).includes(label))
    }
    const icons = row.getByRole('img')
    await expect(icons).toHaveCount(total)
    const boxes = []
    for (let i = 0; i < total; i++)
      boxes.push((await icons.nth(i).boundingBox())!)
    // Mesma largura e mesma base; nenhum encaixe invade o vizinho.
    for (const box of boxes) {
      expect(Math.abs(box.width - boxes[0]!.width)).toBeLessThan(1)
    }
    const lines = new Set(boxes.map((box) => Math.round(box.y)))
    for (const y of lines) {
      const sameLine = boxes
        .filter((box) => Math.round(box.y) === y)
        .sort((a, b) => a.x - b.x)
      sameLine.forEach((box, i) => {
        if (i > 0) {
          const prev = sameLine[i - 1]!
          expect(box.x).toBeGreaterThanOrEqual(prev.x + prev.width - 1)
        }
      })
    }
    // O título mantém uma largura mínima.
    const title = (await card.locator('.ma-title-viewport').boundingBox())!
    expect(title.width).toBeGreaterThan(50)
  }

  const hunter = row.getByRole('img', { name: 'Comportamento: Caçador' })
  const seal = (await hunter.locator('.ma-enemy-icon__seal').boundingBox())!
  const slot = (await hunter.boundingBox())!
  expect(seal.x + seal.width / 2).toBeGreaterThan(slot.x + slot.width / 2)
  expect(seal.y + seal.height / 2).toBeGreaterThan(slot.y + slot.height / 2)
})

test('REQ-255: evento de combate sem coisa boa nem coisa ruim salva e a prévia não mostra os blocos', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento de combate')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  await form.getByLabel('Identificador').fill('passagem')
  await form.getByLabel('Título').fill('Passagem')
  await form
    .getByRole('group', { name: 'Inimigos' })
    .getByRole('button', { name: 'Adicionar' })
    .last()
    .click()
  await form.getByLabel('Nome do inimigo 1').fill('Bandido')
  await form
    .getByRole('group', { name: 'Tipos do inimigo 1' })
    .getByLabel('Humanoide')
    .check()
  await form.getByLabel('Criatura do inimigo 1').fill('Humano')
  await form
    .getByLabel('Categoria do inimigo 1')
    .selectOption({ label: 'Comum' })
  await form.getByLabel('Vida do inimigo 1').fill('5')
  await form
    .getByLabel('Comportamento do inimigo 1')
    .selectOption({ label: 'Caçador' })
  await expect(form.getByLabel('Coisa boa', { exact: true })).toHaveValue('')
  await expect(form.getByLabel('Coisa ruim', { exact: true })).toHaveValue('')
  await expect(save).toBeEnabled()
  const body = page
    .getByLabel('Prévia da carta')
    .getByRole('region', { name: 'Texto da carta' })
  await expect(body).toBeVisible()
  await expect(body.getByRole('group', { name: 'Coisa boa' })).toHaveCount(0)
  await expect(body.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
  await save.click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByRole('status'),
  ).toHaveText('Rascunho salvo.')
})

async function openInfo(page: import('@playwright/test').Page) {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  await page
    .getByRole('complementary', { name: 'Prévia da carta' })
    .getByRole('button', { name: 'Ver informações da carta' })
    .click()
  const info = page.getByRole('dialog', { name: /^Informações:/ })
  await expect(info).toBeVisible()
  // Espera a entrada (animação) e o posicionamento terminarem antes de medir.
  let last = ''
  await expect
    .poll(async () => {
      const box = JSON.stringify(await info.boundingBox())
      const still = box === last
      last = box
      return still
    })
    .toBe(true)
  return info
}

/** Medidas do popover numa única leitura, em px. */
function measure(info: import('@playwright/test').Locator) {
  return info.evaluate((root) => {
    const rect = (el: Element) => el.getBoundingClientRect()
    const title = [...root.querySelectorAll('.game-card-block-title')].find(
      (el) => el.textContent === 'Coisa ruim',
    )!
    const enemy = root.querySelector('section.game-card-block')!
    const modifiers = root.querySelector('ul[aria-label="Modificadores"]')!
    return {
      width: root.offsetWidth,
      height: root.offsetHeight,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      enemyRightOfOutcome: rect(enemy).left >= rect(title).right,
      enemyBelowOutcome: rect(enemy).top >= rect(title).bottom,
      modifierColumns:
        getComputedStyle(modifiers).gridTemplateColumns.split(' ').length,
      overflowX: root.scrollWidth - root.clientWidth,
    }
  })
}

test('REQ-259: popover largo com o evento à esquerda e os inimigos à direita', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  const m = await measure(await openInfo(page))
  // 60rem (o rem do projeto acompanha a tela); mais largo do que alto.
  expect(m.width).toBe(Math.round(60 * m.rem))
  expect(m.width).toBeGreaterThan(m.height)
  expect(m.enemyRightOfOutcome).toBe(true)
  expect(m.modifierColumns).toBe(2)
  expect(m.overflowX).toBe(0)
})

test('REQ-280: no popover, tipo com rótulo, Vigor depois da Vida e comportamento com tooltip', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  const info = await openInfo(page)
  const enemy = info.getByRole('region', { name: 'Lobo Cinzento' }).first()
  await expect(enemy.getByText('Tipo: Fera', { exact: true })).toBeVisible()
  const value = enemy.locator('.term', { hasText: 'Agressivo' })
  await value.hover()
  await expect(page.getByRole('tooltip')).toContainText('menor Defesa')
})

test('REQ-259: com menos de 48rem de espaço o popover volta a uma coluna', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 900 })
  const m = await measure(await openInfo(page))
  expect(m.width).toBeLessThanOrEqual(640 - 16)
  expect(m.enemyRightOfOutcome).toBe(false)
  expect(m.enemyBelowOutcome).toBe(true)
  expect(m.modifierColumns).toBe(2)
  expect(m.overflowX).toBe(0)
})

test('REQ-260: no combate, o modificador do inimigo (ModifierIcon) aparece clareado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const body = page
    .getByLabel('Prévia da carta')
    .getByRole('region', { name: 'Texto da carta' })
  const piercing = body
    .getByRole('list', { name: 'Modificadores: Lobo Cinzento' })
    .getByRole('img', { name: 'Perfuração: 0' })
  await expect(piercing.locator('.modifier-icon__glyph')).toHaveCSS(
    'filter',
    /brightness\(1\.7\)/,
  )
})

test('REQ-261: o subtítulo do inimigo na prévia do combate não mostra tooltip; o ícone de tipo mantém a ajuda', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const subtitle = card.locator('.ma-category-label')
  await expect(subtitle).toBeVisible()
  await expect(subtitle).not.toHaveAttribute('tabindex')
  await subtitle.hover()
  // Provar que nada aparece exige passar o atraso de abertura do tooltip.
  await page.waitForTimeout(600)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await card.getByRole('img', { name: 'Evento de combate' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Encontro de combate com inimigos, recompensas e condições próprias.',
  )
})

for (const size of [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`REQ-262: o último desfecho mostra a borda tracejada de baixo inteira (${size.width}×${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/lab/editor')
    await chooseCollection(page, /Coleção de Teste/)
    await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
    const card = page
      .getByLabel('Prévia da carta')
      .locator('article.ma-card-root')
    const area = card.locator('.ma-event-body .ma-scroll-area')
    const bad = card.getByRole('group', { name: 'Coisa ruim' })
    await expect(bad).toBeVisible()
    // Espera a entrada dos blocos (animação) terminar e rola até o fim.
    await expect
      .poll(() =>
        card
          .locator('.event-face__block')
          .evaluateAll((blocks) =>
            blocks.every(
              (b) =>
                getComputedStyle(b).transform === 'matrix(1, 0, 0, 1, 0, 0)',
            ),
          ),
      )
      .toBe(true)
    await area.evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
    const m = await card.evaluate((root) => {
      const r = (s: string) => root.querySelector(s)!.getBoundingClientRect()
      return {
        bad: r('.event-outcome--bad').bottom,
        area: r('.ma-event-body .ma-scroll-area').bottom,
      }
    })
    expect(m.bad).toBeLessThanOrEqual(m.area)
  })
}
