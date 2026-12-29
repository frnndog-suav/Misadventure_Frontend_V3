import { expect, test, type Page } from '@playwright/test'
import { attackEnemy, skipCombat } from './combat'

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
      // REQ-334: o que sobra abaixo é o lugar de Inventário e Pasta TCG.
      const panels = (await drawer
        .getByRole('group', { name: 'Painéis do host' })
        .boundingBox())!
      expect(bottom.y + bottom.height - top.y).toBeGreaterThan(
        (panels.y - side.y) * 0.9,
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
      const avatar = page.getByRole('button', { name: 'Resumo de Lia' })
      expect((await avatar.boundingBox())!.width).toBeGreaterThanOrEqual(56)
      const icons = page
        .getByRole('list', { name: 'Status' })
        .locator('.resource-icon__glyph')
      await expect(icons).toHaveCount(4)
      const rem = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).fontSize),
      )
      // REQ-333: maiores que os 2rem de antes, com o valor sobre o ícone.
      for (const icon of await icons.all()) {
        const box = (await icon.boundingBox())!
        expect(box.height).toBeGreaterThan(3 * rem)
        const label = (await icon
          .locator('xpath=../*[contains(@class,"label")]')
          .boundingBox())!
        expect(label.y).toBeGreaterThan(box.y)
        expect(label.y + label.height).toBeLessThanOrEqual(
          box.y + box.height + 1,
        )
      }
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
      await expect(
        page.getByRole('region', { name: 'Inventário do encontro' }),
      ).toBeVisible()
      expect(await inside(page)).toEqual({ x: 0, y: 0 })
    })

    test('REQ-305: resultado no palco, com a escolha no alto e "Voltar ao mapa" à vista', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-solo')
      await page.getByRole('button', { name: 'Revelar carta' }).click()
      await skipCombat(page)
      await attackEnemy(page)
      await skipCombat(page)
      const stage = page.getByRole('region', { name: 'Palco' })
      const report = stage.getByRole('region', { name: 'Relatório de combate' })
      const back = stage.getByRole('button', { name: 'Voltar ao mapa' })
      const reward = stage.getByRole('region', { name: 'Recompensa pendente' })
      await expect(report).toBeVisible()
      await expect(reward).toBeVisible()
      await expect(back).toBeInViewport({ ratio: 1 })
      // REQ-350: carta no centro, texto acima, retorno abaixo.
      const box = async (l: ReturnType<typeof page.locator>) =>
        (await l.boundingBox())!
      const card = await box(report.locator('.detail-card').first())
      const panel = await box(report)
      const button = await box(back)
      expect(
        Math.abs(card.x + card.width / 2 - (panel.x + panel.width / 2)),
      ).toBeLessThan(3)
      expect(button.y).toBeGreaterThanOrEqual(card.y + card.height)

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

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    for (const [suffix, button] of [
      ['roster', 'Confirmar elenco'],
      ['invite', 'Aceitar convite'],
    ] as const) {
      test(`REQ-311: ${suffix} com a carta à esquerda e a decisão ao lado, sem o mapa`, async ({
        page,
      }) => {
        await page.goto(`/grupo/fixture.group-combat-${suffix}`)
        const stage = page.getByRole('region', { name: 'Palco' })
        const card = stage.locator('.detail-card')
        const decide = stage.getByRole('button', { name: button })
        await expect(card).toBeVisible()
        await expect(decide).toBeInViewport({ ratio: 1 })
        await expect(page.getByRole('region', { name: 'Mapa' })).toHaveCount(0)
        const left = (await card.boundingBox())!
        const right = (await decide.boundingBox())!
        expect(right.x).toBeGreaterThanOrEqual(left.x + left.width)
        expect((await inside(page)).x).toBe(0)
      })
    }

    test('REQ-311: com 3 aliados e 3 inimigos, as ações do turno ficam à vista sem rolar', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-crowd')
      const combat = page.getByRole('region', { name: 'Lobo Cinzento' }).first()
      const enemies = combat.getByRole('list', { name: 'Inimigos' })
      await expect(enemies.getByRole('listitem')).toHaveCount(3)

      const hand = (await page
        .getByRole('region', { name: /^Mão \(/ })
        .boundingBox())!
      const actions = combat.getByRole('button', {
        name: /^(Fugir|Encerrar turno)$/,
      })
      await expect(actions).toHaveCount(2)
      for (const action of await actions.all()) {
        // `toBeInViewport` considera o recorte dos contêineres que rolam.
        await expect(action).toBeInViewport({ ratio: 1 })
        const box = (await action.boundingBox())!
        expect(box.y + box.height).toBeLessThanOrEqual(hand.y + 1)
      }

      const card = (await combat.locator('.detail-card').boundingBox())!
      const order = (await combat
        .getByRole('list', { name: 'Ordem de combate' })
        .boundingBox())!
      expect(order.x).toBeGreaterThanOrEqual(card.x + card.width)
      expect(await inside(page)).toEqual({ x: 0, y: 0 })
    })
  })
}
