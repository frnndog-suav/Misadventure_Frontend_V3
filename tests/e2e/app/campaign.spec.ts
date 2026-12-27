import { expect, test } from '@playwright/test'

test('REQ-316 e REQ-317: "Campanha" abre a tela com os jogos, "Novo jogo" e "Voltar"', async ({
  page,
}) => {
  await page.goto('/jogar')
  await page.getByRole('button', { name: 'Campanha' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Campanha' }),
  ).toBeVisible()
  const games = page.getByRole('region', { name: 'Continuar um jogo' })
  await expect(
    games.getByRole('row').filter({ hasText: 'Os Teimosos' }),
  ).toContainText('menos de 1 min')

  await page.getByRole('link', { name: 'Novo jogo' }).click()
  await expect(page).toHaveURL(/\/novo$/)
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\/jogar\/campanha$/)
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\/jogar$/)
})

test.describe('REQ-317: 1280×720', () => {
  test.use({ viewport: { width: 1280, height: 720 } })

  test('REQ-317: as dez colunas cabem sem rolagem horizontal', async ({
    page,
  }) => {
    await page.goto('/jogar/campanha')
    const table = page.getByRole('table')
    await expect(table.getByRole('columnheader')).toHaveCount(10)
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
      .toBeLessThanOrEqual(720)
    const box = await table.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(1280)
  })
})

test('REQ-323: fundo, altura e ordem global com filtro', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/jogar/campanha?q=ordem')
  const rows = page.locator('tbody tr')
  await expect(rows.first()).toBeVisible()
  await expect(page.locator('main')).toHaveClass(/game-background/)
  await expect(rows).toHaveCount(2)
  await expect(page.getByText('1–2 de 5')).toBeVisible()
  const count = await rows.count()
  await page.getByRole('button', { name: 'Próxima' }).click()
  const round = page.getByRole('button', { name: 'Rodada' })
  await round.click()
  await expect(rows.first()).toContainText('Ordem 3')
  await round.click()
  await expect(rows.first()).toContainText('Ordem 2')
  await expect(page).toHaveURL(/q=ordem&sort=round$/)
  for (const height of [720, 900, 1080]) {
    await page.setViewportSize({ width: 1280, height })
    if (height === 1080)
      await expect.poll(() => rows.count()).toBeGreaterThan(count)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
      .toBeLessThanOrEqual(height)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(rows).toHaveCount(2)
  await expect(page.getByText('1–2 de 5')).toBeVisible()
})
