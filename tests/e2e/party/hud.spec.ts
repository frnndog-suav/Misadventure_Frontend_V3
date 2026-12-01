import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-141 e REQ-142 — HUD colado, página sem rolagem e faixa de status', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const header = page.getByRole('banner')
      await expect(header.getByRole('heading', { level: 1 })).toBeVisible()

      // Cabeçalho colado no topo e nas laterais, sem margem.
      const top = await header.boundingBox()
      expect(top).not.toBeNull()
      expect(top!.x).toBe(0)
      expect(top!.y).toBe(0)
      expect(top!.width).toBe(viewport.width)

      // A página não rola em nenhum eixo.
      const overflow = await page.evaluate(() => ({
        x:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        y:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      }))
      expect(overflow).toEqual({ x: 0, y: 0 })

      // Faixa de status logo abaixo do cabeçalho.
      const strip = page.getByRole('list', { name: 'Status' })
      const stripBox = await strip.boundingBox()
      expect(stripBox!.y).toBeGreaterThanOrEqual(top!.y + top!.height - 1)

      // Mão fixa na borda inferior; deck no canto inferior esquerdo.
      const hand = page.getByRole('region', { name: /^Mão \(/ })
      const handBox = await hand.boundingBox()
      expect(
        Math.abs(handBox!.y + handBox!.height - viewport.height),
      ).toBeLessThanOrEqual(1)
      const deck = hand.getByRole('img', { name: /^Deck: / })
      const deckBox = await deck.boundingBox()
      expect(deckBox!.x).toBeLessThan(viewport.width / 4)

      // Palco ocupa o espaço entre a faixa e a mão, com o mapa.
      const stage = page.getByRole('region', { name: 'Palco' })
      await expect(stage.getByRole('region', { name: 'Mapa' })).toBeVisible()

      // Tooltip da faixa por ponteiro e por foco.
      const gold = strip.getByRole('img', { name: /^Ouro: \d+$/ })
      await gold.hover()
      await expect(page.getByRole('tooltip')).toHaveText('Ouro')
      await page.mouse.move(viewport.width - 2, viewport.height / 2)
      await expect(page.getByRole('tooltip')).toHaveCount(0)
      const vigor = strip.getByRole('img', { name: /^Vigor: / })
      await strip.getByRole('img', { name: /^Pico: / }).focus()
      await page.keyboard.press('Tab')
      await expect(vigor).toBeFocused()
      await expect(vigor).toHaveCSS('outline-style', 'solid')
      await expect(page.getByRole('tooltip')).toHaveText('Vigor')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('tooltip')).toHaveCount(0)
    })
  })
}
