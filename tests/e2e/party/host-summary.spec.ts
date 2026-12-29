import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
])
  test(`REQ-362: o resumo cabe na tela em ${viewport.width}×${viewport.height} e usa a Técnica só com o teclado`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-technique')
    const avatar = page.getByRole('button', { name: 'Resumo de Lia' })
    await avatar.focus()
    await page.keyboard.press('Enter')
    const modal = page.getByRole('dialog', { name: 'Resumo de Lia' })
    await expect(modal).toBeInViewport({ ratio: 1 })
    await expect(modal.getByRole('separator')).toHaveCount(4)
    const cards = modal.getByRole('checkbox')
    await expect(cards).toHaveCount(7)
    const use = modal.getByRole('button', { name: 'Usar Técnica de Força' })
    await expect(use).toBeDisabled()
    for (const index of [1, 4]) {
      await cards.nth(index).focus()
      await page.keyboard.press('Space')
    }
    await expect(modal).toContainText('2 de 2 escolhidas')
    await expect(cards.first()).toBeDisabled()
    // Nada é cortado na horizontal, nem no modal nem na lista de cartas.
    for (const box of [
      modal.locator('.overlay-modal__body'),
      modal.locator('.copy-choices'),
    ])
      expect(
        await box.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(0)
    const request = page.waitForRequest((r) => r.url().endsWith('/actions'))
    await use.focus()
    await page.keyboard.press('Enter')
    expect((await request).postDataJSON()).toMatchObject({
      type: 'prepare',
      operation: 'useClassTechnique',
      playerClass: 'warrior',
      discardCopyIds: ['h2', 'h5'],
    })
    await expect(modal).toHaveCount(0)
    await expect(page.locator('.toast__text')).toHaveText(
      'Técnica de Força usada.',
    )
    await expect(page.getByRole('region', { name: 'Mão (6)' })).toBeVisible()
    await avatar.click()
    await expect(modal).toContainText('Já usada nesta vez.')
    await expect(modal.getByRole('checkbox')).toHaveCount(0)
  })
