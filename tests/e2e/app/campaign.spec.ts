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
    const box = await table.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(1280)
  })
})
