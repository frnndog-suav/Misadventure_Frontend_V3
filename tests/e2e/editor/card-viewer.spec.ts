import { expect, test } from '@playwright/test'

test('REQ-167: visualizador mostra a coleção, a carta sob o ponteiro e a carta fixada (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await expect(viewer.getByText('Escolha uma coleção.')).toBeVisible()

  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  const list = table.getByRole('list', { name: 'Cartas' })
  const first = list.getByRole('button').first()
  const second = list.getByRole('button').nth(1)
  await expect(first).toBeVisible()

  // Sem carta: a coleção, com "Editar coleção".
  await expect(viewer.getByText(/publicadas · \d+ rascunhos/)).toBeVisible()
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // Ponteiro sobre a carta: a carta inteira, com o identificador e "Editar carta".
  const firstId = await first.getAttribute('data-card-id')
  await first.hover()
  await expect(viewer.locator('article.game-card')).toHaveCount(1)
  await expect(viewer.getByText(firstId!, { exact: true })).toBeVisible()
  await expect(viewer.getByRole('link', { name: 'Editar carta' })).toBeVisible()

  // Sair da carta volta à coleção.
  const vp = await table.getByTestId('card-table-viewport').boundingBox()
  // Zoom mínimo em torno do canto: as cartas deixam o meio de baixo vazio.
  await page.mouse.move(vp!.x + 1, vp!.y + 1)
  await page.keyboard.down('Control')
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 100)
  await page.keyboard.up('Control')
  await expect(table.getByRole('button', { name: '25%' })).toBeVisible()
  await page.mouse.move(vp!.x + vp!.width / 2, vp!.y + vp!.height - 10)
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // Clique fixa; passar por outra mostra a outra; sair volta à fixada.
  await first.click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  const secondId = await second.getAttribute('data-card-id')
  await second.hover()
  await expect(viewer.getByText(secondId!, { exact: true })).toBeVisible()
  await page.mouse.move(vp!.x + vp!.width / 2, vp!.y + vp!.height - 10)
  await expect(viewer.getByText(firstId!, { exact: true })).toBeVisible()

  // Clique no fundo solta.
  await page.mouse.click(vp!.x + vp!.width / 2, vp!.y + vp!.height - 10)
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // Esc com foco na mesa solta a fixada; foco pelo teclado mostra a carta.
  await first.click()
  await second.focus()
  await expect(viewer.getByText(secondId!, { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(first).toHaveAttribute('aria-pressed', 'false')

  // "Editar carta" da carta fixada abre a página dela; duplo clique também.
  await second.click()
  await viewer.getByRole('link', { name: 'Editar carta' }).click()
  await expect(page).toHaveURL(
    `/lab/editor/colecoes/fixture/cartas/${encodeURIComponent(secondId!)}`,
  )
  await page.goBack()
  await list.getByRole('button').first().dblclick()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/fixture\/cartas\//)
})
