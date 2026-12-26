import { expect, test } from '@playwright/test'

const helpersUrl = '/grupo/fixture.party-with-1-helpers'

test('REQ-320: "Sua vez" sobre a partida, sem bloquear, e sai sozinho', async ({
  page,
}) => {
  await page.goto(helpersUrl)
  const pass = page.getByRole('button', { name: 'Encerrar a vez' })
  const overlay = page.getByTestId('turn-overlay')
  await expect(pass).toBeEnabled()
  await expect(overlay).toHaveCount(0)
  await pass.click()
  await expect(overlay).toContainText('Sua vez')
  await expect(overlay).toContainText('Rodada 2')
  expect(
    await overlay.evaluate((el) => getComputedStyle(el).pointerEvents),
  ).toBe('none')
  // Com o overlay na tela, o clique chega ao controle de baixo.
  await page.getByRole('button', { name: 'Menu' }).click({ timeout: 1000 })
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  await expect(overlay).toHaveCount(0, { timeout: 2000 })
})

test('REQ-320: o ajudante aparece no passo de início da vez e o jogador depois', async ({
  page,
}) => {
  await page.goto('/grupo/fixture.party-helper-presentation')
  const overlay = page.getByTestId('turn-overlay')
  await expect(overlay).toContainText('Vez de Ajudante 1')
  await page.getByRole('button', { name: 'Pular apresentação' }).click()
  await expect(overlay).toContainText('Sua vez')
})

test('REQ-320: com movimento reduzido há só o fade, sem deslocamento', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(helpersUrl)
  await page.getByRole('button', { name: 'Encerrar a vez' }).click()
  const card = page.getByTestId('turn-overlay').locator('.turn-overlay__card')
  await expect(card).toBeVisible()
  expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe(
    'none',
  )
})
