import type { Page } from '@playwright/test'

/** Ficha de um membro pela lista do grupo (REQ-145); o avatar do host abre o resumo (REQ-362). */
export async function openSheetFromGroup(
  page: Page,
  name: string,
): Promise<void> {
  const group = page.locator('.hud-members')
  if ((await group.getAttribute('open')) === null)
    await group.locator('summary').click()
  await group.getByRole('button', { name, exact: true }).click()
}
