import { expect, test, type Page } from '@playwright/test'

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(page: Page) {
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-248: ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-248: o HUD usa os ícones de ouro, vida, Pico e Vigor e o de pontos de ação', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      await expect(
        page.getByRole('banner').getByRole('heading', { level: 1 }),
      ).toBeVisible()
      const strip = page.getByRole('list', { name: 'Status' })
      for (const name of [/^Ouro: /, /^Vida: /, /^Pico: /, /^Vigor: /]) {
        const icon = strip.getByRole('img', { name })
        await expect(icon).toBeVisible()
        await expect(icon.locator('img.resource-icon__glyph')).toBeVisible()
      }
      await expect(strip).not.toContainText(/[◉▲✦♥]/)
      const clock = page.getByRole('region', { name: 'A vez' })
      await expect(
        clock.locator('.hud-clock__points img.resource-icon__glyph'),
      ).toBeVisible()
      // O tooltip do ícone é o do REQ-249: nome e as quatro partes.
      await strip.getByRole('img', { name: /^Vigor: / }).focus()
      await expect(page.getByRole('tooltip')).toContainText('VigorO que é')
    })

    test('REQ-248: o painel do evento mostra o ícone nos requisitos de ouro, Vigor e mínimo', async ({
      page,
    }) => {
      await page.goto('/grupo/party-evento-minimo')
      const progress = page.getByRole('list', {
        name: 'Progresso dos requisitos',
      })
      await expect(progress).toBeVisible()
      await expect(
        progress
          .locator(':scope > li')
          .nth(1)
          .getByRole('img', { name: 'Ouro' }),
      ).toBeVisible()
      await expect(
        progress
          .locator(':scope > li')
          .nth(2)
          .getByRole('img', { name: 'Vigor' }),
      ).toBeVisible()
      await expect(
        progress
          .locator(':scope > li')
          .nth(3)
          .getByRole('img', { name: 'Vigor' }),
      ).toBeVisible()
      const face = page.getByRole('region', { name: 'Texto da carta' })
      await expect(face.getByRole('img', { name: 'Ouro' })).toBeVisible()
      // O texto dos requisitos não muda.
      await expect(progress).toContainText('Pague 10 moedas.')
    })

    test('REQ-248: o painel de combate mostra o ícone de vida; o Vigor do inimigo fica oculto (REQ-338)', async ({
      page,
    }) => {
      await page.goto('/grupo/party-chefe-final')
      await openHere(page)
      await page
        .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
        .click()
      const combat = page.getByRole('region', {
        name: 'Chefe final · Guardião da Mina',
      })
      await expect(
        combat.getByRole('img', { name: 'Vida' }).first(),
      ).toBeVisible()
      await expect(combat.getByRole('img', { name: 'Vigor' })).toHaveCount(0)
    })

    test('REQ-248: o mercado e o cofre mostram o ícone de ouro', async ({
      page,
    }) => {
      await page.goto('/grupo/party-estabulo')
      await openHere(page)
      await page
        .getByRole('button', { name: 'Ir ao Mercado', exact: true })
        .click()
      const market = page.getByRole('region', { name: 'Mercado' })
      await expect(
        market.getByRole('img', { name: 'Ouro' }).first(),
      ).toBeVisible()
      await expect(market).toContainText('Ouro na bolsa')

      await page.goto('/grupo/party-os-teimosos')
      await openHere(page)
      await page
        .getByRole('button', { name: 'Usar cofre', exact: true })
        .click()
      const vault = page.getByRole('region', { name: 'Usar cofre' })
      await expect(
        vault.getByRole('img', { name: 'Ouro' }).first(),
      ).toBeVisible()
      await expect(
        vault
          .getByRole('group', { name: 'Ouro' })
          .getByRole('img', { name: 'Ouro' }),
      ).toBeVisible()
    })
  })
}
