import { expect, test } from '@playwright/test'

test('REQ-168: botão direito no visualizador amplia a arte da carta sobre a mesa; Esc, clique e botão direito fecham (MSW)', async ({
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

  await card.click()
  const viewerCard = page
    .getByRole('region', { name: 'Visualizador' })
    .getByLabel(`${name}, ampliar com o botão direito`, { exact: true })

  // Botão direito: diálogo do tamanho da mesa, arte inteira dentro dele.
  await viewerCard.click({ button: 'right' })
  const dialog = page.getByRole('dialog', { name: `Carta ampliada: ${name}` })
  await expect(dialog).toBeFocused()
  const viewport = await table.getByTestId('card-table-viewport').boundingBox()
  const box = await dialog.boundingBox()
  expect(box!.width).toBeCloseTo(viewport!.width, 0)
  expect(box!.height).toBeCloseTo(viewport!.height, 0)
  await expect(dialog.locator('img')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(viewerCard).toBeFocused()

  // Teclado: Shift+F10 abre; clique fecha.
  await page.keyboard.press('Shift+F10')
  await expect(dialog).toBeVisible()
  await dialog.click()
  await expect(dialog).toBeHidden()
  await expect(viewerCard).toBeFocused()

  // Botão direito de novo fecha.
  await viewerCard.click({ button: 'right' })
  await dialog.click({ button: 'right' })
  await expect(dialog).toBeHidden()
  await expect(viewerCard).toBeFocused()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
})

test('REQ-173: menu oferece edição e fecha com Esc, clique fora ou botão direito', async ({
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
  const id = await card.getAttribute('data-card-id')
  const menu = page.getByRole('menu')
  const edit = menu.getByRole('menuitem', { name: `Editar carta ${name}` })
  await card.click()
  await card.click({ button: 'right' })
  await expect(edit).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(card).toBeFocused()
  await expect(card).toHaveAttribute('aria-pressed', 'true')

  await page.keyboard.press('Shift+F10')
  await expect(edit).toBeFocused()
  await card.click({ button: 'right' })
  await expect(menu).toBeHidden()
  await expect(card).toBeFocused()

  await card.click({ button: 'right' })
  await expect(edit).toBeFocused()
  await page.getByRole('heading', { name: 'Editor' }).click()
  await expect(menu).toBeHidden()
  await expect(card).toBeFocused()

  await page.keyboard.press('Shift+F10')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(
    `/lab/editor/colecoes/fixture/cartas/${encodeURIComponent(id!)}`,
  )
})

test('REQ-173: roda sobre a mesa rola só o visualizador com carta fixada e Ctrl mantém o zoom', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 560 })
  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByTestId('card-table-viewport')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  const card = table.getByRole('button').first()
  await card.hover()
  const scrollTop = () => viewer.evaluate((node) => node.scrollTop)
  await page.mouse.wheel(0, 180)
  await expect.poll(scrollTop).toBe(0)

  await card.click()
  await expect(card).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.wheel(0, 180)
  await expect.poll(scrollTop).toBeGreaterThan(0)
  expect(await table.evaluate((node) => node.scrollTop)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  const beforeZoom = await scrollTop()
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Control')
  await expect(page.getByRole('button', { name: '110%' })).toBeVisible()
  expect(await scrollTop()).toBe(beforeZoom)
})
