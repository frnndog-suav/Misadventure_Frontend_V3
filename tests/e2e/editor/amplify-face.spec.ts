import { expect, test } from '@playwright/test'

test('REQ-269: a prévia da carta mostra o Amplificar no parágrafo da habilidade com tooltip (MSW)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lab/editor/colecoes/fixture/cartas/fixture.rune-axe')

  const amplify = page.locator('.ma-ability-amplify').first()
  await expect(amplify).toContainText(
    'Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.',
  )
  // No mesmo parágrafo do texto da habilidade (D-150).
  await expect(amplify.locator('xpath=parent::p')).toHaveClass(
    /ma-ability-text/,
  )

  await amplify.locator('.term', { hasText: 'Amplificar' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Custo opcional de algumas habilidades',
  )
})
