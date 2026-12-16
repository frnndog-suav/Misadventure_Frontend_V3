import { expect, test } from '@playwright/test'
import { chooseCollection, openCard } from './helpers'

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
    const enemy = body.getByRole('group', { name: '2× Lobo Cinzento' })
    await expect(enemy).toBeVisible()
    const grid = enemy.getByRole('list', {
      name: 'Modificadores: Lobo Cinzento',
    })
    await expect(grid.getByRole('listitem')).toHaveCount(7)
    await expect(grid.getByRole('img', { name: 'Perfuração: 0' })).toBeVisible()
    // Duas colunas: Ataque e Defesa na mesma linha.
    const attack = await grid.getByRole('listitem').nth(0).boundingBox()
    const defense = await grid.getByRole('listitem').nth(1).boundingBox()
    expect(Math.abs(attack!.y - defense!.y)).toBeLessThan(2)
    expect(defense!.x).toBeGreaterThan(attack!.x)
    await expect(body.getByRole('group', { name: 'Coisa boa' })).toBeVisible()
    await body
      .getByRole('group', { name: 'Coisa ruim' })
      .scrollIntoViewIfNeeded()
    await expect(body.getByRole('group', { name: 'Coisa ruim' })).toBeVisible()
  })
}

test('REQ-252: ícones do inimigo no cabeçalho, à direita do título, com tooltip', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const card = page
    .getByLabel('Prévia da carta')
    .locator('article.ma-card-root')
  const row = card.getByRole('list', { name: 'Inimigo: Lobo Cinzento' })
  await expect(row.getByRole('img')).toHaveCount(3)
  const health = row.getByRole('img', { name: 'Vida 6' })
  await expect(health).toHaveText(/6/)
  const title = await card.locator('.ma-title-viewport').boundingBox()
  const box = await row.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(title!.x + title!.width - 1)
  await row.getByRole('img', { name: 'Agressivo' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Agressivo')
})

test('REQ-254: carrossel de inimigos na prévia — setas, volta infinita, teclado e Vigor alinhado', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form
    .getByRole('group', { name: 'Inimigos' })
    .getByRole('button', { name: 'Adicionar' })
    .last()
    .click()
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
  // Vigor no mesmo encaixe dos modificadores (2ª coluna, como Defesa).
  const grid = enemy.getByRole('list', {
    name: 'Modificadores: Bruxa do Mangue',
  })
  const defenseIcon = (await grid
    .getByRole('img', { name: /^Defesa/ })
    .boundingBox())!
  const vigorIcon = (await grid
    .getByRole('img', { name: 'Vigor' })
    .boundingBox())!
  expect(Math.abs(vigorIcon.width - defenseIcon.width)).toBeLessThan(1)
  expect(Math.abs(vigorIcon.height - defenseIcon.height)).toBeLessThan(1)
  expect(Math.abs(vigorIcon.x - defenseIcon.x)).toBeLessThan(1)
  const vigorRow = (await grid
    .getByRole('listitem')
    .filter({ hasText: 'Vigor' })
    .boundingBox())!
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
