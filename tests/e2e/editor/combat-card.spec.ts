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
