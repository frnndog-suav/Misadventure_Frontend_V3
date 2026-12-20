import { expect, test } from '@playwright/test'
import { chooseCollection, newCard, openCard } from './helpers'

test('REQ-21 e REQ-187: cria um rascunho de atributo e volta à coleção (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Atributo')

  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  await expect(form.getByText('Situação: Rascunho')).toBeVisible()
  await expect(save).toBeDisabled()

  await form.getByLabel('Identificador').fill('forca')
  await form.getByLabel('Nome', { exact: true }).fill('Força')
  await form.getByLabel('Raridade').selectOption({ label: 'Comum' })
  await form
    .getByLabel('Tipo', { exact: true })
    .selectOption({ label: 'Básica' })
  const attributes = form.getByRole('group', { name: 'Atributos' })
  await attributes.getByRole('button', { name: 'Adicionar' }).click()
  await attributes.getByLabel('Atributo 1').selectOption({ label: 'Força' })
  await expect(form.getByText('Id: fixture.forca')).toBeVisible()

  await save.focus()
  await expect(page.getByRole('tooltip')).toContainText('Editor')
  await save.click()
  await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
  const toast = page.getByRole('region', {
    name: 'Notificações do laboratório',
  })
  await expect(toast.getByRole('status')).toHaveText('Rascunho salvo.')
  const { x, y, width } = (await toast.boundingBox())!
  expect(y).toBeLessThan(40)
  expect(page.viewportSize()!.width - x - width).toBeLessThan(40)
})

test('REQ-21: CONTENT_INVALID liga o texto ao campo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Atributo')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form.getByLabel('Identificador').fill('forca-sorte')
  await form.getByLabel('Nome', { exact: true }).fill('Força')
  await form.getByLabel('Raridade').selectOption({ label: 'Comum' })
  await form
    .getByLabel('Tipo', { exact: true })
    .selectOption({ label: 'Básica' })
  const attributes = form.getByRole('group', { name: 'Atributos' })
  await attributes.getByRole('button', { name: 'Adicionar' }).click()
  await attributes.getByLabel('Atributo 1').selectOption({ label: 'Força' })
  await form.getByRole('button', { name: 'Salvar rascunho' }).click()

  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Conteúdo inválido.', { exact: true }),
  ).toBeVisible()
  await expect(attributes).toHaveAccessibleDescription(
    'Carta básica tem exatamente 1 atributo.',
  )
  const toast = page.getByRole('region', {
    name: 'Notificações do laboratório',
  })
  await expect(toast).toContainText(
    'Atributos: Carta básica tem exatamente 1 atributo.',
  )
  await expect(toast).not.toContainText('attributes')
})

test('REQ-24 e REQ-164: carta com alterações pergunta antes de voltar à coleção (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Força · Atributo · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(form.getByLabel('Identificador')).toHaveAttribute('readonly', '')
  await form.getByLabel('Nome', { exact: true }).fill('Mudou')

  await page.getByRole('link', { name: 'Voltar à coleção' }).click()
  const dialog = page.getByRole('dialog', { name: 'Descartar alterações?' })
  await expect(dialog).toContainText(
    'As alterações desta carta ainda não foram salvas.',
  )
  await dialog.getByRole('button', { name: 'Descartar' }).click()
  await expect(page).toHaveURL(/\/lab\/editor\?colecao=fixture$/)
  await expect(
    page.getByRole('region', { name: 'Cartas' }).getByRole('list'),
  ).toBeVisible()
})

test('REQ-21: cria um equipamento com refino (MSW)', async ({ page }) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Equipamento')

  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  await expect(save).toBeDisabled()

  await form.getByLabel('Identificador').fill('espada')
  await form.getByLabel('Nome', { exact: true }).fill('Espada')
  await form.getByLabel('Raridade').selectOption({ label: 'Comum' })
  await form.getByLabel('Slot').selectOption({ label: 'Arma' })

  await form.getByLabel('Refino').check()
  await expect(save).toBeDisabled()
  await form.getByLabel('Nível máximo', { exact: true }).fill('3')
  await expect(save).toBeEnabled()

  await save.click()
  await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByRole('status'),
  ).toHaveText('Rascunho salvo.')
})

test('REQ-21: abre um item da lista com os valores recebidos (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('region', { name: 'Cartas' })
    .getByRole('button', { name: 'Poção de Cura · Item · Publicada' })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(form.getByLabel('Identificador')).toHaveValue('healing-potion')
  await expect(form.getByLabel('Categoria')).toHaveValue('consumable')
  await expect(
    form.getByRole('region', { name: 'Etiquetas' }).getByRole('listitem'),
  ).toContainText('poção')
  await expect(form.getByRole('group', { name: 'Efeitos' })).toContainText(
    'Recupera 5 de vida.',
  )
})

test('REQ-21: cria um evento de combate com um inimigo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento de combate')

  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  await form.getByLabel('Identificador').fill('emboscada')
  await form.getByLabel('Título').fill('Emboscada')
  await form.getByLabel('Coisa boa', { exact: true }).fill('Vitória.')
  await form.getByLabel('Coisa ruim', { exact: true }).fill('Derrota.')
  await form
    .getByRole('group', { name: 'Inimigos' })
    .getByRole('button', { name: 'Adicionar' })
    .last()
    .click()
  await expect(save).toBeDisabled()
  await form.getByLabel('Nome do inimigo 1').fill('Bandido')
  await form
    .getByRole('group', { name: 'Tipos do inimigo 1' })
    .getByLabel('Humanoide')
    .check()
  await form.getByLabel('Criatura do inimigo 1').fill('Humano')
  await form
    .getByLabel('Categoria do inimigo 1')
    .selectOption({ label: 'Comum' })
  await form.getByLabel('Vida do inimigo 1').fill('5')
  await form
    .getByLabel('Comportamento do inimigo 1')
    .selectOption({ label: 'Caçador' })
  await expect(save).toBeEnabled()
  await save.click()
  await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByRole('status'),
  ).toHaveText('Rascunho salvo.')
})

