import { expect, test, type Page } from '@playwright/test'
import { skipCombat } from './combat'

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

const sizes = [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]

async function noHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
}

for (const size of sizes) {
  test(`REQ-134: lados lado a lado, detalhe por carta e recusa preservando a oferta em ${size.width}×${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/grupo/fixture.trade-capacity')
    const here = await openHere(page)
    await page.getByRole('button', { name: 'Negociar', exact: true }).click()
    // O popover da zona continua aberto e pode cobrir o editor (REQ-139).
    await here.getByRole('button', { name: 'Fechar' }).click()
    await page.getByLabel('Destinatário').selectOption({ index: 1 })
    const offered = page.getByRole('group', { name: 'Você oferece' })
    const requested = page.getByRole('group', { name: 'Você pede' })
    const [a, b] = [await offered.boundingBox(), await requested.boundingBox()]
    expect(a && b && Math.abs(a.y - b.y) < 1 && a.x < b.x).toBe(true)
    await noHorizontalScroll(page)

    const sword = requested.locator('.trade-item', { hasText: 'Espada Curta' })
    await sword.first().focus()
    await page.keyboard.press('Shift+F10')
    const dialog = page.getByRole('dialog', { name: 'Detalhe: Espada Curta' })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(sword.first()).toBeFocused()

    await offered.getByRole('spinbutton', { name: /Ouro/ }).fill('5')
    await page.getByRole('button', { name: 'Revisar oferta' }).click()
    await page.getByRole('button', { name: 'Confirmar oferta' }).click()
    await expect(page.getByRole('status')).toHaveText(
      'Ajudante 1: a bolsa não comporta o ouro.',
    )
    await expect(
      page.getByRole('heading', { name: 'Revisão da oferta' }),
    ).toBeVisible()
    await expect(offered).toContainText('5 × Ouro')
    await expect(
      page.getByRole('button', { name: 'Confirmar oferta' }),
    ).toBeEnabled()
  })
}

test('REQ-134: aceite e recusa têm marcadores distintos', async ({ page }) => {
  for (const [scenario, mark] of [
    ['accept', '✓ '],
    ['decline', '✕ '],
  ] as const) {
    await page.goto('/grupo/fixture.trade-' + scenario)
    const here = await openHere(page)
    await page.getByRole('button', { name: 'Negociar', exact: true }).click()
    await here.getByRole('button', { name: 'Fechar' }).click()
    await page.getByLabel('Destinatário').selectOption({ index: 1 })
    await page
      .getByRole('group', { name: 'Você oferece' })
      .getByRole('spinbutton', { name: /Ouro/ })
      .fill('1')
    await page.getByRole('button', { name: 'Revisar oferta' }).click()
    await page.getByRole('button', { name: 'Confirmar oferta' }).click()
    const status = page.getByText(/^Oferta (aceita|recusada) por/)
    await expect(status).toBeVisible()
    expect(
      await status.evaluate(
        (element) => getComputedStyle(element, '::before').content,
      ),
    ).toBe(`"${mark}"`)
  }
})

for (const size of sizes) {
  test(`REQ-133: inimigos e combatente da vez em destaque em ${size.width}×${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await page.goto('/grupo/fixture.group-combat-invite')
    const invite = page.getByRole('group', { name: 'Convite para combate' })
    await expect(invite).toBeVisible()
    await invite.getByRole('button', { name: 'Aceitar convite' }).click()
    await skipCombat(page)
    const participants = page.getByRole('group', { name: 'Participantes' })
    await expect(participants).toBeVisible()
    const enemy = participants.locator('li[data-side="enemy"]').first()
    await expect(enemy).toBeVisible()
    const orb = (side: string) =>
      participants
        .locator(`li[data-side="${side}"] .fighter__orb`)
        .first()
        .evaluate((e) => getComputedStyle(e).backgroundImage)
    expect(await orb('enemy')).not.toBe(await orb('ally'))
    await expect(participants.locator('li[aria-current="true"]')).toHaveCount(1)
    await noHorizontalScroll(page)
  })
}
