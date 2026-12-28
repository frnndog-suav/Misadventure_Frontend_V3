import { expect, type Page } from '@playwright/test'

/** REQ-341: leva a apresentação do combate direto ao estado recebido. */
export async function skipCombat(page: Page) {
  await page.getByRole('button', { name: 'Pular', exact: true }).click()
}

/** REQ-340: abre o menu do primeiro inimigo. */
export async function openEnemy(page: Page) {
  await page
    .getByRole('list', { name: 'Inimigos' })
    .getByRole('button', { disabled: false })
    .first()
    .click()
  const menu = page.locator('.combat-menu')
  await expect(menu).toBeVisible()
  return menu
}

/** REQ-340: "Atacar" no menu do primeiro inimigo. */
export async function attackEnemy(page: Page) {
  const menu = await openEnemy(page)
  await menu.getByRole('button', { name: 'Atacar', exact: true }).click()
}
