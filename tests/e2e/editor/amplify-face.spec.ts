import { expect, test } from '@playwright/test'

test('REQ-269: a prévia da carta mostra o parágrafo de Amplificar com tooltip (MSW)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lab/editor/colecoes/fixture/cartas/fixture.rune-axe')

  const amplify = page.locator('.ma-ability-amplify').first()
  await expect(amplify).toContainText(
    'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
  )
  // Logo abaixo do texto da habilidade.
  await expect(amplify.locator('xpath=preceding-sibling::p[1]')).toHaveClass(
    /ma-ability-text/,
  )

  await amplify.locator('.term', { hasText: 'Amplificar' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Custo opcional de algumas habilidades',
  )
})