test('REQ-21: abre um evento aleatório da lista com os valores recebidos (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('region', { name: 'Cartas' })
    .getByRole('button', {
      name: 'Viajante Ferido · Evento aleatório · Publicada',
    })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(form.getByLabel('Identificador')).toHaveValue('wounded-traveler')
  await expect(form.getByRole('region', { name: 'Requisitos' })).toContainText(
    'Possuir uma Poção de Cura.',
  )
  await expect(form.getByLabel('Sem fuga')).not.toBeChecked()
})

test('REQ-23 e REQ-187: publica carta nova, duplica e exclui uma carta (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Atributo')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const publish = form.getByRole('button', { name: 'Publicar' })
  await expect(publish).toBeDisabled()
  await form.getByLabel('Identificador').fill('forca')
  await form.getByLabel('Nome', { exact: true }).fill('Força')
  await form.getByLabel('Raridade').selectOption({ label: 'Comum' })
  await form
    .getByLabel('Tipo', { exact: true })
    .selectOption({ label: 'Básica' })
  const attributes = form.getByRole('group', { name: 'Atributos' })
  await attributes.getByRole('button', { name: 'Adicionar' }).click()
  await attributes.getByLabel('Atributo 1').selectOption({ label: 'Força' })
  await publish.hover()
  await expect(page.getByRole('tooltip')).toContainText('catálogo e no jogo')
  await publish.click()
  const publishDialog = page.getByRole('dialog', { name: 'Publicar “Força”?' })
  await expect(
    publishDialog.getByRole('button', { name: 'Cancelar' }),
  ).toBeFocused()
  await publishDialog.getByRole('button', { name: 'Publicar' }).click()
  await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByRole('status'),
  ).toHaveText('Carta publicada.')
  await openCard(page, 'Força · Atributo · Publicada')

  await form.getByRole('button', { name: 'Duplicar' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Cópia criada.', { exact: true }),
  ).toBeVisible()
  await expect(form.getByLabel('Identificador')).toHaveValue(
    'forca-bruta-copia',
  )
  await expect(form.getByText('Situação: Rascunho')).toBeVisible()

  await form.getByRole('button', { name: 'Excluir carta' }).click()
  const deleteDialog = page.getByRole('dialog', {
    name: 'Excluir “Força Bruta”?',
  })
  await expect(deleteDialog).toContainText(
    'A carta será apagada. Não dá para desfazer.',
  )
  await deleteDialog.getByRole('button', { name: 'Excluir' }).click()
  await expect(form).toHaveCount(0)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta excluída.', { exact: true }),
  ).toBeVisible()
})

