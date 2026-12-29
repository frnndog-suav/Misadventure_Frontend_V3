import { expect, test, type Page } from '@playwright/test'
import { openSheetFromGroup } from './sheet'

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(page: Page) {
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
  const here = page.getByRole('dialog').last()
  await expect(here).toBeVisible()
  return here
}

/** Abre a "Pasta TCG" numa divisória e escolhe a carta (REQ-310). */
async function chooseCard(page: Page, divider: string, card: string) {
  await page.getByRole('button', { name: 'Pasta TCG' }).click()
  const binder = page.getByRole('dialog', { name: 'Pasta TCG' })
  await binder
    .getByRole('button', { name: new RegExp(`^${divider} \\(`) })
    .click()
  await binder.getByRole('button', { name: card, exact: true }).first().click()
  return binder
}

test('REQ-84: a seção do membro mostra a montaria com o inventário extra e a pasta extra', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  // REQ-146: montaria e inventário extra no "Inventário"; pasta extra na "Pasta TCG".
  await page.getByRole('button', { name: 'Inventário', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Montaria: Pônei de Guerra' }),
  ).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Inventário extra (1 de 4 slots)' }),
  ).toContainText('2× Poção de Cura')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Pasta TCG' }).click()
  const binder = page.getByRole('dialog', { name: 'Pasta TCG' })
  await binder.getByRole('button', { name: 'Pasta extra (1 de 10)' }).click()
  await expect(
    binder
      .getByRole('group', { name: 'Força' })
      .or(binder.getByRole('button', { name: 'Força', exact: true })),
  ).toHaveCount(1)
})

test('REQ-85: "Levar" da pasta envia transferMount e mostra o status devolvido', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  // REQ-146: a pasta do host fica no modal "Pasta TCG".
  const folder = await chooseCard(page, 'Pasta', 'Força')
  await folder.getByLabel('Quantidade de Força').fill('2')
  const request = page.waitForRequest((request) =>
    request.url().endsWith('/actions'),
  )
  await folder
    .getByRole('button', { name: 'Levar Força para a montaria' })
    .click()
  expect((await request).postDataJSON()).toEqual({
    type: 'prepare',
    operation: 'transferMount',
    direction: 'toMount',
    space: 'tcgFolder',
    cardId: 'fixture.strength-basic',
    quantity: 2,
  })
  await expect(page.getByRole('status').first()).toHaveText(
    'Levou 2× Força para a montaria.',
  )
  await folder.getByRole('button', { name: 'Pasta extra (2 de 10)' }).click()
  await expect(
    folder.getByRole('button', { name: 'Força', exact: true }),
  ).toHaveCount(2)
})

test('REQ-85: quantidade inválida não envia nada; recusa do backend mostra a message e o motivo', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  // REQ-146: a pasta do host fica no modal "Pasta TCG".
  const folder = await chooseCard(page, 'Pasta', 'Força')
  const field = folder.getByLabel('Quantidade de Força')
  let sent = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/actions')) sent += 1
  })
  await field.fill('0')
  await folder
    .getByRole('button', { name: 'Levar Força para a montaria' })
    .click()
  await expect(
    page.getByText('Use um número inteiro a partir de 1.'),
  ).toBeVisible()
  expect(sent).toBe(0)
  // O MSW recusa `fromMount` no inventário com `inventoryFull`.
  // REQ-146: o inventário extra fica no modal "Inventário".
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Inventário', exact: true }).click()
  await page
    .getByRole('button', { name: 'Trazer Poção de Cura da montaria' })
    .click()
  await expect(page.getByRole('status').first()).toContainText(
    'Não há espaço no inventário.',
  )
})

test('REQ-86: "passando por" envia viaZoneId e move o grupo para a zona a 2 travessias', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  const map = page.getByRole('region', { name: 'Mapa' })
  // A recompensa pendente ocupa o alto do palco (REQ-304): a zona pode estar
  // fora da câmera, então a escolha é pelo teclado.
  await map.getByRole('button', { name: /^Porto Cinzento/ }).press('Enter')
  await expect(
    page.getByRole('button', {
      name: 'Movimentar para Porto Cinzento',
      exact: true,
    }),
  ).toHaveCount(0)
  const request = page.waitForRequest((request) =>
    request.url().endsWith('/actions'),
  )
  await page
    .getByRole('button', {
      name: 'Movimentar para Porto Cinzento passando por Curva de Pedra',
      exact: true,
    })
    .click()
  expect((await request).postDataJSON()).toEqual({
    type: 'move',
    zoneId: 'fixture.gray-harbor',
    viaZoneId: 'fixture.stone-bend',
  })
  await expect(
    map.getByRole('button', { name: /^Porto Cinzento.*está aqui/ }),
  ).toBeVisible()
})

test('REQ-87: "Comprar" no Estábulo envia buyMount e mostra o resultado', async ({
  page,
}) => {
  await page.goto('/grupo/party-estabulo')
  await openHere(page)
  await page.getByRole('button', { name: 'Ir ao Mercado', exact: true }).click()
  const market = page.getByRole('region', { name: 'Mercado' })
  await market.getByRole('tab', { name: 'Estábulo' }).click()
  await expect(market.getByRole('list', { name: 'Estábulo' })).toContainText(
    'Cavalo de Arado — 322 de ouro',
  )
  await market.getByRole('button', { name: 'Comprar Cavalo de Arado' }).click()
  const request = page.waitForRequest((request) =>
    request.url().endsWith('/actions'),
  )
  await market
    .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
    .click()
  expect((await request).postDataJSON()).toEqual({
    type: 'visitMarket',
    operations: [{ operation: 'buyMount', cardId: 'fixture.plow-horse' }],
  })
  await expect(
    page.getByRole('list', { name: 'Resultado do mercado' }),
  ).toContainText('Comprou a montaria Cavalo de Arado por 322 de ouro')
})

test('REQ-88: descarte do inventário extra mantém a recompensa e mostra o destino', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  const reward = page.getByRole('region', { name: 'Recompensa pendente' })
  await expect(reward).toContainText(
    '1× Minério de Ferro para o inventário extra.',
  )
  await reward.getByRole('button', { name: 'Manter' }).click()
  await expect(page.getByRole('status').first()).toContainText(
    'Esta ação não é permitida agora.',
  )
  await reward
    .getByLabel('Descartar Poção de Cura (Inventário extra)')
    .selectOption('1')
  await reward.getByRole('button', { name: 'Manter' }).click()
  await expect(
    page.getByText('Minério de Ferro foi para o inventário extra.'),
  ).toBeVisible()
})

test('REQ-89: efeito e habilidade da montaria no Preparar', async ({
  page,
}) => {
  await page.goto('/grupo/party-montaria')
  // REQ-145: a seção do membro fica na ficha.
  await openSheetFromGroup(page, 'Lia')
  const effects = page.getByRole('region', { name: 'Ativar efeitos' })
  await expect(effects).toContainText('Montaria · Pônei de Guerra')
  await expect(
    effects.getByRole('button', {
      name: 'Ativar Pônei de Guerra — efeito 1',
    }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  const request = page.waitForRequest((request) =>
    request.url().endsWith('/actions'),
  )
  await page
    .getByRole('group', { name: /Preparar habilidade · Trote/ })
    .getByRole('button', { name: 'Usar habilidade' })
    .click()
  expect((await request).postDataJSON()).toEqual({
    type: 'prepare',
    operation: 'useAbility',
    mountAbility: true,
    abilityId: 'pony-trot',
  })
})
