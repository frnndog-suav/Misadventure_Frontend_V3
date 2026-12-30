import { expect, test } from '@playwright/test'

test('REQ-316 e REQ-317: "Campanha" abre a tela com os jogos, "Novo jogo" e "Voltar"', async ({
  page,
}) => {
  await page.goto('/jogar')
  await page.getByRole('button', { name: 'Campanha' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Campanha' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Continuar jogo' }).click()
  const games = page.getByRole('region', { name: 'Continuar um jogo' })
  await expect(
    games.getByRole('row').filter({ hasText: 'Os Teimosos' }),
  ).toContainText('menos de 1 min')
  await page.keyboard.press('Escape')
  await expect(games).toHaveCount(0)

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
    await page.getByRole('button', { name: 'Continuar jogo' }).click()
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

test('REQ-323: fundo, altura, ordem global com filtro e uma página por abertura', async ({
  page,
}) => {
  const sizes: (string | null)[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.endsWith('/parties') && url.searchParams.has('q'))
      sizes.push(url.searchParams.get('pageSize'))
  })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/jogar/campanha?q=ordem')
  await expect(page.locator('main')).toHaveClass(/game-background/)
  const rows = page.locator('tbody tr')
  await expect(rows.first()).toBeVisible()
  const count = await rows.count()
  // T-425: nenhuma página de tamanho provisório.
  expect(new Set(sizes)).toEqual(new Set([String(count)]))
  await expect(page.getByText(`1–${count} de 5`)).toBeVisible()

  await page.getByRole('button', { name: 'Próxima' }).click()
  const round = page.getByRole('button', { name: 'Rodada' })
  await round.click()
  await expect(rows.first()).toContainText('Ordem 3')
  await round.click()
  await expect(rows.first()).toContainText('Ordem 2')
  await expect(page).toHaveURL(/q=ordem&sort=round$/)

  const list = page.locator('.saves__rows')
  for (const height of [720, 900, 1080]) {
    await page.setViewportSize({ width: 1280, height })
    if (height === 1080)
      await expect.poll(() => rows.count()).toBeGreaterThan(count)
    await expect
      .poll(() => list.evaluate((el) => el.scrollHeight - el.clientHeight))
      .toBeLessThanOrEqual(0)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(rows).toHaveCount(count)
})
