import { expect, test } from '@playwright/test'

test('REQ-137 e REQ-349: o descarte abre em carrossel com a última carta no centro, sempre que abre', async ({
  page,
}) => {
  await page.goto('/grupo/party-technique')
  const pile = page.getByRole('button', { name: /^Descarte/ })
  const dialog = page.getByRole('dialog', { name: /^Descarte/ })
  const centered = () =>
    dialog.evaluate((el) => {
      const list = el.querySelector('.discard-viewer__list')!
      const card = list.querySelector('[aria-current]')!
      const a = list.getBoundingClientRect()
      const b = card.getBoundingClientRect()
      return (
        card === list.lastElementChild &&
        Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 2
      )
    })
  await pile.click()
  await expect(dialog).toContainText('6 de 6')
  await expect.poll(centered).toBe(true)
  await dialog.getByRole('button', { name: 'Carta anterior' }).click()
  await expect(dialog).toContainText('5 de 6')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(pile).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toContainText('6 de 6')
  await expect.poll(centered).toBe(true)
})

test('REQ-145: a ficha do ajudante cabe na janela, com o resumo parado e sem ações', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/fixture.party-with-2-helpers')
  await page
    .getByRole('list', { name: 'Membros' })
    .getByRole('button', { name: 'Ajudante 1' })
    .first()
    .click()
  const sheet = page.getByRole('dialog', { name: 'Ajudante 1' })
  await expect(sheet).toBeInViewport({ ratio: 1 })
  const more = sheet.locator('.helper-sheet__more')
  await more.evaluate((el) => el.scrollTo(0, el.scrollHeight))
  await expect(sheet.locator('.helper-sheet__summary')).toBeInViewport({
    ratio: 1,
  })
  await expect(
    sheet.getByRole('button', { name: /Negociar|Equipar|Guardar/ }),
  ).toHaveCount(0)
})
