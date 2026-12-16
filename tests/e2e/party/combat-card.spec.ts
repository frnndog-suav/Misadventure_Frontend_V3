import { expect, test, type Page } from '@playwright/test'

async function startBossCombat(page: Page) {
  await page.goto('/grupo/party-chefe-final')
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
  await expect(page.getByRole('dialog').last()).toBeVisible()
  await page.getByRole('button', { name: 'Concluir dimensão (1 PA)' }).click()
  return page.getByRole('region', { name: /^Chefe final ·/ })
}

for (const size of [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`REQ-253: o painel mostra a carta do encontro sem desfechos, antes da ordem de combate (${size.width}×${size.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    const combat = await startBossCombat(page)
    const card = combat.getByRole('region', { name: 'Texto da carta' })
    await expect(card).toBeVisible()
    await expect(card.getByRole('group', { name: 'Coisa boa' })).toHaveCount(0)
    await expect(card.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
    const cardBox = await card.boundingBox()
    const orderBox = await combat
      .getByRole('list', { name: 'Ordem de combate' })
      .boundingBox()
    expect(orderBox!.y).toBeGreaterThan(cardBox!.y)
  })
}

test('REQ-253: chefe final — o relatório continua sem carta (a carta do resultado é a Dimensão)', async ({
  page,
}) => {
  const combat = await startBossCombat(page)
  await combat.getByRole('button', { name: /^Atacar / }).click()
  await expect(
    page.getByText('Vitória · inimigos derrotados · Pico +15', { exact: true }),
  ).toBeVisible()
  const report = page.getByRole('region', { name: 'Relatório de combate' })
  await expect(
    report.getByRole('region', { name: 'Texto da carta' }),
  ).toHaveCount(0)
})