test('REQ-31 e REQ-193: abre a Carta de Dimensão e escolhe a forma das setas pelo teclado (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const form = page.getByRole('region', { name: 'Carta', exact: true })

  await openCard(page, 'Dimensão de Teste · Dimensão · Publicada')
  await expect(form.getByLabel('Ordem de lançamento')).toHaveValue('1')
  await expect(form.getByLabel('Zona de chegada')).toHaveValue('Porto Cinzento')

  await openCard(page, 'Bosque Sussurrante · Zona · Publicada')
  const arrows = form.getByRole('group', { name: 'Setas de conexão' })
  await expect(arrows).toContainText('Opostas')
  // T-228: os lados gravados (arrowSides) voltam marcados.
  await expect(arrows.getByRole('button', { name: 'Norte' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(arrows.getByRole('button', { name: 'Leste' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await arrows.getByRole('button', { name: 'Leste' }).press('Space')
  await arrows.getByRole('button', { name: 'Sul' }).press('Space')
  await expect(arrows).toContainText('Vizinhas')
  await expect(arrows.getByRole('button', { name: 'Sul' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
})

test('REQ-193: ajuda das ações e do Mercado por foco e hover (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Porto Cinzento · Zona · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const mandatory = form.getByRole('group', { name: 'Ações obrigatórias' })
  await expect(
    mandatory.getByRole('checkbox', { name: 'Movimentar' }),
  ).toBeDisabled()
  await mandatory.locator('label').filter({ hasText: 'Movimentar' }).focus()
  await expect(page.getByRole('tooltip')).toContainText('travessias')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await form.getByLabel('Vende singles').hover()
  await expect(page.getByRole('tooltip')).toContainText('cartas avulsas')
  await form.getByRole('button', { name: 'Ajuda sobre Estoque' }).focus()
  await expect(
    page.getByRole('tooltip', { name: /preço de estoque/ }),
  ).toBeVisible()
})

test('REQ-193: reabre estoque reordenado e serviços reativados vazios (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const title = 'Porto Cinzento · Zona · Publicada'
  await openCard(page, title)
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const stock = form.getByRole('group', { name: 'Estoque', exact: true })
  await stock
    .getByRole('listitem')
    .nth(1)
    .getByRole('button', { name: 'Subir' })
    .click()
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  const back = page.getByRole('link', { name: 'Voltar à coleção' })
  await save.click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  await back.click()
  await expect(
    page.getByRole('list', { name: 'Cartas', exact: true }),
  ).toBeVisible()
  await openCard(page, title)
  await expect(stock.getByLabel('Carta 1')).toHaveValue('Flechas')
  await expect(stock.getByLabel('Carta 2')).toHaveValue('Poção de Cura')

  for (const action of ['Ir ao Mercado', 'Ir ao Ferreiro']) {
    await form.getByLabel(action).uncheck()
    await form.getByLabel(action).check()
  }
  await save.click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  await back.click()
  await expect(
    page.getByRole('list', { name: 'Cartas', exact: true }),
  ).toBeVisible()
  await openCard(page, title)
  await expect(form.getByLabel('Vende singles')).not.toBeChecked()
  await expect(stock.getByRole('listitem')).toHaveCount(0)
  await expect(
    form.getByRole('group', { name: 'Encantamentos' }).getByRole('listitem'),
  ).toHaveCount(0)
})

test('REQ-188: cadastra uma missão sem sair do formulário de zona (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Zona')
  const zone = page.getByRole('region', { name: 'Carta', exact: true })
  await zone.getByLabel('Título', { exact: true }).fill('Zona em edição')
  const deck = zone.getByRole('group', { name: 'Deck de missões' })
  await deck.getByRole('button', { name: 'Adicionar' }).click()
  await deck.getByLabel('Missão 1').click()
  await deck.getByRole('button', { name: 'Cadastrar missão' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cadastrar missão' })
  await dialog.getByLabel('Identificador').fill('ajuda-t185')
  await dialog.getByLabel('Título', { exact: true }).fill('Ajuda no Porto')
  await dialog.getByLabel('Resumo', { exact: true }).fill('Socorra o viajante')
  await dialog
    .getByRole('group', { name: 'Etapas da missão' })
    .getByRole('button', { name: 'Adicionar' })
    .click()
  const stage = page.getByRole('dialog', { name: 'Adicionar etapa' })
  await stage
    .getByLabel('Tipo de etapa', { exact: true })
    .selectOption('randomEvent')
  await stage
    .getByLabel('Texto da etapa', { exact: true })
    .fill('Ajude o viajante')
  await stage
    .getByLabel('Identificar destino por', { exact: true })
    .selectOption('zoneTitle')
  await stage
    .getByLabel('Título da zona de destino', { exact: true })
    .fill('Porto')
  await stage
    .getByLabel('ID do evento da coleção', { exact: true })
    .fill('fixture.wounded-traveler')
  await stage.getByRole('button', { name: 'Concluir' }).click()
  await expect(stage).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(zone.getByLabel('Título', { exact: true })).toHaveValue(
    'Zona em edição',
  )
  await deck
    .getByRole('textbox', { name: 'Missão 1', exact: true })
    .fill('fixture.ajuda-t185')
  await deck
    .getByRole('button', { name: /Ajuda no Porto.*fixture\.ajuda-t185/ })
    .click()
  await expect(deck.getByLabel('Missão 1')).toHaveValue('Ajuda no Porto')
})

test('REQ-194: navega pelo modal de efeito em janela estreita', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('button', { name: 'Tônico de Força · Item · Publicada' })
    .dblclick()
  const effects = page.getByRole('group', { name: 'Efeitos', exact: true })
  const edit = effects.getByRole('button', { name: 'Editar' })
  await edit.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Editar efeito' })
  await expect(dialog.getByLabel('Texto', { exact: true })).toBeFocused()
  expect((await dialog.boundingBox())?.width).toBeGreaterThan(512)
  await page.setViewportSize({ width: 360, height: 640 })
  expect((await dialog.boundingBox())?.width).toBeLessThan(360)
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Avançar' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    dialog.getByLabel('Tipo de gatilho', { exact: true }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(edit).toBeFocused()
})

test('REQ-55: edita e salva o efeito estruturado (MSW)', async ({ page }) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('button', { name: 'Tônico de Força · Item · Publicada' })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  const effects = form.getByRole('group', { name: 'Efeitos', exact: true })

  await effects.getByRole('button', { name: 'Editar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog
    .getByLabel('Texto', { exact: true })
    .fill('+4 de Ataque durante 2 vezes suas.')
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  await expect(
    dialog.getByLabel('Tipo de gatilho', { exact: true }),
  ).toHaveValue('none')
  await expect(dialog.getByLabel('Tipo de custo', { exact: true })).toHaveValue(
    'consumeSelf',
  )
  await dialog.getByLabel('Ativação · quantidade').fill('4')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  const request = page.waitForRequest(
    (request) =>
      request.method() === 'PUT' &&
      new URL(request.url()).pathname ===
        '/lab/content/cards/fixture.strength-tonic',
  )
  await save.click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  expect((await request).postDataJSON()).toMatchObject({
    effects: [
      {
        text: '+4 de Ataque durante 2 vezes suas.',
        trigger: null,
        cost: [{ kind: 'consumeSelf' }],
        activation: [
          {
            kind: 'modifierFlat',
            changes: [{ modifier: 'attack', amount: 4 }],
          },
        ],
        duration: { kind: 'forOwnTurns', turns: 2 },
        mark: 'buff',
      },
    ],
  })
})

test('REQ-49: ferramenta do item e decks de recompensas da dimensão (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const form = page.getByRole('region', { name: 'Carta', exact: true })

  await openCard(page, 'Vara de Pesca · Item · Publicada')
  await expect(form.getByLabel('Tipo de ferramenta')).toHaveValue('fishing-rod')
  const zones = form.getByRole('group', { name: 'Vasculha em' })
  await expect(zones.getByLabel('Costeira')).toBeChecked()
  await expect(zones.getByLabel('Montanhosa')).not.toBeChecked()
  await expect(form.getByLabel('Coletada com')).toHaveValue('')

  await openCard(page, 'Dimensão de Teste · Dimensão · Publicada')
  const decks = form.getByRole('group', { name: 'Decks de recompensas' })
  await expect(decks.getByLabel('Tipo de zona do deck 1')).toHaveValue('urban')
  const deckCards = decks.getByRole('group', { name: 'Cartas do deck 1' })
  await expect(
    deckCards.getByLabel('Carta 1 do deck 1', { exact: true }),
  ).toHaveValue('fixture.silver-fish')
  await deckCards.getByLabel('Cópias da carta 1 do deck 1').fill('2')
  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
})

test('REQ-72: item e zona têm os campos do mercado (MSW)', async ({ page }) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Flechas · Item · Publicada')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  await expect(preview.locator('.ma-item-background')).toHaveCSS(
    'animation-duration',
    '60s',
  )
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(form.getByLabel('Preço de estoque')).toHaveValue('3')
  await expect(form.getByLabel('Lote')).toHaveValue('10')
  await expect(form.getByLabel('Coleção do booster')).toBeVisible()

  await openCard(page, 'Porto Cinzento · Zona · Publicada')
  await expect(form.getByLabel('Ir ao Mercado')).toBeChecked()
  await expect(form.getByLabel('Vende singles')).toBeChecked()
  await expect(form.getByLabel('Carta 1')).toHaveValue('Poção de Cura')
  await form.getByLabel('Ir ao Mercado').uncheck()
  await expect(form.getByLabel('Vende singles')).toHaveCount(0)
})

test('REQ-78: equipamento, item e zona têm os campos do ferreiro (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const form = page.getByRole('region', { name: 'Carta', exact: true })

  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const materials = form.getByRole('group', { name: 'Materiais' })
  await expect(
    materials.getByRole('row', { name: /fixture.iron-ore/ }),
  ).toContainText('1')
  const slots = form.getByRole('group', { name: 'Slots' })
  await expect(slots.getByRole('row', { name: /Elemento/ })).toContainText('2')

  // REQ-225: "Editar" abre o modal, "Concluir" grava na tabela; "Remover" pede confirmação.
  await materials.getByRole('button', { name: 'Editar' }).click()
  const editor = page.getByRole('dialog', { name: 'Editar material' })
  await editor.getByLabel('Quantidade 1', { exact: true }).fill('3')
  await editor.getByRole('button', { name: 'Concluir' }).click()
  await expect(
    materials.getByRole('row', { name: /fixture.iron-ore/ }),
  ).toContainText('3')
  await materials.getByRole('button', { name: 'Remover' }).click()
  await page.getByRole('button', { name: 'Confirmar remoção' }).click()
  await expect(
    materials.getByRole('row', { name: /fixture.iron-ore/ }),
  ).toHaveCount(0)

  await openCard(page, 'Projeto: Espada Curta · Item · Publicada')
  await expect(form.getByLabel('Receita')).toBeChecked()
  await expect(form.getByLabel('Equipamento criado')).toHaveValue(
    'fixture.short-sword',
  )
  await expect(form.getByLabel('Ouro')).toHaveValue('15')

  await openCard(page, 'Porto Cinzento · Zona · Publicada')
  await expect(form.getByLabel('Ir ao Ferreiro')).toBeChecked()
  const first = form.getByRole('group', {
    name: 'Encantamento 1 · Fio de Brasa',
  })
  await expect(first.getByLabel('Identificador do encantamento 1')).toHaveValue(
    'ember-edge',
  )
  await expect(first.getByLabel('Elemento')).toHaveValue('fire')
  await expect(first.getByLabel('Bônus (%)')).toHaveValue('10')
  await form.getByLabel('Ir ao Ferreiro').uncheck()
  await expect(form.getByRole('group', { name: 'Encantamentos' })).toHaveCount(
    0,
  )
})

test('REQ-83: cria uma montaria e edita o Estábulo da zona (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const form = page.getByRole('region', { name: 'Carta', exact: true })

  await openCard(page, 'Mina Velha · Zona · Publicada')
  const stable = form
    .getByRole('group', { name: 'Mercado' })
    .getByRole('group', { name: 'Estábulo' })
  await expect(stable.getByLabel('Montaria 1')).toHaveValue('Cavalo de Arado')

  await newCard(page, 'Montaria')
  await form.getByLabel('Identificador').fill('ponei')
  await form.getByLabel('Nome', { exact: true }).fill('Pônei')
  await form.getByLabel('Raridade').selectOption({ label: 'Comum' })
  await form.getByRole('group', { name: 'Tipos' }).getByLabel('Fera').check()
  await form.getByLabel('Criatura', { exact: true }).fill('Pônei')

  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByRole('status'),
  ).toHaveText('Rascunho salvo.')
})

