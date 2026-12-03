import { expect, test } from '@playwright/test'
import { chooseCollection } from './helpers'

test('REQ-169: painel de filtros, subtipo, contagem e "Limpar filtros" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const button = page
    .getByRole('toolbar', { name: 'Ações da coleção' })
    .getByRole('button', { name: /^Filtros/ })
  const table = page.getByRole('list', { name: 'Cartas' })
  const forca = table.getByRole('button', {
    name: 'Força · Atributo · Publicada',
  })
  await expect(forca).toBeVisible()

  await button.click()
  const panel = page.getByRole('dialog', { name: 'Filtros da coleção' })
  await expect(panel).toBeVisible()
  await expect(panel.getByRole('combobox', { name: 'Slot' })).toHaveCount(0)
  await panel.getByRole('radio', { name: 'Equipamento' }).check()
  await expect(panel.getByRole('combobox', { name: 'Slot' })).toBeVisible()
  await expect(forca).toBeHidden()
  await expect(button).toHaveText('Filtros (1)')
  await expect(button).toHaveAccessibleName('Filtros, 1 ativos')

  await panel.getByRole('button', { name: 'Limpar filtros' }).click()
  await expect(button).toHaveText('Filtros')
  await expect(forca).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(button).toBeFocused()
})
