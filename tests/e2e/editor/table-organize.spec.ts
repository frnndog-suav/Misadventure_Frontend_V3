import { expect, test } from '@playwright/test'

test('REQ-172: organiza a mesa, persiste o arranjo e descarta os rótulos ao mover ou filtrar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lab/editor?colecao=fixture')
  const organize = page.getByRole('button', { name: 'Organizar', exact: true })
  const panel = page.getByRole('dialog', { name: 'Organizar a mesa' })
  const viewport = page.getByTestId('card-table-viewport')
  const cards = viewport.locator('.card-table__card')
  const labels = viewport.locator('.card-table__stack-label')
  const readState = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem('misadventures.editor.table.fixture')!),
    )

  await expect(cards).toHaveCount(33)
  const previous = await readState()
  await expect(organize).toBeEnabled()
  await organize.click()
  await expect(organize).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(organize).toBeFocused()

  await organize.click()
  await panel.getByRole('button', { name: 'Grade' }).click()
  await expect(panel).toBeHidden()
  await expect(organize).toBeFocused()
  const grid = await readState()
  expect(grid).not.toEqual(previous)
  expect(grid.pan).toEqual({ x: 0, y: 0 })
  const area = (await viewport.boundingBox())!
  for (const card of await cards.all()) {
    const box = (await card.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width)
    expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height)
  }

  await organize.click()
  await panel.getByRole('button', { name: 'Pilhas por tipo' }).click()
  await expect(labels.first()).toHaveText(/^Zona \(\d+\)$/)
  const stack = await readState()
  expect(stack.positions).not.toEqual(grid.positions)
  const card = cards.last()
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, {
    steps: 3,
  })
  await page.mouse.up()
  await expect(labels).toHaveCount(0)
  expect((await readState()).positions).not.toEqual(stack.positions)

  await organize.click()
  await panel.getByRole('button', { name: 'Pilhas por raridade' }).click()
  await expect(labels.last()).toHaveText(/^Sem raridade \(\d+\)$/)
  const rarity = await readState()
  await page.reload()
  await expect(cards).toHaveCount(33)
  await expect(labels).toHaveCount(0)
  expect(await readState()).toEqual(rarity)

  await organize.click()
  await panel.getByRole('button', { name: 'Pilhas por raridade' }).click()
  await expect(labels.first()).toBeVisible()
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const filters = page.getByRole('dialog', { name: 'Filtros da coleção' })
  await filters.getByRole('radio', { name: 'Equipamento' }).check()
  await expect(labels).toHaveCount(0)
  await expect(cards.first()).toBeVisible()
  await filters.getByRole('radio', { name: 'Missão de zona' }).check()
  await expect(page.getByText('Nenhuma carta neste filtro.')).toBeVisible()
  await expect(cards).toHaveCount(0)
  await expect(organize).toBeDisabled()
})
