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

test('REQ-176: roda no fundo muda o zoom e roda na carta troca e rola o visualizador', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 560 })
  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByTestId('card-table-viewport')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  const first = table.getByRole('button').first()
  const second = table.getByRole('button').nth(1)
  await first.click()
  const firstId = (await first.getAttribute('data-card-id'))!
  const secondId = (await second.getAttribute('data-card-id'))!
  const firstBox = (await first.boundingBox())!
  const scrollTop = () => viewer.evaluate((node) => node.scrollTop)
  const pageScroll = await page.evaluate(() => window.scrollY)
  await page.mouse.move(firstBox.x + firstBox.width + 4, firstBox.y + 12)
  await page.mouse.wheel(0, 100)
  await expect(page.getByRole('button', { name: '90%' })).toBeVisible()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await expect(viewer.locator('code')).toHaveText(firstId)
  await expect.poll(scrollTop).toBe(0)

  // A primeira roda na segunda carta funciona mesmo sem um movimento anterior.
  await second.dispatchEvent('wheel', { deltaY: 180, cancelable: true })
  await expect(viewer.locator('code')).toHaveText(secondId)
  await expect.poll(scrollTop).toBeGreaterThan(0)
  await expect(viewer.getByRole('link', { name: 'Editar carta' })).toHaveCount(
    0,
  )
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await viewer.evaluate((node) => {
    node.scrollTop = 0
  })
  await second.hover()
  await page.mouse.wheel(0, 180)
  await expect.poll(scrollTop).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: '90%' })).toBeVisible()
  expect(await table.evaluate((node) => node.scrollTop)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll)
})

test('REQ-197: "Visualizar arte" mostra só a arte sobre a mesa; Esc e clique fecham e devolvem o foco (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  const card = table
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button', { name: /· Atributo ·/ })
    .first()
  await expect(card).toBeVisible()
  const name = (await card.getAttribute('aria-label'))!.split(' · ')[0]
  const dialog = page.getByRole('dialog', { name: `Carta ampliada: ${name}` })

  await card.click({ button: 'right' })
  const menu = page.getByRole('menu')
  await expect(
    menu.getByRole('menuitem', { name: `Editar carta ${name}` }),
  ).toBeFocused()
  await menu.getByRole('menuitem', { name: 'Visualizar arte' }).click()
  await expect(menu).toBeHidden()
  await expect(dialog).toBeFocused()
  const viewport = await table.getByTestId('card-table-viewport').boundingBox()
  const box = await dialog.boundingBox()
  expect(box!.width).toBeCloseTo(viewport!.width, 0)
  expect(box!.height).toBeCloseTo(viewport!.height, 0)
  // Só a arte: sem moldura, ícone nem lista de atributos.
  await expect(dialog.locator('img')).toHaveCount(1)
  await expect(
    dialog.locator('.ma-card-root, .attribute-card-icon'),
  ).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(card).toBeFocused()

  await card.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Visualizar arte' }).click()
  await dialog.click()
  await expect(dialog).toBeHidden()
  await expect(card).toBeFocused()
})

test('REQ-197: o visualizador mostra o nome da carta de atributo e o tipo abaixo da arte (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const card = page
    .getByRole('region', { name: 'Mesa de cartas' })
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button', { name: /· Atributo ·/ })
    .first()
  await card.click()
  const name = (await card.getAttribute('aria-label'))!.split(' · ')[0]!
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  const framed = viewer.getByLabel(`${name}, ampliar com o botão direito`)
  const label = await framed.getByRole('article').getAttribute('aria-label')
  expect(label!.startsWith(`${name}. `)).toBe(true)
  expect(label).toMatch(/\. Atributo (básico|sinérgico|aprimorado)$/)
})

test('REQ-222: o menu de contexto da mesa mostra as ações em coluna (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const card = page
    .getByRole('region', { name: 'Mesa de cartas' })
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button')
    .first()
  await expect(card).toBeVisible()
  await card.click({ button: 'right' })
  const items = page.getByRole('menu').getByRole('menuitem')
  await expect(items).toHaveCount(2)
  const first = (await items.nth(0).boundingBox())!
  const second = (await items.nth(1).boundingBox())!
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1)
  expect(Math.abs(second.x - first.x)).toBeLessThan(2)
})