test('REQ-91: edita a conclusão e o chefe final', async ({ page }) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('button', { name: 'Dimensão de Teste · Dimensão · Publicada' })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(form.getByLabel('Zona de conclusão')).toHaveValue('Mina Velha')
  await expect(form.getByLabel('Item de conclusão 1')).toHaveValue(
    'fixture.shard',
  )
  await form.getByLabel('Tem chefe final').check()
  await expect(form.getByLabel('Título do chefe final')).toBeVisible()
  const enemies = form.getByRole('group', { name: 'Inimigos do chefe final' })
  await enemies.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(
    form.getByLabel('Vida do inimigo 1 do chefe final'),
  ).toBeVisible()
  await form.getByLabel('Tem chefe final').uncheck()
  const zone = form.getByLabel('Zona de conclusão')
  await zone.fill('Nenhuma')
  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(zone).toHaveAccessibleDescription(
    'O título da zona de conclusão não existe na coleção.',
  )
  await zone.fill('Mina Velha')
  await form.getByLabel('Ouro do prêmio máximo').fill('125')
  const request = page.waitForRequest(
    (req) =>
      req.method() === 'PUT' && req.url().endsWith('/fixture.test-dimension'),
  )
  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  expect((await request).postDataJSON().completion.grandPrize.gold).toBe(125)
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  await openCard(page, 'Fragmento · Item · Publicada')
  await expect(
    form.getByLabel('Item de conclusão', { exact: true }),
  ).toBeChecked()
})

