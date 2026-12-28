import { expect, test } from '@playwright/test'
import { attackEnemy, openEnemy, skipCombat } from './combat'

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
  await attackEnemy(page)
  // REQ-338: vê-se que mudou, não em que fase está.
  await expect(boss).toContainText('Mudou de fase')
  await skipCombat(page)
  await expect(boss).not.toContainText(/fase/i)

  await page.getByRole('button', { name: 'Encerrar turno' }).click()
  await expect(boss).toContainText('Anunciou Mordida em')
  // O MSW perde o mapa em memória no reload. O GET deste grupo já traz o anúncio.
  await page.goto('/grupo/party-combat-announced')
  await expect(boss).toContainText('Anunciou Mordida em')
  await page.reload()
  await expect(boss).toContainText('Anunciou Mordida em')

  const menu = await openEnemy(page)
  await menu.getByRole('button', { name: /^Usar (?!efeito)/ }).click()
  await expect(boss).toContainText('Mordida cancelada')
  await expect(boss).not.toContainText('Anunciou')
})
