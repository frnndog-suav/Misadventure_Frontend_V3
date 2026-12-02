import { expect, test } from '@playwright/test'

test('REQ-156: lista, envia (com erro) e exclui (com erro) imagens (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?aba=imagens')
  const section = page.getByRole('region', { name: 'Imagens' })
  const items = section
    .getByRole('list', { name: 'Imagens' })
    .getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.first()).toContainText('4×2 px')
  await expect(items.first()).toContainText('1 KB')

  const status = section.getByRole('status')
  const upload = section.getByLabel('Enviar imagem')
  await upload.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(status).toHaveText('A imagem passa de 2 MB.')
  await upload.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(status).toHaveText(`Imagem enviada: ${'1'.repeat(64)}.png.`)

  await items.first().getByRole('button', { name: 'Excluir imagem' }).click()
  const dialog = page.getByRole('dialog', { name: 'Excluir imagem?' })
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(status).toHaveText(
    'Esta imagem é usada por uma carta ou avatar e não pode ser apagada.',
  )
  await expect(items).toHaveCount(2)

  await items.nth(1).getByRole('button', { name: 'Excluir imagem' }).click()
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(status).toHaveText('Imagem excluída.')
  await expect(dialog).toHaveCount(0)
})