test('REQ-157 e REQ-177: escolhe a arte da carta, vê ampliada e salva (MSW)', async ({
  page,
}) => {
  const red = `${'1'.repeat(64)}.png`
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 2
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  await page.context().route(`**/test-assets/${red}`, (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(png, 'base64'),
    }),
  )
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('region', { name: 'Cartas' })
    .getByRole('button', {
      name: 'Lâmina do Crepúsculo · Equipamento · Publicada',
    })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const art = form.getByLabel('Arte', { exact: true })
  await expect(art).toHaveValue('Sem arte')

  await art.fill('lamina')
  await form
    .getByRole('option', { name: `Lâmina do Crepúsculo | ID ${red}` })
    .click()
  const image = page.getByRole('img', { name: 'Arte da carta' })
  await expect(image).toHaveAttribute('src', `/test-assets/${red}`)
  await expect(image).toHaveCSS('object-fit', 'contain')
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBe(4)
  expect((await image.boundingBox())!.x).toBeGreaterThan(
    (await form.locator('.lab-card-fields').boundingBox())!.x,
  )

  const trigger = page.getByRole('button', { name: 'Ampliar arte da carta' })
  const dialog = page.getByRole('dialog', {
    name: 'Carta ampliada: Lâmina do Crepúsculo',
  })
  await image.click({ button: 'right' })
  await expect(dialog.getByRole('img')).toHaveCSS('object-fit', 'contain')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.press('Shift+F10')
  await expect(dialog).toBeVisible()
  await dialog.click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  await form.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  await expect(art).toHaveValue('Lâmina do Crepúsculo')
})

test('REQ-177: envia arte, consulta Criatura e confirma troca de tipo e aba (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const slug = form.getByLabel('Identificador')
  const art = form.getByLabel('Arte', { exact: true })
  const upload = form.getByLabel('Enviar imagem')
  const dialog = page.getByRole('dialog', { name: 'Descartar alterações?' })
  const red = `${'1'.repeat(64)}.png`

  await slug.fill('pendente')
  // REQ-219: ícone de ajuda em imagem, texto no tooltip ao passar o mouse.
  const creatureHelp = form.getByRole('button', {
    name: 'Ajuda sobre Criatura',
  })
  await expect(creatureHelp.locator('img')).toHaveAttribute('src', /help/)
  await creatureHelp.hover()
  await expect(page.getByRole('tooltip')).toContainText('Rato-leão-pombo')
  await upload.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(art).toHaveValue('Lâmina do Crepúsculo')
  await expect(page.getByRole('img', { name: 'Arte da carta' })).toBeVisible()
  await upload.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x'),
  })
  await expect(form.getByRole('alert')).toHaveText('A imagem passa de 2 MB.')
  await expect(art).toHaveValue('Lâmina do Crepúsculo')

  const types = page.getByRole('group', { name: 'Tipo da nova carta' })
  const attribute = types.getByRole('button', { name: 'Atributo' })
  await attribute.click()
  await dialog.getByRole('button', { name: 'Descartar' }).click()
  await expect(attribute).toHaveAttribute('aria-pressed', 'true')
  await expect(slug).toHaveValue('')
  await expect(art).toHaveCount(0)

  await slug.fill('outro')
  const images = page.getByRole('tab', { name: 'Imagens' })
  await images.click()
  await dialog.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(slug).toHaveValue('outro')
  await images.click()
  await dialog.getByRole('button', { name: 'Descartar' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Imagens' })
      .getByRole('img', { name: red }),
  ).toBeVisible()
})

test('REQ-199 e REQ-200: adiciona etiqueta e modificador pelas listas editáveis (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await page
    .getByRole('region', { name: 'Cartas' })
    .getByRole('button', {
      name: 'Lâmina do Crepúsculo · Equipamento · Publicada',
    })
    .dblclick()
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const tags = form.getByRole('region', { name: 'Etiquetas' })
  await tags.getByRole('button', { name: 'Adicionar etiqueta' }).click()
  await tags.getByLabel('Nome da etiqueta').fill('espada')
  await tags.getByRole('button', { name: 'Confirmar' }).click()
  await expect(tags.getByRole('alert')).toHaveText(
    'Já existe uma etiqueta com este nome.',
  )
  await tags.getByLabel('Nome da etiqueta').fill('aço')
  await tags.getByLabel('Nome da etiqueta').press('Enter')
  await expect(tags.getByRole('listitem')).toHaveCount(3)

  const modifiers = form.getByRole('region', { name: 'Modificadores' })
  await modifiers.getByRole('button', { name: 'Adicionar modificador' }).click()
  await expect(modifiers.getByRole('radio', { name: 'Ataque' })).toHaveCount(0)
  await modifiers.getByRole('radio', { name: 'Defesa' }).check()
  await modifiers
    .getByRole('textbox', { name: 'Valor do modificador' })
    .fill('2')
  await modifiers.getByRole('button', { name: 'Confirmar' }).click()
  await expect(modifiers.getByRole('listitem')).toHaveCount(3)
  await expect(modifiers.getByRole('listitem').first()).toContainText(
    'Principal',
  )
})

