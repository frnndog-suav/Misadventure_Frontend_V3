import { expect, type Page } from '@playwright/test'

/** Lista de cartas da coleção `fixture` na aba "Coleções" (REQ-164). */
async function cardList(page: Page) {
  const cards = page.getByRole('region', { name: 'Cartas', exact: true })
  if (!(await cards.isVisible())) {
    await page.goto('/lab/editor?colecao=fixture')
  }
  await expect(cards.getByRole('list', { name: 'Cartas' })).toBeVisible()
  return cards
}

/** Abre a página de uma carta pela mesa, com duplo clique (REQ-164, REQ-166). */
export async function openCard(page: Page, name: string | RegExp) {
  const cards = await cardList(page)
  await cards.getByRole('button', { name }).dblclick()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/fixture\/cartas\//)
}

/** Abre a página da carta nova e escolhe o tipo (REQ-164). */
export async function newCard(page: Page, typeLabel: string) {
  await cardList(page)
  await page
    .getByRole('toolbar', { name: 'Ações da coleção' })
    .getByRole('button', { name: 'Nova carta' })
    .click()
  await page
    .getByRole('group', { name: 'Tipo da nova carta' })
    .getByRole('button', { name: typeLabel, exact: true })
    .click()
}

/** Escolhe a coleção pelo campo "Coleção" da barra (REQ-165). */
export async function chooseCollection(page: Page, name: string | RegExp) {
  await page.getByRole('combobox', { name: 'Coleção' }).click()
  await page.getByRole('option', { name }).click()
}
