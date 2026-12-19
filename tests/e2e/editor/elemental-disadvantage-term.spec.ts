import { expect, test } from '@playwright/test'

test('REQ-268: "desvantagem elemental" no texto da habilidade tem destaque e tooltip (MSW)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lab/editor/colecoes/fixture/cartas/fixture.rune-axe')

  const term = page
    .locator('.ma-ability-text .term', { hasText: 'desvantagem elemental' })
    .first()
  await term.hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'O elemento do ataque é fraco contra o elemento do alvo',
  )
})
