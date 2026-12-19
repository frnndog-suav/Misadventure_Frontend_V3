import { test, expect } from '@playwright/test'
test('REQ-274 REQ-276 cria, restringe e publica uma habilidade', async ({
  page,
}) => {
  await page.goto('/lab/editor/habilidades/nova')
  await page.getByLabel('Nome', { exact: true }).fill('Rajada')
  await page.getByLabel('Texto', { exact: true }).fill('Um vento forte.')
  await page
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('rajada')
  await expect(
    page.getByRole('complementary', { name: 'Prévia' }),
  ).toContainText('Rajada')
  await page.getByLabel('Quem pode ter', { exact: true }).selectOption('enemy')
  await expect(page.getByText('Quem pode usar', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Amplificar', { exact: true })).toHaveCount(0)
  await page.getByLabel('Quem pode ter', { exact: true }).selectOption('player')
  await page
    .getByRole('group', { name: 'Categorias' })
    .getByRole('checkbox')
    .first()
    .check()
  const users = page.getByRole('group', { name: /Quem pode usar/ })
  const equipment = page.getByRole('group', { name: /Classes do equipamento/ })
  await users.getByLabel('Cavaleiro', { exact: true }).check()
  await equipment.getByLabel('Guerreiro', { exact: true }).check()
  await expect(equipment.getByLabel('Cavaleiro', { exact: true })).toBeChecked()
  await equipment.getByLabel('Cavaleiro', { exact: true }).uncheck()
  await expect(
    equipment.getByLabel('Guerreiro', { exact: true }),
  ).toHaveAttribute('aria-checked', 'mixed')
  await expect(
    page.getByRole('complementary', { name: 'Prévia' }),
  ).toContainText('Cavaleiro')
  await expect(
    page.getByRole('complementary', { name: 'Prévia' }),
  ).not.toContainText('Campeão')
  await page.getByRole('link', { name: 'Voltar às habilidades' }).click()
  await expect(page.getByRole('dialog')).toContainText('Sair sem salvar?')
  await page.getByText('Continuar editando').click()
  await page.getByText('Salvar rascunho').click()
  await expect(page).toHaveURL(/habilidades\/rajada$/)
  await expect(
    page
      .getByRole('group', { name: 'Categorias' })
      .getByRole('checkbox')
      .first(),
  ).toBeChecked()
  await expect(users.getByLabel('Cavaleiro', { exact: true })).toBeChecked()
  await expect(equipment.getByLabel('Campeão', { exact: true })).toBeChecked()
  await page.getByLabel('Texto', { exact: true }).fill('Uma rajada forte.')
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByText('Publicada', { exact: true })).toBeVisible()
})
test('REQ-274 mostra as cartas em uso', async ({ page }) => {
  await page.goto('/lab/editor/habilidades/fixture.flame-cut')
  await page.getByText('Ver cartas').click()
  await expect(page.getByText(/Lâmina do Crepúsculo/)).toBeVisible()

  await page.getByLabel('Quem pode ter', { exact: true }).selectOption('enemy')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(
    page.getByLabel('Quem pode ter', { exact: true }),
  ).toHaveAccessibleDescription('Esta carta exige uma habilidade de jogador.')
  const affected = page
    .getByRole('alert')
    .filter({ hasText: 'Cartas afetadas' })
  await expect(affected).toContainText('Lâmina do Crepúsculo')
})
