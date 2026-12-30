import type { Page } from '@playwright/test'

/** Ficha de um membro pelo tambor da vez (REQ-145); o avatar do host abre o resumo (REQ-362). */
export async function openSheetFromGroup(
  page: Page,
  name: string,
): Promise<void> {
  await page
    .getByRole('list', { name: 'Membros' })
    .getByRole('button', { name, exact: true })
    .click()
}
