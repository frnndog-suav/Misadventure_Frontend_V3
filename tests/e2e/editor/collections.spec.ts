import { expect, test } from '@playwright/test'
import { chooseCollection, observeAssetUpload } from './helpers'

test('REQ-241: envia a origem da capa e encontra a mesma arte pelos três campos (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await page.getByRole('button', { name: 'Nova coleção' }).click()
  const form = page.getByRole('form', { name: 'Nova coleção' })
  await form.locator('#collection-name').fill('Coleção nova')
  await form.locator('#collection-id').fill('colecao-nova')
  const upload = await observeAssetUpload(page)
  await form.getByLabel('Enviar capa').setInputFiles({
    name: 'arte-com-origem.png',
    mimeType: 'image/png',
    buffer: Buffer.from('arte'),
  })
  await expect(upload).toHaveAttribute(
    'data-asset-upload',
    JSON.stringify(['Coleção nova', 'colecao-nova']),
  )
  const cover = form.getByRole('combobox', { name: 'Capa' })
  const imageId = `${'3'.repeat(64)}.png`
  const label = `Lâmina de origem | fixture.lamina-de-origem | ID ${imageId}`
  await expect(cover).toHaveValue(label)
  for (const query of [
    'lamina de origem',
    'fixture.lamina-de-origem',
    imageId,
  ]) {
    await cover.fill(query)
    await page.getByRole('option', { name: label, exact: true }).click()
    await expect(cover).toHaveValue(label)
  }
})

test('REQ-240: enviar uma imagem seleciona a capa no formulário (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await page.getByRole('button', { name: 'Nova coleção' }).click()
  const cover = page.getByRole('combobox', { name: 'Capa' })
  const blueId = `${'2'.repeat(64)}.webp`
  await cover.fill('webp')
  await page.getByRole('option', { name: blueId }).click()
  await expect(cover).toHaveValue(blueId)

  const upload = page.getByLabel('Enviar capa')
  const toasts = page.getByRole('region', {
    name: 'Notificações do laboratório',
  })
  await upload.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: Buffer.from('image'),
  })
  await expect(toasts.getByText('Imagem enviada.')).toBeVisible()
  await expect(cover).toHaveValue(`${'1'.repeat(64)}.png`)

  await upload.setInputFiles({
    name: 'fake.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  })
  await expect(toasts.getByRole('alert')).toContainText(
    'Envie uma imagem PNG, JPEG ou WebP.',
  )
  await expect(cover).toHaveValue(`${'1'.repeat(64)}.png`)
})

test('REQ-18: /lab leva ao editor e o editor volta ao laboratório', async ({
  page,
}) => {
  await page.goto('/lab')
  await page.getByRole('button', { name: 'Menu do laboratório' }).click()
  await page.getByRole('link', { name: 'Editor de conteúdo' }).click()
  await expect(page).toHaveURL(/\/lab\/editor$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Editor de conteúdo' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Voltar ao laboratório' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Laboratório' }),
  ).toBeVisible()
})

