import { expect, test, type Page } from '@playwright/test'

const inside = (page: Page) =>
  page.evaluate(() => ({
    x:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    y:
      document.documentElement.scrollHeight -
      document.documentElement.clientHeight,
  }))

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-304: equipamentos ocupam a lateral, com nomes inteiros, sem alargá-la', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const drawer = page.getByRole('region', { name: 'Painéis provisórios' })
      const viewer = drawer.getByRole('complementary', {
        name: 'Equipamentos em uso',
      })
      await expect(viewer.getByRole('button')).toHaveCount(8)
      const side = (await drawer.boundingBox())!
      const stage = (await page
        .getByRole('region', { name: 'Palco' })
        .boundingBox())!
      expect(side.width).toBeLessThanOrEqual(stage.width / 3 + 1)

      const top = (await viewer
        .getByRole('button', { name: /^Cabeça/ })
        .boundingBox())!
      const bottom = (await viewer
        .getByRole('button', { name: /^Calçado/ })
        .boundingBox())!
      expect(top.width).toBeGreaterThan(64)
      expect(bottom.y + bottom.height - top.y).toBeGreaterThan(
        side.height * 0.9,
      )
      expect(bottom.y + bottom.height).toBeLessThanOrEqual(
        side.y + side.height + 1,
      )

      // Cada nome numa linha só e dentro do espaço.
      for (const label of await viewer
        .locator('.equipment-viewer__label')
        .all()) {
        const fits = await label.evaluate((node) => {
          const range = document.createRange()
          range.selectNodeContents(node)
          const box = node.closest('button')!.getBoundingClientRect()
          const text = range.getBoundingClientRect()
          return (
            range.getClientRects().length === 1 &&
            text.left >= box.left &&
            text.right <= box.right
          )
        })
        expect(fits, (await label.textContent()) ?? '').toBe(true)
      }
      expect(await inside(page)).toEqual({ x: 0, y: 0 })
    })

    test('REQ-304: avatar e ícones de recurso maiores no cabeçalho', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const avatar = page.getByRole('button', { name: 'Ficha de Lia' })
      expect((await avatar.boundingBox())!.width).toBeGreaterThanOrEqual(56)
      const icons = page
        .getByRole('list', { name: 'Status' })
        .locator('.resource-icon__glyph')
      await expect(icons).toHaveCount(4)
      const rem = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).fontSize),
      )
      // Eram 1,25rem, o tamanho dos ícones no texto corrido.
      for (const icon of await icons.all())
        expect((await icon.boundingBox())!.height).toBeCloseTo(2 * rem, 0)
      const points = page.locator('.hud-clock__points .resource-icon__glyph')
      expect((await points.boundingBox())!.height).toBeCloseTo(2 * rem, 0)
    })

    test('REQ-304: no evento, o palco fica com a carta e a lateral com os equipamentos', async ({
      page,
    }) => {
      await page.goto('/grupo/party-evento-minimo-ok')
      const event = page.getByRole('region', { name: 'Evento em andamento' })
      await expect(event).toBeVisible()
      await expect(
        page.getByRole('complementary', { name: 'Equipamentos em uso' }),
      ).toHaveCount(1)
      await expect(event.getByText('Sem montaria.')).toHaveCount(0)
      await page.getByRole('button', { name: 'Inventário' }).click()
      await expect(
        page.getByRole('dialog', { name: 'Inventário' }),
      ).toBeVisible()
      expect(await inside(page)).toEqual({ x: 0, y: 0 })
    })

    test('REQ-305: resultado no palco, com a escolha no alto e "Voltar ao mapa" à vista', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-solo')
      await page.getByRole('button', { name: 'Revelar carta' }).click()
      await page.getByRole('button', { name: /^Atacar / }).click()
      const stage = page.getByRole('region', { name: 'Palco' })
      const report = stage.getByRole('region', { name: 'Relatório de combate' })
      const back = stage.getByRole('button', { name: 'Voltar ao mapa' })
      const reward = stage.getByRole('region', { name: 'Recompensa pendente' })
      await expect(report).toBeVisible()
      await expect(reward).toBeVisible()
      await expect(back).toBeInViewport({ ratio: 1 })
      const hand = (await page
        .getByRole('region', { name: /^Mão \(/ })
        .boundingBox())!
      const button = (await back.boundingBox())!
      expect(button.y + button.height).toBeLessThanOrEqual(hand.y + 1)

      await reward.getByRole('button', { name: 'Deixar' }).click()
      await expect(reward).toHaveCount(0)
      await expect(back).toBeInViewport({ ratio: 1 })
      expect(await inside(page)).toEqual({ x: 0, y: 0 })
      await back.click()
      await expect(page.getByRole('region', { name: 'Mapa' })).toBeVisible()
      await expect(report).toHaveCount(0)
    })
  })
}