test('REQ-201: a habilidade tem seções, "?" nos campos e descrição sem alça', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  await page
    .getByRole('group', { name: 'Habilidades', exact: true })
    .getByRole('button', { name: 'Adicionar' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Adicionar habilidade' })
  await expect(
    dialog.getByRole('region', { name: 'Números e custo' }),
  ).toBeVisible()
  const text = dialog.getByLabel('Texto', { exact: true })
  await expect(text).toHaveCSS('resize', 'none')
  expect((await text.boundingBox())?.height).toBeGreaterThan(150)
  await expect(dialog.getByRole('button', { name: 'Concluir' })).toBeDisabled()
  await dialog.getByLabel('Nome', { exact: true }).fill('Golpe')
  await text.fill('Ataca o oponente.')
  await dialog.getByRole('button', { name: 'Ajuda: Nome' }).focus()
  await expect(page.getByRole('tooltip')).toContainText('Exemplo')
  await expect(dialog.getByRole('button', { name: 'Concluir' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(dialog).toBeHidden()
})

test('REQ-204: encantamento do equipamento explicado com "?" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Equipamento')
  await expect(
    page.getByText(/Define se este equipamento pode ser encantado/),
  ).toBeVisible()
  await page.getByRole('checkbox', { name: 'Encantamento' }).check()
  await page.getByRole('button', { name: 'Ajuda: Ajuste de preço' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Ajuda: Ajuste de preço' }),
  ).toContainText('Mercado')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ajuda: Coletada com' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Ajuda: Coletada com' }),
  ).toContainText('Vasculhar')
})

test('REQ-205: evento aleatório com seção de regras executáveis e raridade explicada (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento aleatório')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await expect(
    form.getByRole('button', { name: 'Configurar regras executáveis' }),
  ).toHaveCount(0)
  const requirements = form.getByRole('region', { name: 'Requisitos' })
  await requirements
    .getByRole('button', { name: 'Adicionar requisito' })
    .click()
  await form.getByLabel('Texto do requisito').fill('Ter uma corda.')
  await form.getByLabel('Texto do requisito').press('Enter')
  await expect(requirements).toContainText('Ter uma corda.')
  await form.getByRole('checkbox', { name: 'Usar regras executáveis' }).check()
  await expect(
    form.getByRole('group', { name: 'Requisitos executáveis' }),
  ).toBeVisible()
  await expect(form.getByLabel('Título')).toBeVisible()
})

test('REQ-205: a raridade do item explica a opção escolhida (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Item')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form.getByLabel('Raridade').selectOption({ label: 'Lendária' })
  await expect(form).toContainText('maior preço base')
})

test('REQ-224: a prévia acompanha o formulário e as ajudas citam o README (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lâmina do Crepúsculo · Equipamento · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  await expect(preview).toContainText('Lâmina do Crepúsculo')
  await form.getByLabel('Nome', { exact: true }).fill('Lâmina Nova')
  await expect(preview).toContainText('Lâmina Nova')

  await page.getByRole('button', { name: 'Ajuda: Pico mínimo' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Ajuda: Pico mínimo' }),
  ).toContainText('Regras 5.1')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ajuda: publicação' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Ajuda: publicação' }),
  ).toContainText('Regras 27')
})

test('REQ-230: a tela se divide ao meio e a prévia aparece já na carta nova (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Item')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  await expect(preview).toContainText('Sem título')
  await expect(preview.locator('.ma-item-background')).toHaveCSS(
    'animation-duration',
    '60s',
  )
  await form.getByLabel('Nome', { exact: true }).fill('Poção Nova')
  await expect(preview).toContainText('Poção Nova')
  const left = await form.boundingBox()
  const right = await preview.boundingBox()
  if (left === null || right === null) throw new Error('sem caixa')
  expect(right.x).toBeGreaterThanOrEqual(left.x + left.width - 1)
  expect(Math.abs(left.width - right.width)).toBeLessThan(40)
})

