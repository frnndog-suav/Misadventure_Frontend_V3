import { expect, test, type Locator, type Page } from '@playwright/test'
import { attackEnemy, skipCombat } from './combat'

async function startBossCombat(page: Page) {
  await page.goto('/grupo/party-chefe-final')
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
  await expect(page.getByRole('dialog').last()).toBeVisible()
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  return page.getByRole('region', { name: /^Chefe final ·/ })
}

for (const size of [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`REQ-253: o painel mostra a carta do encontro sem desfechos, à esquerda da ordem de combate (REQ-311) (${size.width}×${size.height})`, async ({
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
    expect(orderBox!.x).toBeGreaterThanOrEqual(cardBox!.x + cardBox!.width)
  })
}

test('REQ-253: chefe final — o relatório continua sem carta (a carta do resultado é a Dimensão)', async ({
  page,
}) => {
  await startBossCombat(page)
  await skipCombat(page)
  await attackEnemy(page)
  await skipCombat(page)
  await expect(
    page.getByText('Vitória · inimigos derrotados · Pico +15', { exact: true }),
  ).toBeVisible()
  const report = page.getByRole('region', { name: 'Relatório de combate' })
  await expect(
    report.getByRole('region', { name: 'Texto da carta' }),
  ).toHaveCount(0)
})

test('REQ-338: o nome do inimigo tem linha própria, e a partida oculta o resto, também no detalhe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-combat-active')
  const card = page.locator('.combat-stage .detail-card')
  const check = async (scope: Locator) => {
    await expect(scope.locator('.combat-enemy__title-viewport')).toBeVisible()
    await expect(scope.locator('.ma-enemy-row')).toBeVisible()
    // As duas medidas vêm do mesmo quadro: a carta se move ao entrar.
    const gap = await scope.evaluate(
      (node) =>
        node.querySelector('.ma-enemy-row')!.getBoundingClientRect().top -
        node
          .querySelector('.combat-enemy__title-viewport')!
          .getBoundingClientRect().bottom,
    )
    expect(gap).toBeGreaterThanOrEqual(-1)
    await expect(
      scope.getByText('Outras informações deste inimigo estão ocultas.'),
    ).toHaveCount(1)
    await expect(
      scope.getByRole('list', { name: /^Modificadores/ }),
    ).toHaveCount(0)
  }
  await check(card)
  await card.click({ button: 'right' })
  const detail = page.getByRole('dialog', { name: /^Detalhe:/ })
  await check(detail)
  await detail.getByRole('button', { name: 'Ver informações da carta' }).click()
  const info = page.getByRole('dialog', { name: /^Informações:/ })
  await expect(
    info.getByText('Outras informações deste inimigo estão ocultas.').first(),
  ).toBeVisible()
  await expect(info.getByText('Modificadores')).toHaveCount(0)
})

test('REQ-256: no painel de combate, os encaixes dos ícones têm a mesma largura e não se sobrepõem', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const combat = await startBossCombat(page)
  const row = combat.getByRole('list', { name: /^Inimigo:/ }).first()
  const icons = row.getByRole('img')
  await expect(icons.first()).toBeVisible()
  const total = await icons.count()
  expect(total).toBeGreaterThan(1)
  const boxes = []
  for (let i = 0; i < total; i++)
    boxes.push((await icons.nth(i).boundingBox())!)
  for (const [i, box] of boxes.entries()) {
    expect(Math.abs(box.width - boxes[0]!.width)).toBeLessThan(1)
    if (i > 0 && Math.abs(box.y - boxes[i - 1]!.y) < 2) {
      const prev = boxes[i - 1]!
      expect(box.x).toBeGreaterThanOrEqual(prev.x + prev.width - 1)
    }
  }
})

async function endCombatTurn(page: Page, partyId: string) {
  await page.goto(`/grupo/${partyId}`)
  await page.getByRole('button', { name: 'Encerrar turno' }).click()
  await skipCombat(page)
  const report = page.getByRole('region', { name: 'Relatório de combate' })
  await expect(report).toBeVisible()
  return report
}

test('REQ-255: derrota numa carta com coisa ruim — o relatório mostra o bloco (controle)', async ({
  page,
}) => {
  const report = await endCombatTurn(page, 'party-combat-active')
  const card = report.getByRole('region', { name: 'Texto da carta' })
  await expect(card.getByRole('group', { name: 'Coisa ruim' })).toBeVisible()
})

test('REQ-255: derrota numa carta sem coisa ruim — o relatório mostra a carta sem bloco de desfecho', async ({
  page,
}) => {
  const report = await endCombatTurn(page, 'party-combat-no-bad')
  const card = report.getByRole('region', { name: 'Texto da carta' })
  await expect(card).toBeVisible()
  await expect(card.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
  await expect(card.getByRole('group', { name: 'Coisa boa' })).toHaveCount(0)
})
