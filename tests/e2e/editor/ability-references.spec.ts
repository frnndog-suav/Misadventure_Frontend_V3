import { expect, test } from '@playwright/test'
import { openCard } from './helpers'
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