test('REQ-231: a habilidade tem quatro seções, custo da habilidade e texto da opção escolhida (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  await page
    .getByRole('group', { name: 'Habilidades', exact: true })
    .getByRole('button', { name: 'Adicionar' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Adicionar habilidade' })
  await expect(dialog.getByRole('list', { name: 'Etapas' })).toHaveCount(0)
  await dialog.getByLabel('Nome', { exact: true }).fill('Golpe')
  await dialog.getByLabel('Texto', { exact: true }).fill('Ataca o oponente.')
  await dialog.getByLabel('Habilidade executável', { exact: true }).check()
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('golpe')
  const form = dialog.getByLabel('Forma', { exact: true })
  const target = dialog.getByLabel('Alvo', { exact: true })
  const [formBox, targetBox] = await Promise.all([
    form.boundingBox(),
    target.boundingBox(),
  ])
  expect(targetBox!.y).toBeGreaterThan(formBox!.y + formBox!.height - 1)
  expect(formBox!.height).toBeGreaterThanOrEqual(36)
  await form.selectOption('area')
  await expect(dialog.getByText(/todos os inimigos.*README 17.4/)).toBeVisible()
  await expect(
    dialog.getByLabel('Tipo de custo da habilidade', { exact: true }),
  ).toHaveValue('none')
  await dialog
    .getByLabel('Tipo de custo da habilidade', { exact: true })
    .selectOption('spendVigor')
  await expect(dialog.getByText(/gasta vigor/i)).toBeVisible()
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(dialog).toBeHidden()
})

test('REQ-263: as tabelas "Materiais" e "Slots" ocupam a largura do grupo (MSW)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: 1440 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  for (const name of ['Materiais', 'Slots']) {
    const list = page.getByRole('group', { name, exact: true })
    const [table, region] = await Promise.all([
      list.getByRole('table').boundingBox(),
      list.getByRole('region', { name }).boundingBox(),
    ])
    expect(table!.width).toBeGreaterThanOrEqual(region!.width - 4)
  }
})

test('REQ-263: ícones de modificador da lateral sem quadro, glifo 1,5× e com filtro (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  const icon = preview.locator('.ma-modifier-icons .modifier-icon').first()
  await expect(icon).toBeVisible()
  await expect(icon.locator('.modifier-icon__frame')).toBeHidden()
  await expect(icon.locator('.modifier-icon__veil')).toBeHidden()
  const glyph = icon.locator('.modifier-icon__glyph')
  await expect(glyph).toHaveCSS('filter', /brightness\(1\.7\)/)
  const [box, glyphBox] = await Promise.all([
    icon.boundingBox(),
    glyph.boundingBox(),
  ])
  expect(glyphBox!.width / box!.width).toBeCloseTo(0.75, 1)
})

test('REQ-236, REQ-232: a tabela de habilidades ocupa a largura e "Ver" mostra cada campo com o valor logo abaixo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  await list.getByRole('button', { name: 'Adicionar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Adicionar habilidade' })
  await dialog.getByLabel('Nome', { exact: true }).fill('Golpe')
  await dialog.getByLabel('Texto', { exact: true }).fill('Ataca.')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  const [table, region] = await Promise.all([
    list.getByRole('table').boundingBox(),
    list.getByRole('region', { name: 'Habilidades' }).boundingBox(),
  ])
  // REQ-236: habilidades e efeitos ocupam a largura disponível.
  expect(table!.width).toBeGreaterThanOrEqual(region!.width - 4)
  await list.getByRole('button', { name: 'Ver', exact: true }).click()
  const view = page.getByRole('dialog', { name: 'Ver habilidade' })
  const [term, value] = await Promise.all([
    view.getByText('Nome', { exact: true }).boundingBox(),
    view.getByText('Golpe', { exact: true }).boundingBox(),
  ])
  expect(value!.y).toBeGreaterThan(term!.y)
  await expect(view.getByRole('textbox')).toHaveCount(0)
})

test('REQ-243: salva e reabre o Vigor da habilidade', async ({ page }) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Equipamento')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  await list.getByRole('button', { name: 'Adicionar' }).click()
  const dialog = page.getByRole('dialog', { name: 'Adicionar habilidade' })
  await dialog.getByLabel('Nome', { exact: true }).fill('Golpe')
  await dialog.getByLabel('Texto', { exact: true }).fill('Ataca o oponente.')
  await dialog.getByRole('checkbox', { name: 'Habilidade executável' }).check()
  await dialog
    .getByRole('textbox', { name: 'Identificador da habilidade' })
    .fill('golpe')
  const vigor = dialog.getByRole('spinbutton', { name: 'Vigor a pagar' })
  await vigor.fill('12')
  await expect(vigor).toHaveValue('12')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(dialog).toBeHidden()
  await list.getByRole('button', { name: /Editar/ }).click()
  const edit = page.getByRole('dialog', { name: 'Editar habilidade' })
  await expect(
    edit.getByRole('spinbutton', { name: 'Vigor a pagar' }),
  ).toHaveValue('12')
})

test('REQ-243: retorna ao topo de um formulário longo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Equipamento')
  const up = page.getByRole('button', { name: /Voltar ao topo/ })
  await expect(up).toBeHidden()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(up).toBeVisible()
  await up.click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(up).toBeHidden()
})

test('REQ-250: "Limiar de fuga" na prévia do evento aleatório em destaque, com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Carroça na estrada · Evento aleatório · Publicada')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form.getByLabel('Limiar de fuga (vazio usa o padrão)').fill('12')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  await expect(preview.locator('.event-escape')).toHaveText(
    'Limiar de fuga: 12',
  )
  const term = preview.locator('.event-escape .term')
  await expect(term).toHaveText('Limiar de fuga')
  await term.focus()
  await expect(page.getByRole('tooltip')).toContainText(
    'Valor que o total da rolagem de fuga precisa superar para escapar do evento.',
  )
})

