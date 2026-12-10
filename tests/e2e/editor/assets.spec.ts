import { expect, test } from '@playwright/test'

test('REQ-156: lista, envia (com erro) e exclui (com erro) imagens (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await page.getByRole('tab', { name: 'Imagens' }).click()
  const section = page.getByRole('region', { name: 'Imagens' })
  const items = section
    .getByRole('list', { name: 'Imagens' })
    .getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.first()).toContainText('4×2 px')
  await expect(items.first()).toContainText('1 KB')

  const upload = section.getByLabel('Enviar imagem')
  await upload.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('A imagem passa de 2 MB.', { exact: true }),
  ).toBeVisible()
  await upload.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Imagem enviada.', { exact: true }),
  ).toBeVisible()

  await items.first().getByRole('button', { name: 'Excluir imagem' }).click()
  const dialog = page.getByRole('dialog', { name: 'Excluir imagem?' })
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText(
        'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.',
        { exact: true },
      ),
  ).toBeVisible()
  await expect(items).toHaveCount(2)

  await items.nth(1).getByRole('button', { name: 'Excluir imagem' }).click()
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Imagem excluída.', { exact: true }),
  ).toBeVisible()
  await expect(dialog).toHaveCount(0)
})
