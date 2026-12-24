import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`Pasta TCG em ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-310 — duas páginas de 3×3 sem rolagem, viradas por botão, canto e teclado', async ({
      page,
    }) => {
      await page.goto('/grupo/party-montaria')
      await page.getByRole('button', { name: 'Pasta TCG' }).click()
      const modal = page.getByRole('dialog', { name: 'Pasta TCG' })
      const left = modal.getByRole('list', { name: 'Página 1' })
      const right = modal.getByRole('list', { name: 'Página 2' })
      await expect(left).toBeVisible()
      await expect(right).toBeVisible()
      const leftBox = (await left.boundingBox())!
      const rightBox = (await right.boundingBox())!
      expect(rightBox.x).toBeGreaterThan(leftBox.x + leftBox.width)
      const next = modal.getByRole('button', { name: 'Próxima página' })
      await expect(next).toBeInViewport({ ratio: 1 })
      expect(
        await modal
          .locator('.overlay-modal__body')
          .evaluate((body) => [
            body.scrollWidth - body.clientWidth,
            body.scrollHeight - body.clientHeight,
          ]),
      ).toEqual([0, 0])

      // O foco abre na divisória: as setas já viram a página.
      await page.keyboard.press('ArrowRight')
      await expect(modal.getByText(/^Páginas 3–4 de /)).toBeVisible()
      await page.keyboard.press('ArrowLeft')
      await expect(modal.getByText(/^Páginas 1–2 de /)).toBeVisible()

      // O canto dobra com o foco no botão e vira a página no clique.
      const corner = modal.locator(
        '.card-binder__page--right > .card-binder__corner',
      )
      const size = async () => (await corner.boundingBox())!.width
      const folded = await size()
      await next.focus()
      // Espera a dobra terminar: ela dobra de tamanho.
      await expect.poll(size).toBeCloseTo(folded * 2, 0)
      // O canto é um triângulo: o clique vai dentro dele, não no centro da caixa.
      const box = (await corner.boundingBox())!
      await corner.click({
        position: { x: box.width * 0.75, y: box.height * 0.75 },
      })
      await expect(modal.getByText(/^Páginas 3–4 de /)).toBeVisible()

      // O detalhe abre pela carta, e Esc volta para a pasta.
      const card = modal
        .getByRole('list', { name: 'Página 3' })
        .getByRole('group')
        .first()
      await card.press('Shift+F10')
      await expect(
        page.getByRole('dialog', { name: /^Detalhe: / }),
      ).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(card).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(modal).toHaveCount(0)
    })
  })
}

test('REQ-310 — com movimento reduzido, a página troca sem animação', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/grupo/party-montaria')
  await page.getByRole('button', { name: 'Pasta TCG' }).click()
  const modal = page.getByRole('dialog', { name: 'Pasta TCG' })
  await modal.getByRole('button', { name: 'Próxima página' }).click()
  // Sem espera: a página nova já aparece no estado final.
  const spread = await modal
    .locator('.card-binder__spread')
    .evaluate((element) => [
      getComputedStyle(element).opacity,
      getComputedStyle(element).transform,
    ])
  expect(spread).toEqual(['1', 'matrix(1, 0, 0, 1, 0, 0)'])
  await expect(modal.locator('.card-binder__corner').first()).toHaveCSS(
    'transition-duration',
    '0s',
  )
})
