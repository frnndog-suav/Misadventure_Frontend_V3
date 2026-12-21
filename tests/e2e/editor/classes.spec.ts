import { expect, test } from '@playwright/test'
import { observeAssetUpload } from './helpers'

test('REQ-241: envia nome e identificador de uma classe ainda não salva (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  await page.getByRole('button', { name: 'Nova classe' }).click()
  const form = page.getByRole('region', { name: 'Classe', exact: true })
  await form.getByLabel('Classe').selectOption('mage')
  await form.getByLabel('Nome', { exact: true }).fill('Maga de teste')
  const upload = await observeAssetUpload(page)
  await form.getByLabel('Enviar imagem').setInputFiles({
    name: 'arte-com-origem.png',
    mimeType: 'image/png',
    buffer: Buffer.from('arte'),
  })
  await expect(upload).toHaveAttribute(
    'data-asset-upload',
    JSON.stringify(['Maga de teste', 'mage']),
  )
  await expect(form.getByRole('combobox', { name: 'Arte' })).toHaveValue(
    `Lâmina de origem | fixture.lamina-de-origem | ID ${'3'.repeat(64)}.png`,
  )
})

test('REQ-32: lista as classes e abre uma publicada com "Classe" travada (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const classes = page.getByRole('region', { name: 'Classes' })
  const list = classes.getByRole('list', { name: 'Classes' })
  await expect(list.getByRole('button')).toHaveText([
    'Ladino · Publicada',
    'Guerreiro · Publicada',
  ])
  await list.getByRole('button', { name: 'Ladino · Publicada' }).click()
  const form = page.getByRole('region', { name: 'Classe', exact: true })
  await expect(form.getByRole('combobox', { name: 'Classe' })).toBeDisabled()
  await expect(form.getByLabel('Nome', { exact: true })).toHaveValue('Ladino')
  await expect(form.getByLabel('Carta 1')).toHaveValue(
    'fixture.dexterity-basic',
  )
})

test('REQ-32 / REQ-285: cria com pontos fortes e fracos, publica (erro do deck) e exclui uma classe (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  const classes = page.getByRole('region', { name: 'Classes' })
  await classes.getByRole('button', { name: 'Nova classe' }).click()
  const form = page.getByRole('region', { name: 'Classe', exact: true })
  const save = form.getByRole('button', { name: 'Salvar classe' })
  await expect(save).toBeDisabled()

  await form.getByLabel('Classe').selectOption({ label: 'Mago' })
  await form.getByLabel('Nome', { exact: true }).fill('Mago')
  const essentials = form.getByRole('group', { name: 'Atributos essenciais' })
  await essentials.getByRole('button', { name: 'Adicionar' }).click()
  await essentials
    .getByLabel('Atributo essencial 1')
    .selectOption({ label: 'Inteligência' })
  for (const label of [
    'Ataque',
    'Defesa',
    'Precisão',
    'Esquiva',
    'Celeridade',
    'Perfuração',
    'Reflexão',
  ]) {
    await form.getByLabel(label, { exact: true }).fill('1')
  }
  const deck = form.getByRole('group', { name: 'Deck pré-pronto' })
  await deck.getByRole('button', { name: 'Adicionar' }).click()
  await deck.getByLabel('Carta 1').fill('bosque.forca-bruta')
  await deck.getByLabel('Cópias 1').fill('60')
  for (const [name, text] of [
    ['Pontos fortes', 'Alcance'],
    ['Pontos fracos', 'Defesa baixa'],
  ]) {
    const group = form.getByRole('group', { name })
    await group.getByText('Adicionar').click()
    await group.getByRole('textbox').fill(text)
    await group.getByText('Adicionar').click()
    await group.getByRole('textbox').last().fill('   ')
  }
  const creation = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().endsWith('/collections/fixture/classes'),
  )
  await save.click()
  expect((await creation).postDataJSON()).toMatchObject({
    strengths: ['Alcance'],
    weaknesses: ['Defesa baixa'],
  })
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Classe salva.', { exact: true }),
  ).toBeVisible()

  await form.getByRole('button', { name: 'Publicar classe' }).click()
  await page
    .getByRole('dialog', { name: 'Publicar “Mago”?' })
    .getByRole('button', { name: 'Publicar' })
    .click()
  await expect(
    form.getByText('O deck pré-pronto não cumpre a trava da classe.'),
  ).toBeVisible()

  await form.getByRole('button', { name: 'Excluir classe' }).click()
  await page
    .getByRole('dialog', { name: 'Excluir “Mago”?' })
    .getByRole('button', { name: 'Excluir' })
    .click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Classe excluída.', { exact: true }),
  ).toBeVisible()
  await expect(form).toHaveCount(0)
})

test('REQ-285: carrega e remove pontos da classe publicada (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  await page.getByRole('button', { name: 'Guerreiro · Publicada' }).click()
  await expect(page.getByLabel('Ponto forte 1')).toHaveValue(
    'Aguenta a linha de frente.',
  )
  await expect(page.getByLabel('Ponto fraco 1')).toHaveValue(
    'Pouca defesa contra magia.',
  )
  await page
    .getByRole('group', { name: 'Pontos fortes' })
    .getByText('Remover')
    .first()
    .click()
  await expect(page.getByLabel('Ponto forte 1')).toHaveValue(
    'Dano alto corpo a corpo.',
  )
})

test('REQ-32: alteração não salva da classe pergunta antes de trocar (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  await page.getByRole('button', { name: 'Ladino · Publicada' }).click()
  const form = page.getByRole('region', { name: 'Classe', exact: true })
  await form.getByLabel('Nome', { exact: true }).fill('Ladrão')
  await page.getByRole('button', { name: 'Guerreiro · Publicada' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Descartar alterações?' }),
  ).toContainText('As alterações desta classe ainda não foram salvas.')
})

test('REQ-218: a classe tem descrição, afinidades e arte, e a coleção tem "Capa" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor/colecoes/fixture')
  await page.getByRole('button', { name: 'Ladino · Publicada' }).click()
  const form = page.getByRole('region', { name: 'Classe', exact: true })
  await expect(form.getByLabel('Descrição', { exact: true })).toBeVisible()
  await expect(
    form.getByLabel('Texto de ambientação', { exact: true }),
  ).toBeVisible()
  await expect(form.getByLabel('Afinidade: Destreza')).toBeVisible()
  await expect(form.getByRole('combobox', { name: 'Arte' })).toHaveValue(
    'Sem arte',
  )
  await expect(page.getByRole('combobox', { name: 'Capa' })).toHaveValue(
    'Sem capa',
  )
})
