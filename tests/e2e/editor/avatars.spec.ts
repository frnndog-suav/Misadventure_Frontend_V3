import { expect, test } from '@playwright/test'
import { withImages } from '../images'

test('REQ-158: cria (com erro), salva e exclui (com erro) avatares (MSW)', async ({
  page,
}) => {
  await withImages(page, { ids: { 'test-avatar-a': null } })
  await page.goto('/lab/editor')
  await page.getByRole('tab', { name: 'Avatares' }).click()
  const section = page.getByRole('region', { name: 'Avatares' })
  const items = section
    .getByRole('list', { name: 'Avatares' })
    .getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.first()).toContainText('Sem imagem')

  await section.getByRole('button', { name: 'Novo avatar' }).click()
  const create = section.getByRole('button', { name: 'Criar avatar' })
  await expect(create).toBeDisabled()
  await section.getByLabel('Identificador').fill('test-avatar-a')
  await section.getByLabel('Nome').fill('Lia')
  await section.getByLabel('Imagem').selectOption(`${'1'.repeat(64)}.png`)
  await create.click()
  await expect(section.getByLabel('Identificador')).toHaveAccessibleDescription(
    'Já existe um avatar com este identificador.',
  )
  await section.getByLabel('Identificador').fill('lia')
  await create.click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Avatar criado.', { exact: true }),
  ).toBeVisible()

  await section
    .getByRole('button', { name: 'Avatar A · test-avatar-a' })
    .click()
  await section.getByLabel('Imagem').selectOption(`${'1'.repeat(64)}.png`)
  await section.getByRole('button', { name: 'Salvar avatar' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Avatar salvo.', { exact: true }),
  ).toBeVisible()

  await section
    .getByRole('button', { name: 'Avatar A · test-avatar-a' })
    .click()
  await section.getByRole('button', { name: 'Excluir avatar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Excluir “Avatar A”?' })
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText(
        'Este conteúdo é usado por algum save e não pode ser apagado.',
        { exact: true },
      ),
  ).toBeVisible()

  await section
    .getByRole('button', { name: 'Avatar B · test-avatar-b' })
    .click()
  await section.getByRole('button', { name: 'Excluir avatar' }).click()
  await page
    .getByRole('dialog', { name: 'Excluir “Avatar B”?' })
    .getByRole('button', { name: 'Excluir' })
    .click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Avatar excluído.', { exact: true }),
  ).toBeVisible()
  await expect(section.getByLabel('Nome')).toHaveCount(0)
})