test('REQ-19: escolhe, cria e exclui coleção (MSW)', async ({ page }) => {
  await page.goto('/lab/editor')

  await chooseCollection(page, /Coleção de Teste/)
  await expect(
    page.getByRole('list', { name: 'Por tipo' }).getByText('Zona: 4'),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Nova coleção' }).click()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/nova$/)
  await page.getByLabel('Identificador').fill('Bosque X')
  await page.getByRole('button', { name: 'Criar coleção' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Conteúdo inválido.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('Identificador')).toHaveAccessibleDescription(
    'Use só letras minúsculas, números e hífens.',
  )

  await page.getByLabel('Identificador').fill('bosque')
  await page.getByLabel('Nome', { exact: true }).fill('Bosque Sombrio')
  await page.getByRole('button', { name: 'Criar coleção' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Coleção criada.', { exact: true }),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/lab\/editor\?colecao=bosque$/)
  await page.getByRole('banner').getByRole('heading', { level: 1 }).hover()
  await expect(
    page.getByRole('heading', { name: 'Bosque Antigo' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Editar coleção' }).click()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/bosque$/)
  await page.getByRole('button', { name: 'Excluir coleção' }).click()
  const dialog = page.getByRole('dialog', { name: 'Excluir “Bosque Antigo”?' })
  await dialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Coleção excluída.', { exact: true }),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/lab\/editor$/)
})

test('REQ-164 e REQ-170: abas no cabeçalho e coleção escolhida na URL', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const tabs = page
    .getByRole('banner')
    .getByRole('tablist', { name: 'Seções do editor' })
  await expect(tabs.getByRole('tab')).toHaveText([
    'Coleções',
    'Habilidades',
    'Imagens',
    'Avatares',
  ])
  await expect(tabs.getByRole('tab', { name: 'Coleções' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await tabs.getByRole('tab', { name: 'Coleções' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/\?aba=habilidades$/)
  await expect(tabs.getByRole('tab', { name: 'Habilidades' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/\?aba=imagens$/)
  await expect(page.getByRole('region', { name: 'Imagens' })).toBeVisible()
  await expect(tabs.getByRole('tab', { name: 'Imagens' })).toBeFocused()

  await page.goto('/lab/editor?aba=xyz')
  await expect(tabs.getByRole('tab', { name: 'Coleções' })).toHaveAttribute(
    'aria-selected',
    'true',
  )

  await page.goto('/lab/editor?colecao=fixture')
  await expect(page.getByRole('combobox', { name: 'Coleção' })).toHaveValue(
    'Coleção de Teste',
  )
  await expect(
    page.getByRole('list', { name: 'Por tipo' }).getByText('Zona: 4'),
  ).toBeVisible()
})

test('REQ-24: alterações não salvas na coleção pedem confirmação ao sair', async ({
  page,
}) => {
  await page.goto('/lab')
  await page.getByRole('button', { name: 'Menu do laboratório' }).click()
  await page.getByRole('link', { name: 'Editor de conteúdo' }).click()
  await chooseCollection(page, /Coleção de Teste/)
  await page.getByRole('link', { name: 'Editar coleção' }).click()
  await page.getByLabel('Nome', { exact: true }).fill('Mudou')
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeEnabled()

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          !window.dispatchEvent(
            new Event('beforeunload', { cancelable: true }),
          ),
      ),
    )
    .toBe(true)
  await page.goBack()
  const dialog = page.getByRole('dialog', { name: 'Descartar alterações?' })
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByRole('button', { name: 'Continuar editando' }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/fixture$/)

  await page.getByRole('button', { name: 'Menu do laboratório' }).click()
  await page.getByRole('link', { name: 'Configurações' }).click()
  await expect(
    dialog.getByRole('button', { name: 'Continuar editando' }),
  ).toBeFocused()
  await dialog.getByRole('button', { name: 'Descartar' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Configurações' }),
  ).toBeVisible()
})

test('REQ-174: empilha os campos em tela estreita e mantém as ajudas junto às ações (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const id = page.getByLabel('Identificador')
  const name = page.getByLabel('Nome', { exact: true })
  await expect(id).toBeVisible()
  expect((await id.boundingBox())?.y).toBe((await name.boundingBox())?.y)
  await page.setViewportSize({ width: 480, height: 800 })
  expect((await name.boundingBox())!.y).toBeGreaterThan(
    (await id.boundingBox())!.y,
  )

  const help = page.getByRole('button', { name: 'Ajuda de Exportar' })
  await help.click()
  const dialog = page.getByRole('dialog', { name: 'Exportar' })
  await expect(dialog).toContainText('Você pode importar esse arquivo')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(help).toBeFocused()
})

test('REQ-25 / REQ-31: valida a coleção `fixture` como dimensão válida (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const section = page.getByRole('region', { name: 'Coleção de Teste' })
  await page
    .getByRole('button', { name: 'Validar como dimensão', exact: true })
    .click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('A coleção forma uma dimensão válida.', { exact: true }),
  ).toBeVisible()
  await expect(section.getByRole('list', { name: 'Problemas' })).toHaveCount(0)
})

test('REQ-26: exporta a coleção para {id}.json (MSW)', async ({ page }) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  expect((await download).suggestedFilename()).toBe('fixture.json')
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Coleção exportada.', { exact: true }),
  ).toBeVisible()
})

test('REQ-26, REQ-171 e REQ-191: importa coleção e fecha os problemas pelo teclado (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const section = page.getByRole('region', { name: 'Coleções' })
  const status = section.getByRole('status').first()
  const trigger = page.getByRole('button', { name: 'Importar coleção' })
  const dialog = page.getByRole('dialog', { name: 'Importar coleção' })
  const input = dialog.getByLabel('Arquivo da coleção')
  await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(dialog.getByRole('checkbox')).not.toBeChecked()

  await input.setInputFiles({
    name: 'ruim.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{isto não é json'),
  })
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('O arquivo não é um JSON válido.', { exact: true }),
  ).toBeVisible()

  await trigger.click()

  await input.setInputFiles({
    name: 'vazio.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  const problems = page.getByRole('dialog', { name: 'Problemas na importação' })
  await expect(
    problems.getByRole('list', { name: 'Problemas' }).getByRole('listitem'),
  ).toHaveText(['formatVersion: Versão do arquivo não suportada.'])
  await expect(problems.getByRole('button', { name: 'Fechar' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(problems).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await trigger.click()
  await input.setInputFiles({
    name: 'bosque.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ collection: { id: 'novo' }, cards: [] }),
    ),
  })
  await expect(status).toHaveText('Coleção importada: 1 cartas e 0 classes.')
  await expect(
    page.getByRole('heading', { name: 'Bosque Antigo' }),
  ).toBeVisible()
})
