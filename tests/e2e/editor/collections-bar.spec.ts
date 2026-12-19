import { expect, test } from '@playwright/test'

test('REQ-165 e REQ-171: busca pelo teclado e comandos da mesa (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const bar = page.getByRole('toolbar', { name: 'Ações da coleção' })
  await expect(bar.getByRole('button', { name: 'Filtros' })).toBeDisabled()
  await expect(bar.getByRole('button', { name: 'Nova carta' })).toBeDisabled()
  await expect(bar.getByRole('button', { name: 'Organizar' })).toBeDisabled()

  const picker = bar.getByRole('combobox', { name: 'Coleção' })
  await picker.fill('xyz')
  await expect(page.getByText('Nenhuma coleção encontrada.')).toBeVisible()
  await picker.fill('COLECAO')
  await expect(
    page.getByRole('option', {
      name: /^Coleção de Teste · \d+ publicadas · \d+ rascunhos fixture$/,
    }),
  ).toBeVisible()
  await picker.press('Enter')
  await expect(page).toHaveURL(/\?colecao=fixture$/)
  await expect(picker).toHaveValue('Coleção de Teste')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Nova carta' })).toBeEnabled()

  const help = bar.getByRole('button', { name: 'Ajuda da mesa' })
  await help.hover()
  const commands = page.getByRole('dialog', { name: 'Comandos da mesa' })
  await expect(commands).toHaveCount(0)
  await help.click()
  await expect(commands.getByRole('listitem')).toHaveCount(9)
  await page.keyboard.press('Escape')
  await expect(commands).toHaveCount(0)
  await expect(help).toBeFocused()
  await help.click()
  await page.getByRole('banner').getByRole('heading').click()
  await expect(commands).toHaveCount(0)
  await expect(help).toBeFocused()
})

test('REQ-165 e REQ-170: mesa e visualizador ocupam a janela e preservam a largura ajustada (MSW)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  const divider = page.getByRole('separator', {
    name: 'Largura do visualizador',
  })
  await expect(page.getByRole('link', { name: 'Editar coleção' })).toBeVisible()
  const banner = page.getByRole('banner')
  const toolbar = page.getByRole('toolbar', { name: 'Ações da coleção' })
  await expect(
    banner.getByRole('link', { name: 'Voltar ao laboratório' }),
  ).toHaveText('←')
  await expect(banner.getByRole('tablist')).toBeVisible()
  await expect(toolbar.getByRole('button', { name: 'Organizar' })).toBeEnabled()
  const headerBox = (await banner.boundingBox())!
  const titleBox = (await banner
    .getByRole('heading', { level: 1 })
    .boundingBox())!
  const tabsBox = (await banner.getByRole('tablist').boundingBox())!
  expect(tabsBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width)
  expect(tabsBox.y).toBeLessThan(titleBox.y + titleBox.height)
  const toolbarBox = (await toolbar.boundingBox())!
  const first = (await toolbar
    .getByRole('combobox', { name: 'Coleção' })
    .boundingBox())!
  const last = (await toolbar
    .getByRole('button', { name: 'Ajuda da mesa' })
    .boundingBox())!
  expect(toolbarBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height)
  expect(last.x).toBeGreaterThan(first.x)
  expect(last.y).toBeLessThan(first.y + first.height)
  await expect(table.getByRole('list', { name: 'Cartas' })).toBeVisible()
  await expect(
    table.getByRole('heading', { name: 'Cartas', exact: true }),
  ).toHaveCount(0)
  expect(
    await page.evaluate(() => document.scrollingElement!.scrollHeight),
  ).toBe(720)

  const tableBox = (await table.boundingBox())!
  const viewerBox = (await viewer.boundingBox())!
  expect(viewerBox.x).toBeGreaterThan(tableBox.x + tableBox.width)
  expect(Math.round(viewerBox.width)).toBe(360)
  // A área vai até o fim da janela.
  expect(Math.round(viewerBox.y + viewerBox.height)).toBe(720)

  // Arrastar o divisor 100 px para a esquerda alarga o visualizador.
  const d = (await divider.boundingBox())!
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2)
  await page.mouse.down()
  await page.mouse.move(d.x + d.width / 2 - 100, d.y + d.height / 2, {
    steps: 5,
  })
  await page.mouse.up()
  const dragged = Number(await divider.getAttribute('aria-valuenow'))
  expect(dragged).toBeGreaterThan(440)
  expect(dragged).toBeLessThan(480)

  // Arrastar além do limite para no máximo.
  const d2 = (await divider.boundingBox())!
  await page.mouse.move(d2.x + 2, d2.y + 50)
  await page.mouse.down()
  await page.mouse.move(100, d2.y + 50, { steps: 5 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute('aria-valuenow', '560')

  await divider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '544')

  await page.reload()
  await expect(divider).toHaveAttribute('aria-valuenow', '544')
  expect(Math.round((await viewer.boundingBox())!.width)).toBe(544)
})
