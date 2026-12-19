import { test, expect } from '@playwright/test'
test('REQ-273: lista global, filtros e ações', async ({ page }) => {
  await page.goto('/lab/editor')
  await page.getByRole('tab', { name: 'Habilidades' }).click()
  const row = page.getByRole('row').filter({ hasText: 'fixture.flame-cut' })
  await expect(row).toContainText('Corte Flamejante')
  await expect(
    page.getByRole('link', { name: 'Nova habilidade' }),
  ).toHaveAttribute('href', '/lab/editor/habilidades/nova')
  await expect(row.getByRole('link')).toHaveAttribute(
    'href',
    '/lab/editor/habilidades/fixture.flame-cut',
  )
  await row.getByText('Ver', { exact: true }).click()
  await expect(page.getByText('Corta o alvo com fogo.')).toBeVisible()
  await page.keyboard.press('Escape')
  await row.getByText('Remover').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Remover' })
    .click()
  await expect(page.getByRole('alert')).toContainText('Lâmina do Crepúsculo')
  const filters = page.getByRole('button', { name: /^Filtros/ })
  await filters.click()
  await page
    .getByRole('combobox', { name: 'Elemento', exact: true })
    .selectOption('none')
  await expect(row).toHaveCount(0)
  await expect(page.getByText('Estilhaçar')).toBeVisible()
  await page.getByText('Limpar filtros').click()
  await filters.click()
  await row.getByText('Duplicar').click()
  const copy = page.getByRole('row').filter({ hasText: 'Rascunho' })
  await copy.getByText('Remover').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Remover' })
    .click()
  await expect(copy).toHaveCount(0)
})
