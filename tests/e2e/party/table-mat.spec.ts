import { expect, test, type Page } from '@playwright/test'

const box = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())!

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
])
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-304: o mapa é o tapete, com inventário, mão e controles por cima', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      await expect(page.locator('.table-hand__card')).toHaveCount(7)
      const header = await box(page, '.hud-header')
      const map = await box(page, '.map-camera-viewport')
      const equipment = await box(page, '.equipment-viewer')
      const inventory = await box(page, '.side-inventory')
      const controls = await box(page, '.map-camera-controls')
      const folder = await box(page, '.hud-folder button')
      expect(header.width).toBe(viewport.width)
      expect(map.x).toBeGreaterThanOrEqual(equipment.x + equipment.width)
      expect(Math.abs(map.y - (header.y + header.height))).toBeLessThan(2)
      expect(Math.abs(map.x + map.width - viewport.width)).toBeLessThan(2)
      expect(Math.abs(map.y + map.height - viewport.height)).toBeLessThan(2)
      expect(inventory.x + inventory.width).toBeLessThanOrEqual(viewport.width)
      expect(controls.x + controls.width).toBeLessThanOrEqual(inventory.x)
      expect(Math.abs(controls.y - folder.y)).toBeLessThan(2)

      // A zona do jogador abre no centro da área livre.
      const free = await box(page, '[data-camera-free]')
      const here = await box(page, '[aria-current="location"]')
      expect(
        Math.abs(here.x + here.width / 2 - (free.x + free.width / 2)),
      ).toBeLessThan(6)
      expect(
        Math.abs(here.y + here.height / 2 - (free.y + free.height / 2)),
      ).toBeLessThan(6)
      expect(
        await page.evaluate(() => [
          document.documentElement.scrollWidth <= innerWidth,
          document.documentElement.scrollHeight <= innerHeight,
        ]),
      ).toEqual([true, true])
    })

    test('REQ-207 e REQ-355: laterais iguais no mapa, no evento e no combate', async ({
      page,
    }) => {
      const sides = []
      for (const id of [
        'party-os-teimosos',
        'party-evento-minimo-ok',
        'party-combat-crowd',
      ]) {
        await page.goto(`/grupo/${id}`)
        await expect(page.locator('.side-inventory li')).toHaveCount(10)
        await expect(page.locator('.table-hand__card').first()).toBeVisible()
        sides.push([
          await box(page, '.equipment-viewer'),
          await box(page, '.equipment-viewer button'),
          await box(page, '.side-inventory'),
          await box(page, '.side-inventory .inventory-grid__frame'),
        ])
      }
      expect(sides[1]).toEqual(sides[0])
      expect(sides[2]).toEqual(sides[0])
      const columns = await page
        .locator('.side-inventory li')
        .evaluateAll(
          (items) =>
            new Set(items.map((item) => item.getBoundingClientRect().x)).size,
        )
      expect(columns).toBe(2)
    })
  })

test('REQ-304: nos vazios da mão o ponteiro age no mapa; controle e carta respondem sozinhos', async ({
  page,
}) => {
  await page.goto('/grupo/party-os-teimosos')
  await expect(page.locator('.table-hand__card')).toHaveCount(7)
  const here = page.locator('[aria-current="location"]')
  const percent = page.locator('.map-camera-zoom')
  const x = async () => (await here.boundingBox())!.x

  // Entre as pilhas e a primeira carta.
  const pile = await box(page, '[data-pile="discard"]')
  const gap = { x: pile.x + pile.width + 40, y: pile.y + pile.height / 2 }
  await page.mouse.move(gap.x, gap.y)
  await page.mouse.wheel(0, -100)
  await expect(percent).toHaveText('110%')
  const start = await x()
  await page.mouse.down()
  await page.mouse.move(gap.x + 60, gap.y - 40, { steps: 5 })
  await page.mouse.up()
  expect(await x()).toBeCloseTo(start + 60, 0)

  // Soltar sobre um controle não o aciona.
  const zoomIn = page.getByRole('button', { name: 'Aproximar' })
  const target = (await zoomIn.boundingBox())!
  await page.mouse.move(gap.x, gap.y)
  await page.mouse.down()
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + target.height / 2,
    { steps: 8 },
  )
  await page.mouse.up()
  await expect(percent).toHaveText('110%')

  // Com uma zona atrás do controle, só ele responde, uma vez por clique.
  await page.getByRole('button', { name: 'Centralizar em mim' }).click()
  const zone = (await here.boundingBox())!
  await page.mouse.move(zone.x + zone.width / 2, zone.y + zone.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + target.height / 2,
    { steps: 8 },
  )
  await page.mouse.up()
  await zoomIn.click({ clickCount: 2 })
  await expect(percent).toHaveText('130%')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const before = await x()
  await page.locator('.table-hand__card').nth(3).hover()
  await page.mouse.wheel(0, -100)
  await expect(percent).toHaveText('130%')
  // Menos de um pixel é a paralaxe das peças, não a câmera.
  expect(await x()).toBeCloseTo(before, 0)
})
