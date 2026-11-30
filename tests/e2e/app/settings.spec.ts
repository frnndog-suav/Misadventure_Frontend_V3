import { expect, test } from '@playwright/test'

test('REQ-130: "Configurações" no menu inicial guarda o lado do inventário e abre por teclado', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  const button = page.getByRole('button', { name: 'Configurações' })
  await button.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Configurações' })
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByRole('radio', { name: 'Inventário à direita' }),
  ).toBeChecked()
  await dialog.getByRole('radio', { name: 'Inventário à esquerda' }).check()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button).toBeFocused()
  await page.reload()
  await page.getByRole('button', { name: 'Configurações' }).click()
  await expect(
    page.getByRole('radio', { name: 'Inventário à esquerda' }),
  ).toBeChecked()
})
