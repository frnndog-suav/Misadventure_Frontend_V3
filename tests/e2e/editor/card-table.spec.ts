import { expect, test, type Locator } from '@playwright/test'

test('REQ-167: anima o item no visualizador e só o fixado na mesa (MSW)', async ({
  page,
}) => {
  // A coleção de teste só tem itens sem arte. Dê uma imagem a Flechas neste cenário.
  await page.addInitScript(() => {
    const request = window.fetch.bind(window)
    window.fetch = async (...args) => {
      const response = await request(...args)
      if (!String(args[0]).includes('/collections/fixture/cards'))
        return response
      const entries = await response.json()
      for (const { card } of entries) {
        if (card.id === 'fixture.arrows') {
          card.artAssetId = '1'.repeat(64) + '.png'
          card.imageUrl = '/src/assets/item-backgrounds/tool.webp'
        }
      }
      return Response.json(entries)
    }
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/lab/editor?colecao=fixture')
  const item = page.locator('.card-table__card[data-card-id="fixture.arrows"]')
  const background = item.locator('.ma-item-background')
  const art = item.locator('.ma-item-art')
  async function expectStill() {
    await expect(background).toHaveCSS('animation-name', 'none')
    await expect(art).toHaveCSS('animation-name', 'none')
  }
  await expect(item).toBeVisible({ timeout: 15000 })
  await expect(art).toBeVisible()
  const viewer = page.locator('.card-viewer')
  async function expectViewerMotion() {
    await expect(viewer.locator('.ma-item-background')).toHaveCSS(
      'animation-duration',
      '60s',
    )
    await expect(viewer.locator('.ma-item-art')).toHaveCSS(
      'animation-duration',
      '12s',
    )
  }
  await item.focus()
  await expectViewerMotion()
  await item.blur()
  await item.hover()
  await expectViewerMotion()
  await expectStill()
  await item.click()
  await page.mouse.move(0, 0)
  await expectViewerMotion()
  await expect(background).toHaveCSS('animation-duration', '60s')
  const geometry = await background.evaluate((el) => {
    const viewport = el.parentElement!
    const [spin] = el.getAnimations()
    spin.pause()
    spin.currentTime = 15000
    return {
      side: Math.min(el.clientWidth, el.clientHeight),
      diagonal: Math.hypot(viewport.clientWidth, viewport.clientHeight),
    }
  })
  expect(geometry.side).toBeGreaterThanOrEqual(geometry.diagonal)
  await expect(background).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)')
  await expect(art).toHaveCSS('animation-duration', '12s')
  await expect(item.locator('.ma-psx-ornate-border')).toHaveCSS(
    'animation-name',
    'none',
  )
  await art.evaluate((el) => {
    const [zoom] = el.getAnimations()
    zoom.pause()
    zoom.currentTime = 6000
  })
  await expect(art).toHaveCSS('transform', 'matrix(1.08, 0, 0, 1.08, 0, 0)')
  await page.keyboard.press('Escape')
  await expectStill()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await item.click()
  await expect(item).toHaveAttribute('aria-pressed', 'true')
  await expectStill()
  await expect(viewer.locator('.ma-item-background')).toHaveCSS(
    'animation-name',
    'none',
  )
  await expect(viewer.locator('.ma-item-art')).toHaveCSS(
    'animation-name',
    'none',
  )
})

test('REQ-242 e REQ-167: montaria com fundo próprio sob a arte e a mesma animação do item (MSW)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/lab/editor?colecao=fixture')
  const mount = page.locator(
    '.card-table__card[data-card-id="fixture.plow-horse"]',
  )
  await expect(mount).toBeVisible({ timeout: 15000 })
  const background = mount.locator('.ma-item-background')
  await expect(background).toHaveAttribute('src', /mount.*\.webp/)
  await expect(background).toHaveCSS('animation-name', 'none')
  await mount.click()
  await page.mouse.move(0, 0)
  await expect(background).toHaveCSS('animation-duration', '60s')
  const viewer = page.locator('.card-viewer')
  await expect(viewer.locator('.ma-item-background')).toHaveAttribute(
    'src',
    /mount.*\.webp/,
  )
  await expect(viewer.locator('.ma-item-background')).toHaveCSS(
    'animation-duration',
    '60s',
  )
  await page.keyboard.press('Escape')
  await expect(background).toHaveCSS('animation-name', 'none')
})

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (rect === null) throw new Error('sem caixa')
  return rect
}

test('REQ-166 e REQ-228: mesa com cartas, arrasto, pan, zoom e arranjo guardado (MSW)', async ({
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
  // REQ-228: frame compacto, só borda e arte (sem título, sub-linha nem caixa de texto).
  await expect(first.getByRole('heading')).toHaveCount(0)
  await expect(first.locator('.ma-art-viewport')).toBeVisible()
  await expect(first.locator('.ma-psx-ornate-border')).toBeAttached()
  await expect(first.locator('.ma-header-sub')).toHaveCount(0)
  await expect(first.locator('.ma-lower-third')).toHaveCount(0)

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

  // REQ-176: a roda sobre o fundo dá zoom de 10%, ancorado no ponteiro.
  const anchor = await table
    .getByTestId('card-table-viewport')
    .evaluate((node) => {
      const { left, top, right, bottom } = node.getBoundingClientRect()
      for (let y = top + 8; y < bottom; y += 8) {
        for (let x = left + 8; x < right; x += 8) {
          const target = document.elementFromPoint(x, y)
          if (node.contains(target) && !target?.closest('[data-card-id]'))
            return { x, y }
        }
      }
      throw new Error('Fundo da mesa fora da área visível')
    })
  await page.mouse.move(anchor.x, anchor.y)
  const beforeZoom = await box(second)
  await page.mouse.wheel(0, -100)
  await expect(table.getByRole('button', { name: '110%' })).toBeVisible()
  const zoomed = await box(second)
  expect(zoomed.x - anchor.x).toBeCloseTo((beforeZoom.x - anchor.x) * 1.1, 0)
  expect(zoomed.y - anchor.y).toBeCloseTo((beforeZoom.y - anchor.y) * 1.1, 0)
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

test('REQ-228: o "?" do Editor mostra a imagem inteira, sem ser espremido (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const icons = page.locator('.lab-editor .help-badge .help-icon')
  await expect(icons.first()).toBeVisible()
  const count = await icons.count()
  for (let index = 0; index < count; index++) {
    const icon = icons.nth(index)
    if (!(await icon.isVisible())) continue
    const rect = await box(icon)
    expect(rect.width).toBeGreaterThan(16)
    expect(rect.height).toBeGreaterThan(16)
  }
})
