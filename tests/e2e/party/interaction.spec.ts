import { expect, test } from '@playwright/test'

test('REQ-296: zona com ação tem o contorno e o mini menu do inventário ativa o efeito', async ({
  page,
}) => {
  await page.goto('/grupo/party-com-efeitos')
  const panelButton = page.getByRole('button', {
    name: 'Inventário',
    exact: true,
  })
  await panelButton.click()
  const panel = page.getByRole('dialog', { name: 'Inventário' })
  const tonic = panel.getByRole('listitem', {
    name: '1× Tônico de Força, tem ação',
  })
  await expect(tonic).toHaveAttribute('data-interaction', '')
  await tonic.click()
  const menu = page.getByRole('dialog', { name: 'Tônico de Força' })
  const request = page.waitForRequest((r) => r.url().endsWith('/actions'))
  await menu.getByRole('button', { name: 'Ativar efeito 1' }).click()
  await menu.getByRole('button', { name: 'Não' }).click()
  await menu.getByRole('button', { name: 'Ativar efeito 1' }).click()
  await menu.getByRole('button', { name: 'Sim' }).click()
  expect((await request).postDataJSON()).toEqual({
    type: 'prepare',
    operation: 'activate',
    cardId: 'fixture.strength-tonic',
    effectIndex: 0,
  })
  await expect(menu).toHaveCount(0)
  await expect(page.getByRole('status').first()).toHaveText('Efeito ativado.')
})

test('REQ-329 e REQ-297: a carta Aprimorada da mão tem o contorno e o mini menu ativa o efeito', async ({
  page,
}) => {
  await page.goto('/grupo/party-mao-ativavel')
  const hand = page.getByRole('region', { name: /^Mão/ })
  const card = hand.getByRole('group', { name: 'Força Aprimorada, tem ação' })
  await expect(card).toHaveAttribute('data-interaction', '')
  await expect(hand.locator('[data-interaction]')).toHaveCount(1)
  await card.click()
  const menu = page.getByRole('dialog', { name: 'Força Aprimorada' })
  const request = page.waitForRequest((r) => r.url().endsWith('/actions'))
  await menu.getByRole('button', { name: 'Ativar efeito 1' }).click()
  await menu.getByRole('button', { name: 'Não' }).click()
  await menu.getByRole('button', { name: 'Ativar efeito 1' }).click()
  await menu.getByRole('button', { name: 'Sim' }).click()
  expect((await request).postDataJSON()).toEqual({
    type: 'prepare',
    operation: 'activate',
    cardId: 'fixture.strength-enhanced',
    effectIndex: 0,
  })
  await expect(menu).toHaveCount(0)
  await expect(page.getByRole('status').first()).toHaveText('Efeito ativado.')
  await expect(hand.locator('[data-interaction]')).toHaveCount(0)
})

test('REQ-296: no mapa, só as zonas com ação têm ", tem ação"', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  const map = page.getByRole('region', { name: 'Mapa' })
  await expect(
    map.getByRole('button', { name: /^Curva de Pedra.*, tem ação$/ }),
  ).toHaveAttribute('data-interaction', '')
  await expect(map.locator('[data-interaction]')).toHaveCount(3)
})
