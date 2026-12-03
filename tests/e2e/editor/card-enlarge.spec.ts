import { expect, test } from '@playwright/test'

test('REQ-168: botão direito amplia a arte da carta sobre a mesa; Esc, clique e botão direito fecham (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  const card = table
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button')
    .first()
  await expect(card).toBeVisible()
  const name = (await card.getAttribute('aria-label'))!.split(' · ')[0]

  // Botão direito: diálogo do tamanho da mesa, arte inteira dentro dele.
  await card.click({ button: 'right' })
  const dialog = page.getByRole('dialog', { name: `Carta ampliada: ${name}` })
  await expect(dialog).toBeFocused()
  const viewport = await table.getByTestId('card-table-viewport').boundingBox()
  const box = await dialog.boundingBox()
  expect(box!.width).toBeCloseTo(viewport!.width, 0)
  expect(box!.height).toBeCloseTo(viewport!.height, 0)
  await expect(dialog.locator('img')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(card).toBeFocused()

  // Teclado: Shift+F10 abre; clique fecha.
  await page.keyboard.press('Shift+F10')
  await expect(dialog).toBeVisible()
  await dialog.click()
  await expect(dialog).toBeHidden()
  await expect(card).toBeFocused()

  // Botão direito de novo fecha.
  await card.click({ button: 'right' })
  await dialog.click({ button: 'right' })
  await expect(dialog).toBeHidden()
})
