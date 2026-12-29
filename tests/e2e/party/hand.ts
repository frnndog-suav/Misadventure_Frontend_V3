import type { Locator, Page } from '@playwright/test'

/**
 * Arrasta uma carta da mão até o centro de `target` (REQ-325). O `dragTo` não
 * serve: antes de o gesto começar, a carta ampliada ainda está na frente.
 */
export async function dragCard(page: Page, card: Locator, target: Locator) {
  await card.hover()
  await page.mouse.down()
  const box = (await target.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
    steps: 6,
  })
  await page.mouse.up()
}
