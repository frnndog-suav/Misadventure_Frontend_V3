import { expect, test, type Page } from '@playwright/test'

const slots = (page: Page) => page.locator('.table-hand__card')
const orderOf = (page: Page) =>
  slots(page).evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLElement).dataset.handCopy),
  )
const center = async (page: Page, index: number) => {
  const box = (await slots(page).nth(index).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function openHand(page: Page) {
  await page.goto('/grupo/party-os-teimosos')
  await expect(slots(page)).toHaveCount(7)
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
])
  test(`REQ-325: arrastar reordena a mão, sem jogar nada, em ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openHand(page)
    const actions: string[] = []
    page.on('request', (request) => {
      if (request.url().endsWith('/actions')) actions.push(request.url())
    })
    const before = await orderOf(page)
    const from = await center(page, 1)
    const held = page.locator('.held-card')
    await page.mouse.move(from.x, from.y)
    // A carta ampliada termina de abrir antes de ser pega.
    await page.waitForTimeout(250)
    const grabbed = (await slots(page)
      .nth(1)
      .locator('.detail-card')
      .boundingBox())!
    await page.mouse.down()
    let last = from
    for (const index of [2, 3, 5, 6]) {
      const to = await center(page, index)
      last = to
      await page.mouse.move(to.x, to.y, { steps: 5 })
      // Só a carta pega acompanha; as vizinhas não abrem.
      const wide = await slots(page).evaluateAll(
        (nodes) =>
          nodes.filter((node) => {
            const card = node.querySelector<HTMLElement>('.detail-card')!
            return (
              !(node as HTMLElement).hasAttribute('data-held') &&
              card.getBoundingClientRect().width > card.offsetWidth * 0.8
            )
          }).length,
      )
      expect(wide).toBe(0)
    }
    await page.waitForTimeout(250)
    // O ponto em que foi pega continua sob o ponteiro.
    const box = (await held.locator('.held-card__face').boundingBox())!
    const fx = (from.x - grabbed.x) / grabbed.width
    const fy = (from.y - grabbed.y) / grabbed.height
    expect(box.x + fx * box.width).toBeCloseTo(last.x, -1)
    expect(box.y + fy * box.height).toBeCloseTo(last.y, -1)
    await page.mouse.up()
    await expect(held).toHaveCount(0)
    const moved = before[1]
    const expected = [...before.filter((id) => id !== moved), moved]
    expect(await orderOf(page)).toEqual(expected)
    // De volta ao começo, antes da primeira.
    const end = await center(page, 6)
    const start = await center(page, 0)
    await page.mouse.move(end.x, end.y)
    await page.mouse.down()
    await page.mouse.move(start.x - 60, start.y, { steps: 6 })
    await page.mouse.up()
    await expect(held).toHaveCount(0)
    expect(await orderOf(page)).toEqual([
      moved,
      ...before.filter((id) => id !== moved),
    ])
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(actions).toEqual([])
    expect(
      await page.evaluate(
        () => document.scrollingElement!.scrollHeight <= innerHeight,
      ),
    ).toBe(true)
  })

for (const how of ['Escape', 'soltar fora'] as const)
  test(`REQ-325: ${how} cancela o arrasto e devolve a carta`, async ({
    page,
  }) => {
    await openHand(page)
    const before = await orderOf(page)
    const from = await center(page, 2)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 250, from.y, { steps: 4 })
    await expect(page.locator('.held-card')).toHaveCount(1)
    if (how === 'Escape') await page.keyboard.press('Escape')
    else {
      await page.mouse.move(from.x, 300, { steps: 4 })
      // Fora do leque, a lacuna fecha.
      await expect(page.locator('.table-hand')).toHaveCSS('--hand-size', '6')
      await page.mouse.up()
    }
    await expect(page.locator('.held-card')).toHaveCount(0)
    await expect(page.locator('.table-hand')).toHaveCSS('--hand-size', '7')
    expect(await orderOf(page)).toEqual(before)
    await page.mouse.up()
    expect(await orderOf(page)).toEqual(before)
  })

test('REQ-325: Shift + setas movem a carta em foco, que continua em foco', async ({
  page,
}) => {
  await openHand(page)
  const [first, second, ...rest] = await orderOf(page)
  await slots(page).first().locator('.detail-card').focus()
  await page.keyboard.press('Shift+ArrowRight')
  expect(await orderOf(page)).toEqual([second, first, ...rest])
  await expect(slots(page).nth(1).locator('.detail-card')).toBeFocused()
  await expect(page.locator('.table-hand__moved')).toHaveText(
    /: posição 2 de 7$/,
  )
  await page.keyboard.press('Shift+ArrowLeft')
  await page.keyboard.press('Shift+ArrowLeft')
  expect(await orderOf(page)).toEqual([first, second, ...rest])
})

test('REQ-325: a carta que não paga volta, e a que paga aciona a área uma vez', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-copia-recusada')
  const actions: unknown[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/actions')) actions.push(request.postDataJSON())
  })
  const drop = page.locator('.event-drop')
  const area = (await drop.boundingBox())!
  const copy = page.locator('[data-payment-copy="h2"]')
  await copy.hover()
  await page.mouse.down()
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2, {
    steps: 6,
  })
  await expect(drop).toHaveAttribute('data-over')
  await page.mouse.move(20, 300, { steps: 4 })
  await expect(drop).not.toHaveAttribute('data-over')
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2, {
    steps: 4,
  })
  await page.mouse.up()
  await expect(page.locator('.held-card')).toHaveCount(0)
  await expect(page.getByText('Vigor — mínimo 5, atual 4')).toBeVisible()
  expect(actions).toHaveLength(1)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
