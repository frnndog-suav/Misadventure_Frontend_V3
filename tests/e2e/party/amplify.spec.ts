import { expect, test } from '@playwright/test'
import { openEnemy } from './combat'

test('REQ-270 combate agrega as cópias e registra o nome da habilidade', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-amplify')
  const menu = await openEnemy(page)
  const form = menu.getByRole('group', { name: /^Usar Golpe Rúnico/ })
  const units = form.getByLabel('Unidades de Amplificar')
  await expect(units).toHaveValue('0')
  await expect(form.getByText('Máximo: 3')).toBeVisible()
  await expect(units.locator('option')).toHaveCount(3)
  await units.selectOption('2')
  await form.getByLabel(/s1/).check()
  const use = form.getByRole('button', { name: 'Confirmar' })
  await expect(use).toBeDisabled()
  await form.getByLabel(/s2/).check()
  const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
  await use.click()
  expect((await request).postDataJSON().amplify).toEqual({
    units: 2,
    payment: { handCards: ['s1', 's2'] },
  })
  await expect(page.getByText(/Golpe Rúnico amplificada 2×/)).toBeVisible()
})

test('REQ-270 Preparar envia custo automático sem cópias adicionais', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-prepare')
  const form = page.getByRole('group', { name: /Preparar habilidade/ })
  await form.getByLabel('Unidades de Amplificar').selectOption('1')
  await expect(form.getByText('Pague 1 ouro', { exact: true })).toBeVisible()
  for (const input of await form.getByRole('spinbutton').all())
    await input.fill('1')
  await form.getByLabel(/h1/).check()
  await form.getByLabel(/weapon/).check()
  const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
  await form.getByRole('button', { name: 'Usar habilidade' }).click()
  const body = (await request).postDataJSON()
  expect(body).toMatchObject({
    type: 'prepare',
    operation: 'useAbility',
    payment: { handCards: ['h1'] },
  })
  expect(body.amplify).toEqual({ units: 1 })
  await expect(page.getByText('Habilidade usada.')).toBeVisible()
})
