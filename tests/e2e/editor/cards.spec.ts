import { expect, test } from '@playwright/test'
import { chooseCollection } from './helpers'

test('REQ-20: lista, filtra, busca e escolhe cartas (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)

  const cards = page.getByRole('region', { name: 'Cartas' })
  const list = cards.getByRole('list', { name: 'Cartas' })
  const forca = list.getByRole('button', {
    name: 'Força · Atributo · Publicada',
  })
  await expect(forca).toBeVisible()

  await cards.getByRole('radio', { name: 'Atributo' }).check()
  await cards.getByRole('radio', { name: 'Publicada' }).check()
  await cards.getByRole('searchbox', { name: 'Buscar por nome' }).fill('for')
  await cards.getByRole('searchbox', { name: 'Buscar por nome' }).press('Enter')
  await expect(forca).toBeVisible()

  // REQ-164 e REQ-166: duplo clique abre a carta na própria página
  await forca.dblclick()
  await expect(page).toHaveURL(
    /\/lab\/editor\/colecoes\/fixture\/cartas\/fixture\.strength-basic$/,
  )
  await page.getByRole('link', { name: 'Voltar à coleção' }).click()
  await expect(page).toHaveURL(/\/lab\/editor\?colecao=fixture$/)

  await page.getByRole('button', { name: 'Nova carta' }).click()
  await expect(page).toHaveURL(/\/colecoes\/fixture\/cartas\/nova$/)
  const picker = page.getByRole('group', { name: 'Tipo da nova carta' })
  await expect(picker.getByRole('button')).toHaveCount(9)
  await expect(picker.getByRole('button').last()).toHaveText('Montaria')
  await picker.getByRole('button', { name: 'Zona', exact: true }).click()
  await expect(picker).toBeHidden()
  await expect(
    page.getByRole('region', { name: 'Carta', exact: true }),
  ).toBeVisible()
})
