import { expect, test } from '@playwright/test'

test('REQ-303 mostra fase, anúncio e cancelamento no combate', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-phases')
  const boss = page
    .getByRole('group', { name: 'Participantes' })
    .getByRole('listitem')
    .filter({ hasText: 'Lobo Cinzento' })
  await expect(boss).toBeVisible()
  await expect(boss).not.toContainText('Fase')
  await page.getByRole('button', { name: /^Atacar/ }).click()
  await expect(boss).toContainText('Fase 1')
  await expect(page.getByText(/entrou na fase 1$/)).toBeVisible()

  await page.getByRole('button', { name: 'Encerrar turno de combate' }).click()
  await expect(boss).toContainText('Anunciou Mordida em')
  await expect(page.getByText(/ anunciou Mordida em /)).toBeVisible()
  // O MSW perde o mapa em memória no reload. O GET deste grupo já traz o anúncio.
  await page.goto('/grupo/party-combat-announced')
  await expect(boss).toContainText('Anunciou Mordida em')
  await page.reload()
  await expect(boss).toContainText('Fase 1')
  await expect(boss).toContainText('Anunciou Mordida em')

  await page.getByRole('button', { name: 'Usar habilidade' }).click()
  await expect(
    page.getByText(/anúncio de Mordida cancelado · silenciado$/),
  ).toBeVisible()
  await expect(boss).not.toContainText('Anunciou')
})