test('REQ-258: "vezes suas" da coisa ruim em destaque na prévia e no popover, com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento de combate')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form
    .getByLabel('Coisa ruim', { exact: true })
    .fill('A dificuldade de fuga aumenta em 2 por 2 vezes suas.')
  const tooltipText =
    'Conta as vezes de jogar de quem recebeu o efeito: ele dura esse número de vezes dessa pessoa.'
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  const term = preview.locator('.term', { hasText: 'vezes suas' })
  await expect(term).toHaveText('vezes suas')
  await term.focus()
  await expect(page.getByRole('tooltip')).toContainText(tooltipText)
  await page.keyboard.press('Escape')
  await preview
    .getByRole('button', { name: 'Ver informações da carta' })
    .click()
  const info = page.getByRole('dialog', { name: /^Informações:/ })
  const infoTerm = info.locator('.term', { hasText: 'vezes suas' })
  await expect(infoTerm).toHaveText('vezes suas')
  await infoTerm.focus()
  await expect(page.getByRole('tooltip')).toContainText(tooltipText)
})

test('REQ-267: "resistência a Gélido" da coisa ruim é um só termo, com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento de combate')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form
    .getByLabel('Coisa ruim', { exact: true })
    .fill('O inimigo ganha resistência a Gélido por 2 vezes suas.')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  const term = preview.locator('.term', { hasText: 'resistência a Gélido' })
  await expect(term).toHaveText('resistência a Gélido')
  await term.focus()
  await expect(page.getByRole('tooltip')).toContainText(
    'O dano desse elemento recebido é reduzido pela metade.',
  )
})

test('REQ-263: classe, efeito com valor colorido e descrição da habilidade na prévia (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })

  await openCard(page, 'Varinha Arcana · Equipamento · Publicada')
  await expect(preview).toContainText(
    'Apenas a classe Mago pode usar este equipamento.',
  )

  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Armadura do Guardião · Equipamento · Publicada')
  await expect(preview).toContainText('+20% de Defesa enquanto estiver em uso.')
  await expect(preview).not.toContainText('[Buff]')
  await expect(preview).not.toContainText('Apenas a classe')
  await expect(preview.locator('.ma-effect-value--buff')).toHaveText('+20%')

  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Pônei de Guerra · Montaria · Publicada')
  await expect(preview.locator('.ma-ability-text').first()).toBeVisible()
})

test('REQ-263: materiais do refino em miniatura, com rótulo e popover (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  const materials = preview
    .getByRole('region', { name: 'Refino' })
    .getByRole('list', { name: 'Materiais por tentativa' })
  await expect(materials.getByRole('listitem')).toHaveText(
    '1× Minério de Ferro',
  )
  await materials
    .getByRole('button', { name: 'Informações: Minério de Ferro' })
    .click()
  await expect(page.getByRole('dialog')).toContainText('Minério de Ferro')
})

test('REQ-272: [Refino] Até +N em uma linha, nota dos materiais e [Efeitos] em destaque (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  const refino = preview.getByRole('region', { name: 'Refino' })
  await expect(refino).toContainText(/\[Refino\] Até \+\d+/)
  const note = refino.locator('.ma-refine-note')
  await expect(note).toHaveText('Materiais por tentativa')
  await expect(note).toHaveCSS('text-align', 'right')

  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Armadura do Guardião · Equipamento · Publicada')
  const efeitos = preview
    .getByRole('region', { name: 'Efeitos' })
    .locator('.ma-section-title')
  await expect(efeitos).toHaveText('Efeitos')
  await expect(efeitos).not.toHaveClass(/\bterm\b/)
})

test('REQ-268 REQ-272: escudo, título, alvo e modificador na prévia (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const preview = page.getByRole('complementary', { name: 'Prévia da carta' })
  await openCard(page, 'Lâmina do Crepúsculo · Equipamento · Publicada')
  await expect(preview).toContainText('Não pode ser usado junto com um escudo.')
  await expect(preview).not.toContainText('Bloqueia escudo')
  const value = preview
    .locator('.ma-modifier-icons .modifier-icon__value')
    .first()
  await expect(value).toHaveCSS('z-index', '1')

  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Pônei de Guerra · Montaria · Publicada')
  const head = preview.locator('.ma-ability-head').first()
  await expect(head).not.toContainText('Alvo:')
  const offset = await preview.locator('.ma-header-top').evaluate((header) => {
    const center = (selector: string) => {
      const rect = header.querySelector(selector)!.getBoundingClientRect()
      return rect.top + rect.height / 2
    }
    return Math.abs(
      center('.ma-card-type') - center('.ma-card-title:not(.ma-marquee-clone)'),
    )
  })
  expect(offset).toBeLessThan(1)
})

test('REQ-277: equipamento mantém especializações individuais ao salvar (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const title = 'Espada Curta · Equipamento · Publicada'
  await openCard(page, title)
  const group = page.getByRole('group', { name: /Restrição de classe/ })
  const warrior = group.getByLabel('Guerreiro', { exact: true })
  const knight = group.getByLabel('Cavaleiro', { exact: true })
  const champion = group.getByLabel('Campeão', { exact: true })
  await warrior.check()
  await expect(knight).toBeChecked()
  await expect(champion).toBeChecked()
  await knight.uncheck()
  await expect(warrior).toHaveAttribute('aria-checked', 'mixed')
  await expect(
    page.getByRole('complementary', { name: 'Prévia da carta' }),
  ).toContainText('Campeão (Guerreiro)')
  await knight.check()
  await expect(warrior).not.toBeChecked()
  await page.getByRole('button', { name: 'Salvar rascunho' }).click()
  await expect(page.getByText('Carta salva.', { exact: true })).toBeVisible()
  await expect(knight).toBeChecked()
  await expect(champion).toBeChecked()
  await expect(warrior).not.toBeChecked()
})
