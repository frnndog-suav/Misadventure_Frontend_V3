import { expect, test } from '@playwright/test'
import { openCard } from './helpers'

test('REQ-278 slot de habilidade e troca de tipo no ferreiro', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const slots = page.getByRole('group', { name: 'Slots', exact: true })
  await slots.getByRole('button', { name: 'Editar' }).click()
  const modal = page.getByRole('dialog', { name: 'Editar slot' })
  const type = modal.getByLabel('Tipo 1', { exact: true })
  await modal.getByRole('button', { name: 'Ajuda: Tipo 1' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Elemento, Efeito ou Habilidade',
  )
  await expect(type.getByRole('option', { name: 'Habilidade' })).toHaveCount(1)
  await type.selectOption('ability')
  await modal.getByRole('button', { name: 'Concluir' }).click()
  await expect(slots.getByRole('row', { name: /Habilidade/ })).toContainText(
    '2',
  )
  await openCard(page, 'Porto Cinzento · Zona · Publicada')
  const offer = page.getByRole('group', { name: /Encantamento 1 · Fio/ })
  const kind = offer.getByLabel('Tipo', { exact: true })
  await kind.selectOption('ability')
  const picker = offer.getByRole('button', { name: 'Habilidade', exact: true })
  await expect(picker).toBeVisible()
  await kind.selectOption('effect')
  await expect(picker).toHaveCount(0)
  await expect(offer.getByRole('group', { name: 'Efeitos' })).toBeVisible()
})
for (const [card, label, name] of [
  ['Espada Curta · Equipamento · Publicada', 'Habilidades', 'Corte Flamejante'],
  [
    'Lobos Uivantes · Evento de combate · Publicada',
    'Habilidades do inimigo 1',
    'Estilhaçar',
  ],
  ['Porto Cinzento · Zona · Publicada', 'Habilidade', 'Corte Flamejante'],
]) {
  test('REQ-275 escolhe por referência em ' + card, async ({ page }) => {
    await page.goto('/lab/editor?colecao=fixture')
    await openCard(page, card)
    if (label === 'Habilidade')
      await page
        .getByRole('group', { name: /Encantamento 1 · Fio/ })
        .getByLabel('Tipo', { exact: true })
        .selectOption('ability')
    const group = page.getByRole('group', { name: label, exact: true })
    await group
      .getByRole('button', {
        name: label === 'Habilidade' ? 'Habilidade' : 'Adicionar',
        exact: true,
      })
      .click()
    await group.getByRole('searchbox').fill(name)
    await group.getByRole('button', { name: 'Ver habilidade' }).click()
    await expect(
      page.getByRole('dialog').getByText('Quem pode ter'),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await group.getByRole('button', { name, exact: true }).click()
    await expect(
      group.getByRole('link', { name: 'Editar', exact: true }),
    ).toHaveAttribute('target', '_blank')
    await group.getByRole('button', { name: 'Remover' }).click()
    await expect(group.getByText(name)).toHaveCount(0)
  })
}
