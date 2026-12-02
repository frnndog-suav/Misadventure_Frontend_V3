import { expect, test, type Locator } from '@playwright/test'

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (rect === null) throw new Error('sem caixa')
  return rect
}

test('REQ-166: mesa com cartas, arrasto, pan, zoom e arranjo guardado (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  await expect(
    table.getByText('Escolha uma coleção para ver as cartas.'),
  ).toBeVisible()

  await page.goto('/lab/editor?colecao=fixture')
  const list = table.getByRole('list', { name: 'Cartas' })
  const first = list.getByRole('button').first()
  const second = list.getByRole('button').nth(1)
  await expect(first).toBeVisible()
  // A carta é renderizada com os componentes do catálogo.
  await expect(first.locator('article.game-card')).toHaveCount(1)

  // Grade inicial: a segunda carta fica à direita da primeira, na mesma linha.
  const a = await box(first)
  const b = await box(second)
  expect(b.y).toBeCloseTo(a.y, 0)
  expect(b.x).toBeGreaterThan(a.x + a.width - 1)

  // Arrasto com o botão esquerdo: a carta acompanha o ponteiro.
  await page.mouse.move(a.x + 20, a.y + 20)
  await page.mouse.down()
  await page.mouse.move(a.x + 80, a.y + 140, { steps: 5 })
  await page.mouse.up()
  const moved = await box(first)
  expect(moved.x).toBeCloseTo(a.x + 60, 0)
  expect(moved.y).toBeCloseTo(a.y + 120, 0)

  // Teclado: seta move 8 px; Shift+seta, 40 px.
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  const keyed = await box(first)
  expect(keyed.x).toBeCloseTo(moved.x + 8, 0)
  expect(keyed.y).toBeCloseTo(moved.y + 40, 0)

  // Pan: arrastar o fundo desloca a vista inteira.
  const viewport = await box(table.getByTestId('card-table-viewport'))
  // A primeira carta saiu do canto: o canto superior esquerdo é fundo.
  const bg = { x: viewport.x + 20, y: viewport.y + 20 }
  const before = await box(second)
  await page.mouse.move(bg.x, bg.y)
  await page.mouse.down()
  await page.mouse.move(bg.x - 50, bg.y + 30, { steps: 5 })
  await page.mouse.up()
  const panned = await box(second)
  expect(panned.x).toBeCloseTo(before.x - 50, 0)
  expect(panned.y).toBeCloseTo(before.y + 30, 0)

  // Roda sem Ctrl não dá zoom; com Ctrl, 10% por passo.
  await page.mouse.move(bg.x, bg.y)
  await page.mouse.wheel(0, -100)
  await expect(table.getByRole('button', { name: '100%' })).toBeVisible()
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Control')
  await expect(table.getByRole('button', { name: '110%' })).toBeVisible()
  await table.getByRole('button', { name: 'Aumentar zoom' }).click()
  await expect(table.getByRole('button', { name: '120%' })).toBeVisible()
  await table.getByRole('button', { name: 'Diminuir zoom' }).click()
  await expect(table.getByRole('button', { name: '110%' })).toBeVisible()

  // Ao reabrir a coleção, o arranjo e o zoom voltam.
  // Posição relativa à mesa: a página pode rolar de outro jeito ao recarregar.
  const vp = table.getByTestId('card-table-viewport')
  const kept = await box(first)
  const keptVp = await box(vp)
  await page.reload()
  await expect(table.getByRole('button', { name: '110%' })).toBeVisible()
  const again = await box(list.getByRole('button').first())
  const againVp = await box(vp)
  expect(again.x - againVp.x).toBeCloseTo(kept.x - keptVp.x, 0)
  expect(again.y - againVp.y).toBeCloseTo(kept.y - keptVp.y, 0)

  // "{n}%" volta a 100%; Enter abre a carta.
  await table.getByRole('button', { name: '110%' }).click()
  await expect(table.getByRole('button', { name: '100%' })).toBeVisible()
  await list.getByRole('button').first().focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/fixture\/cartas\//)
})
