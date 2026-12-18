import { expect, test } from '@playwright/test'
import { chooseCollection, goToStep, newCard, openCard } from './helpers'

for (const section of ['Efeitos', 'Habilidades']) {
  test(`REQ-178: edita, cancela, reordena e importa ${section}`, async ({
    page,
  }) => {
    await page.goto('/lab/editor')
    await chooseCollection(page, /Coleção de Teste/)
    await newCard(page, 'Montaria')
    const form = page.getByRole('region', { name: 'Carta', exact: true })
    await form
      .getByLabel('Identificador', { exact: true })
      .fill('montaria-guiada')
    await form.getByLabel('Nome', { exact: true }).fill('Montaria guiada')
    await form.getByLabel('Raridade', { exact: true }).selectOption('common')
    await form.getByLabel('Fera', { exact: true }).check()
    await form.getByLabel('Criatura', { exact: true }).fill('Pônei')
    const list = page.getByRole('group', { name: section, exact: true })
    const dialog = page.getByRole('dialog')
    const entry = (text: string) =>
      section === 'Efeitos'
        ? {
            text,
            trigger: null,
            cost: [],
            activation: [],
            duration: { kind: 'immediate' },
            mark: null,
          }
        : {
            name: 'Golpe',
            text,
            id: 'golpe',
            form: 'channeled',
            element: null,
            cost: [{ kind: 'spendVigor', amount: 2 }],
            power: 3,
            effects: [],
            cooldown: 1,
            timing: 'combat',
            classRestriction: [],
            usesPerTurn: 1,
            target: 'opponent',
            duration: null,
            channel: { chargesRequired: 2, releaseForm: 'targeted' },
          }
    const uploadRaw = (data: string) =>
      list.getByLabel('Importar JSON', { exact: true }).setInputFiles({
        name: 'itens.json',
        mimeType: 'application/json',
        buffer: Buffer.from(data),
      })
    const upload = (data: unknown) => uploadRaw(JSON.stringify(data))
    const rows = list.locator('tbody tr')

    await list.getByRole('button', { name: 'Adicionar' }).click()
    await expect(dialog).toBeVisible()
    if (section === 'Habilidades')
      await dialog.getByLabel('Nome', { exact: true }).fill('Trote')
    await dialog.getByLabel('Texto', { exact: true }).fill('Primeiro')
    await goToStep(dialog, section === 'Efeitos' ? 2 : 4)
    await dialog.getByRole('button', { name: 'Concluir' }).click()
    await expect(rows).toHaveCount(1)
    await rows.first().getByRole('button', { name: 'Editar' }).click()
    await dialog.getByLabel('Texto', { exact: true }).fill('Cancelado')
    await page.keyboard.press('Escape')
    await expect(rows.first()).toContainText('Primeiro')
    await expect(
      rows.first().getByRole('button', { name: 'Editar' }),
    ).toBeFocused()
    await rows.first().getByRole('button', { name: 'Editar' }).click()
    await dialog.getByLabel('Texto', { exact: true }).fill('Editado')
    await goToStep(dialog, section === 'Efeitos' ? 2 : 4)
    await dialog.getByRole('button', { name: 'Concluir' }).click()
    await expect(rows.first()).toContainText('Editado')

    await uploadRaw('{')
    await expect(list.getByRole('alert')).toContainText('JSON válido')
    await expect(rows).toHaveCount(1)
    await upload([entry('Segundo'), { ...entry('Inválido'), text: 7 }])
    await expect(list.getByRole('alert')).toContainText('Item 2 · text')
    await expect(rows).toHaveCount(1)
    await upload([entry('Segundo')])
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(rows).toHaveCount(1)
    await upload([entry('Segundo'), entry('Removível')])
    await dialog.getByRole('button', { name: 'Importar', exact: true }).click()
    await rows.last().getByRole('button', { name: 'Remover' }).click()
    await expect(dialog).toContainText('não pode ser desfeita')
    await expect(rows).toHaveCount(3)
    await dialog.getByRole('button', { name: 'Confirmar remoção' }).click()
    await expect(rows).toHaveCount(2)
    const handle = rows.last().getByRole('button', { name: /^Reordenar/ })
    await handle.focus()
    await page.keyboard.press('Space')
    // O dnd-kit mede as linhas depois de pegar a alça.
    await page.waitForTimeout(200)
    await page.keyboard.press('ArrowUp')
    await page.waitForTimeout(200)
    await page.keyboard.press('Space')
    await expect(rows.first()).toContainText('Segundo')
    await expect(rows.last()).toContainText('Editado')
    const saved = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        new URL(request.url()).pathname ===
          '/lab/content/collections/fixture/cards',
    )
    await form.getByRole('button', { name: 'Salvar rascunho' }).click()
    await expect(page).toHaveURL(/lab\/editor\?colecao=fixture$/)
    const payload = (await saved).postDataJSON()
    const persisted =
      section === 'Efeitos' ? payload.effects : payload.abilities
    expect(persisted).toMatchObject([entry('Segundo'), { text: 'Editado' }])
  })
}

test('REQ-194: configura gatilho e ativação de habilidade pelo teclado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByLabel('Importar JSON', { exact: true }).setInputFiles({
    name: 'habilidades.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify([
        {
          id: 'reacao',
          name: 'Reação',
          text: 'Reage em combate.',
          form: 'passive',
          element: null,
          cost: [],
          power: null,
          effects: [
            {
              text: 'Recupera vida.',
              trigger: null,
              cost: [],
              activation: [{ kind: 'heal', amount: 2 }],
              duration: { kind: 'immediate' },
              mark: null,
            },
          ],
          cooldown: 0,
          timing: 'combat',
          classRestriction: [],
          usesPerTurn: 1,
          target: 'self',
          duration: null,
          channel: null,
        },
      ]),
    ),
  })
  await dialog.getByRole('button', { name: 'Importar', exact: true }).click()
  const edit = list.getByRole('button', { name: 'Editar' })
  await edit.press('Enter')
  await goToStep(dialog, 4)
  const trigger = dialog.getByLabel('Tipo de gatilho do efeito 1', {
    exact: true,
  })
  await trigger.press('End')
  await expect(trigger).toHaveValue('onElementAbilityUsed')
  await page.keyboard.press('Tab')
  await expect(
    dialog.getByRole('button', { name: 'Ajuda: Elemento' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    dialog
      .getByRole('group', { name: 'Gatilho do efeito 1' })
      .getByLabel('Elemento', { exact: true }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(edit).toBeFocused()

  await edit.press('Enter')
  await goToStep(dialog, 4)
  const addDamage = dialog.getByRole('button', {
    name: 'Adicionar dano de efeito',
  })
  await expect(addDamage).toHaveCount(0)
  await goToStep(dialog, 2)
  await dialog.getByLabel('Forma', { exact: true }).press('Home')
  const target = dialog.getByLabel('Alvo', { exact: true })
  await target.press('Home')
  await goToStep(dialog, 4)
  await expect(addDamage).toHaveCount(0)
  await goToStep(dialog, 2)
  await target.press('ArrowDown')
  await expect(target).toHaveValue('opponent')
  await goToStep(dialog, 4)
  await expect(
    dialog.getByRole('button', { name: 'Adicionar cura imediata' }),
  ).toHaveCount(0)
  await addDamage.focus()
  await expect(addDamage).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(
    dialog.getByRole('button', { name: 'Remover efeito 1' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  const amount = dialog.getByLabel('Quantidade de dano de efeito 2.1', {
    exact: true,
  })
  await expect(amount).toBeFocused()
  await amount.press('ArrowUp')
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await expect(edit).toBeFocused()
  await edit.press('Enter')
  await goToStep(dialog, 4)
  await expect(amount).toHaveValue('2')

  await goToStep(dialog, 2)
  await dialog.getByLabel('Forma', { exact: true }).selectOption('area')
  await target.selectOption('allOpponents')
  await goToStep(dialog, 3)
  await dialog.getByLabel('Elemento', { exact: true }).selectOption('water')
  await dialog.getByLabel('Poder', { exact: true }).fill('16')
  await goToStep(dialog, 4)
  await addDamage.focus()
  await page.keyboard.press('Tab')
  const addAdvantageDamage = dialog.getByRole('button', {
    name: 'Adicionar dano ao acertar com vantagem elemental',
  })
  await expect(addAdvantageDamage).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(amount).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const advantageAmount = dialog.getByLabel(
    'Quantidade de dano de efeito 3.1',
    { exact: true },
  )
  await expect(advantageAmount).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(advantageAmount).toHaveValue('2')
})

test('REQ-194: cria cura de Fogo e custo em ouro pelo teclado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  const card = 'Espada Curta · Equipamento · Publicada'
  await openCard(page, card)
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Cura de Fogo')
  await dialog
    .getByLabel('Texto', { exact: true })
    .fill('Cura ao receber dano de Fogo.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('cura-fogo')
  await dialog.getByLabel('Forma', { exact: true }).press('End')
  await dialog.getByLabel('Alvo', { exact: true }).press('Home')
  const timing = dialog.getByLabel('Momento de uso', { exact: true })
  await timing.press('Home')
  await expect(timing).toHaveValue('combat')
  await goToStep(dialog, 4)
  const add = dialog.getByRole('button', {
    name: 'Adicionar cura ao receber dano de Fogo',
  })
  await add.focus()
  await expect(add).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const heal = dialog.getByLabel(/Pontos de vida da cura/)
  await expect(heal).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Tab')
  const cost = dialog.getByLabel('Novo custo', { exact: true })
  await expect(cost).toBeFocused()
  await page.keyboard.press('End')
  await expect(cost).toHaveValue('payGold')
  await page.keyboard.press('Tab')
  await expect(
    dialog.getByRole('button', { name: 'Adicionar custo' }),
  ).toBeFocused()
  await page.keyboard.press('Enter')
  const gold = dialog.getByLabel('Valor fixo', { exact: true })
  await gold.press('Control+a')
  await gold.press('2')
  await expect(gold).toHaveValue('2')
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  const saved = page.waitForRequest(
    (request) =>
      request.method() === 'PUT' &&
      new URL(request.url()).pathname ===
        '/lab/content/cards/fixture.short-sword',
  )
  await page.getByRole('button', { name: 'Salvar rascunho' }).press('Enter')
  await expect(
    page
      .getByRole('region', { name: 'Notificações do laboratório' })
      .getByText('Carta salva.', { exact: true }),
  ).toBeVisible()
  expect((await saved).postDataJSON().abilities).toContainEqual(
    expect.objectContaining({
      id: 'cura-fogo',
      effects: [
        {
          text: 'Recupera pontos de vida.',
          trigger: { kind: 'onElementDamageTaken', element: 'fire' },
          cost: [{ kind: 'payGold', amount: 2 }],
          activation: [{ kind: 'heal', amount: 2 }],
          duration: { kind: 'immediate' },
          mark: null,
        },
      ],
    }),
  )
})

test('REQ-194: cria Defesa por contagem de inimigos vivos pelo teclado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const list = page.getByRole('group', { name: 'Habilidades do inimigo 1' })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Defesa solitária')
  await dialog
    .getByLabel('Texto', { exact: true })
    .fill('Ganha Defesa sozinho.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('defesa-solitaria')
  await dialog.getByLabel('Forma', { exact: true }).press('End')
  await dialog.getByLabel('Alvo', { exact: true }).press('Home')
  await dialog.getByLabel('Momento de uso', { exact: true }).press('Home')
  await goToStep(dialog, 4)
  const add = dialog.getByRole('button', {
    name: 'Adicionar Defesa por contagem de inimigos vivos',
  })
  await add.focus()
  await expect(add).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const amount = dialog.getByLabel('Bônus de Defesa do efeito 1', {
    exact: true,
  })
  await expect(amount).toBeFocused()
  await amount.press('ArrowUp')
  await expect(amount).toHaveValue('5')
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  const edit = list.getByRole('button', { name: 'Editar' }).last()
  await edit.press('Enter')
  await goToStep(dialog, 4)
  await expect(amount).toHaveValue('5')
  await expect(dialog.getByLabel('Comparação', { exact: true })).toHaveValue(
    'eq',
  )
  await expect(
    dialog.getByLabel('Inimigos vivos', { exact: true }),
  ).toHaveValue('1')
})

test('REQ-194: cria Defesa por histórico elemental pelo teclado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Lobos Uivantes · Evento de combate · Publicada')
  const list = page.getByRole('group', { name: 'Habilidades do inimigo 1' })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Defesa solitária')
  await dialog
    .getByLabel('Texto', { exact: true })
    .fill('Ganha Defesa pelo histórico elemental.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('defesa-elemental')
  await dialog.getByLabel('Forma', { exact: true }).press('End')
  await dialog.getByLabel('Alvo', { exact: true }).press('Home')
  await dialog.getByLabel('Momento de uso', { exact: true }).press('Home')
  await goToStep(dialog, 4)
  const add = dialog.getByRole('button', {
    name: 'Adicionar Defesa por histórico elemental',
  })
  await add.focus()
  await expect(add).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const amount = dialog.getByLabel('Bônus de Defesa do efeito 1', {
    exact: true,
  })
  await expect(amount).toBeFocused()
  await amount.press('ArrowUp')
  await expect(amount).toHaveValue('5')
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  const edit = list.getByRole('button', { name: 'Editar' }).last()
  await edit.press('Enter')
  await goToStep(dialog, 4)
  await expect(amount).toHaveValue('5')
  await expect(
    dialog.getByText(/Um uso sem elemento ou de outro elemento/),
  ).toBeVisible()
})

test('REQ-194: cria modificador por turnos de combate próprios pelo teclado', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Fúria')
  await dialog.getByLabel('Texto', { exact: true }).fill('Ataque reforçado.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('furia')
  await dialog.getByLabel('Forma', { exact: true }).press('Home')
  await dialog.getByLabel('Alvo', { exact: true }).press('Home')
  await dialog.getByLabel('Momento de uso', { exact: true }).press('Home')
  await goToStep(dialog, 4)
  const add = dialog.getByRole('button', {
    name: 'Adicionar modificador por turnos de combate próprios',
  })
  await add.focus()
  await page.keyboard.press('Enter')
  const modifier = dialog.getByLabel('Modificador do efeito 1')
  await modifier.focus()
  await modifier.press('ArrowDown')
  await expect(modifier).toHaveValue('defense')
  const turns = dialog.getByLabel('Turnos de combate próprios do efeito 1', {
    exact: true,
  })
  await turns.focus()
  await turns.press('ArrowUp')
  await expect(turns).toHaveValue('3')
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await list.getByRole('button', { name: 'Editar' }).last().press('Enter')
  await goToStep(dialog, 4)
  await expect(turns).toHaveValue('3')
  await expect(modifier).toHaveValue('defense')
  await expect(
    dialog.getByLabel('Bônus do efeito 1', { exact: true }),
  ).toHaveValue('2')
  const duration = dialog.getByLabel('Duração do efeito 1')
  await duration.focus()
  await duration.press('ArrowDown')
  await expect(duration).toHaveValue('forCombatCycles')
  await expect(
    dialog.getByLabel('Ciclos de combate do efeito 1', { exact: true }),
  ).toHaveValue('3')
  await duration.press('ArrowDown')
  await expect(duration).toHaveValue('untilOwnCombatTurnEnd')
  await expect(
    dialog.getByLabel('Ciclos de combate do efeito 1', { exact: true }),
  ).toHaveCount(0)
  for (const kind of [
    'untilAttackMade',
    'untilAttackMissed',
    'untilDamageTaken',
    'untilCombatWon',
    'untilNextCombatEnd',
    'forCombats',
    'untilAbilityUsed',
    'forAbilitiesUsed',
    'untilEndOfTurn',
    'untilStartOfNextTurn',
    'forOwnTurns',
    'untilEndOfRound',
    'forRounds',
    'untilLeaveZone',
    'infinite',
    'untilPartyEnd',
  ]) {
    await duration.press('ArrowDown')
    await expect(duration).toHaveValue(kind)
    await expect(
      dialog.getByLabel('Ciclos de combate do efeito 1', { exact: true }),
    ).toHaveCount(0)
  }
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await list.getByRole('button', { name: 'Editar' }).last().press('Enter')
  await goToStep(dialog, 4)
  await expect(duration).toHaveValue('untilPartyEnd')
})

test('REQ-194: oferece «Enquanto esta habilidade contínua estiver ativa» pelo teclado quando a carta tem uma Contínua', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Postura')
  await dialog.getByLabel('Texto', { exact: true }).fill('Mantém a postura.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('postura')
  await dialog.getByLabel('Forma', { exact: true }).press('Home')
  for (let i = 0; i < 3; i++)
    await dialog.getByLabel('Forma', { exact: true }).press('ArrowDown')
  await goToStep(dialog, 4)
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Impulso')
  await dialog.getByLabel('Texto', { exact: true }).fill('Reforça o ataque.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('impulso')
  await dialog.getByLabel('Forma', { exact: true }).press('Home')
  await dialog.getByLabel('Alvo', { exact: true }).press('Home')
  await dialog.getByLabel('Momento de uso', { exact: true }).press('Home')
  await goToStep(dialog, 4)
  const add = dialog.getByRole('button', {
    name: 'Adicionar modificador por turnos de combate próprios',
  })
  await add.focus()
  await page.keyboard.press('Enter')
  const duration = dialog.getByLabel('Duração do efeito 1')
  await duration.focus()
  for (const kind of [
    'forCombatCycles',
    'untilOwnCombatTurnEnd',
    'untilAttackMade',
    'untilAttackMissed',
    'untilDamageTaken',
    'untilCombatWon',
    'untilNextCombatEnd',
    'forCombats',
    'untilAbilityUsed',
    'forAbilitiesUsed',
    'whileAbilityActive',
  ]) {
    await duration.press('ArrowDown')
    await expect(duration).toHaveValue(kind)
  }
  await expect(
    dialog
      .getByText('Ataque +2 enquanto a habilidade contínua estiver ativa.')
      .first(),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await list.getByRole('button', { name: 'Editar' }).last().press('Enter')
  await goToStep(dialog, 4)
  await expect(duration).toHaveValue('whileAbilityActive')
})

test('REQ-194: configura pelo teclado a duração da habilidade Contínua e reabre', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).press('Enter')
  await dialog.getByLabel('Nome', { exact: true }).fill('Postura')
  await dialog.getByLabel('Texto', { exact: true }).fill('Mantém a postura.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog
    .getByLabel('Habilidade executável', { exact: true })
    .press('Space')
  await dialog
    .getByLabel('Identificador da habilidade', { exact: true })
    .fill('postura')
  await expect(
    dialog.getByLabel('Duração da habilidade', { exact: true }),
  ).toHaveCount(0)
  await dialog.getByLabel('Forma', { exact: true }).press('Home')
  for (let i = 0; i < 3; i++)
    await dialog.getByLabel('Forma', { exact: true }).press('ArrowDown')
  const duration = dialog.getByLabel('Duração da habilidade', { exact: true })
  await expect(duration).toHaveValue('forOwnCombatTurns')
  await expect(
    dialog.getByLabel('Turnos seus da habilidade', { exact: true }),
  ).toHaveValue('1')
  await duration.press('ArrowDown')
  await expect(duration).toHaveValue('forCombatCycles')
  const cycles = dialog.getByLabel('Ciclos de combate da habilidade', {
    exact: true,
  })
  await cycles.press('ArrowUp')
  await expect(cycles).toHaveValue('2')
  await goToStep(dialog, 4)
  await dialog.getByRole('button', { name: 'Concluir' }).press('Enter')
  await list.getByRole('button', { name: 'Editar' }).last().press('Enter')
  await goToStep(dialog, 2)
  await expect(duration).toHaveValue('forCombatCycles')
  await expect(cycles).toHaveValue('2')
})

test('REQ-195: configura e reabre restrições de pagamento no efeito', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Montaria')
  const list = page.getByRole('group', { name: 'Efeitos', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Adicionar' }).click()
  await dialog.getByLabel('Texto', { exact: true }).fill('Bloqueia pagamentos.')
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  await dialog
    .getByLabel('Tipo de custo', { exact: true })
    .selectOption('spendVigor')
  await dialog
    .getByLabel('Tipo de ativação', { exact: true })
    .selectOption('restrictPayment')
  const apply = dialog.getByRole('button', { name: 'Concluir' })
  await expect(apply).toBeDisabled()
  await dialog.getByLabel('Ouro', { exact: true }).check()
  await dialog.getByLabel('Pontos de ação', { exact: true }).check()
  await dialog.getByLabel('Sanidade', { exact: true }).check()
  await dialog
    .getByLabel('Tipo de duração', { exact: true })
    .selectOption('whileInThisZone')
  await apply.click()
  await list.getByRole('button', { name: 'Editar' }).click()
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  await expect(dialog.getByLabel('Ouro', { exact: true })).toBeChecked()
  await expect(
    dialog.getByLabel('Pontos de ação', { exact: true }),
  ).toBeChecked()
  await expect(dialog.getByLabel('Sanidade', { exact: true })).toBeChecked()
  await expect(
    dialog.getByLabel('Tipo de duração', { exact: true }),
  ).toHaveValue('whileInThisZone')
})

test('REQ-202: o modal de efeito mostra configuração e resumo lado a lado e explica a opção escolhida', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Item')
  const list = page.getByRole('group', { name: 'Efeitos', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Adicionar efeito' })
  await list.getByRole('button', { name: 'Adicionar' }).click()
  await dialog.getByLabel('Texto', { exact: true }).fill('Recupera vida.')
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  const config = dialog.getByRole('region', { name: 'Configuração' })
  const summary = dialog.getByRole('region', { name: 'Resumo do efeito' })
  const [left, right] = await Promise.all([
    config.boundingBox(),
    summary.boundingBox(),
  ])
  expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1)
  await dialog
    .getByLabel('Tipo de custo', { exact: true })
    .selectOption('spendVigor')
  await expect(summary).toContainText('Custo: Gastar vigor')
  await expect(config.locator('.option-explanation').nth(1)).toContainText(
    /gasta vigor/i,
  )
})

test('REQ-203: "Como importar" abre a ajuda e devolve o foco ao fechar', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Item')
  const list = page.getByRole('group', { name: 'Efeitos', exact: true })
  const how = list.getByRole('button', { name: 'Como importar' })
  await how.click()
  const dialog = page.getByRole('dialog', { name: 'Como importar efeitos' })
  await expect(dialog).toContainText('acrescentados ao fim da lista')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(how).toBeFocused()
  await expect(list.getByLabel('Importar JSON', { exact: true })).toBeVisible()
})

test('REQ-251: requisitos e passos do evento aleatório em tabela, com modal em etapas e resumo (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento aleatório')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  await form.getByRole('checkbox', { name: 'Usar regras executáveis' }).check()
  const dialog = page.getByRole('dialog')

  const requirements = form.getByRole('group', {
    name: 'Requisitos executáveis',
  })
  await expect(
    requirements.getByRole('columnheader', { name: 'Detalhe' }),
  ).toBeVisible()
  await requirements.getByRole('button', { name: 'Adicionar' }).click()
  await expect(dialog.getByRole('button', { name: 'Avançar' })).toBeDisabled()
  await dialog
    .getByLabel('Identificador do requisito', { exact: true })
    .fill('toll')
  await dialog
    .getByLabel('Texto do requisito', { exact: true })
    .fill('Pagar 5 de ouro.')
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  await dialog
    .getByLabel('Tipo de requisito', { exact: true })
    .selectOption('payGold')
  await dialog.getByLabel('Valor fixo', { exact: true }).fill('5')
  await expect(
    dialog.getByRole('region', { name: 'Resumo do requisito' }),
  ).toContainText('Valor: 5')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(requirements.locator('tbody tr')).toContainText([
    /toll.*Pagar 5 de ouro\..*Pagar ouro.*Valor: 5/,
  ])

  const good = form.getByRole('group', { name: 'Passos da coisa boa' })
  await good.getByRole('button', { name: 'Adicionar' }).click()
  await expect(dialog.getByRole('button', { name: 'Avançar' })).toBeDisabled()
  await dialog
    .getByLabel('Tipo de passo', { exact: true })
    .selectOption('drawRewards')
  await dialog.getByRole('button', { name: 'Avançar' }).click()
  await expect(dialog.getByLabel('Tipo de passo', { exact: true })).toHaveCount(
    0,
  )
  await dialog.getByLabel('Quantidade', { exact: true }).fill('2')
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(good.locator('tbody tr')).toContainText([
    /Comprar recompensas.*Quantidade: 2/,
  ])
  await expect(good.getByRole('button', { name: 'Subir' })).toHaveCount(0)

  await good.getByRole('button', { name: 'Remover' }).click()
  await page.getByRole('button', { name: 'Confirmar remoção' }).click()
  await expect(good.locator('tbody tr')).toHaveCount(0)
})

test('REQ-251: passos de vitória e derrota do evento de combate usam o mesmo modal (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  await chooseCollection(page, /Coleção de Teste/)
  await newCard(page, 'Evento de combate')
  const form = page.getByRole('region', { name: 'Carta', exact: true })
  const dialog = page.getByRole('dialog')
  for (const name of ['Passos da vitória', 'Passos da derrota']) {
    const group = form.getByRole('group', { name })
    await expect(
      group.getByRole('columnheader', { name: 'Tipo' }),
    ).toBeVisible()
    await group.getByRole('button', { name: 'Adicionar' }).click()
    await expect(
      dialog.getByRole('heading', { name: 'Adicionar passo' }),
    ).toBeVisible()
    await dialog.getByRole('button', { name: 'Fechar' }).click()
    await expect(dialog).toBeHidden()
  }
})

test('REQ-271: configura Amplificar, confere a prévia e salva a habilidade', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lab/editor/colecoes/fixture/cartas/fixture.rune-axe')
  const list = page.getByRole('group', { name: 'Habilidades', exact: true })
  const dialog = page.getByRole('dialog')
  await list.getByRole('button', { name: 'Editar' }).click()
  await goToStep(dialog, 3)
  const toggle = dialog.getByLabel('Amplificar', { exact: true })
  await toggle.uncheck()
  await toggle.check()
  await dialog
    .getByLabel('Tipo de custo por unidade', { exact: true })
    .selectOption('payGold')
  await dialog.getByLabel('Máximo de unidades', { exact: true }).fill('2')
  await dialog.getByLabel('Poder por unidade', { exact: true }).fill('3')
  const text = 'Amplificar (até 2×): pague 1 ouro para ganhar +3 de Poder.'
  await dialog.getByLabel('Texto do Amplificar', { exact: true }).fill(text)
  await goToStep(dialog, 4)
  await dialog.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.locator('.ma-ability-amplify').first()).toHaveText(text)
  const saved = page.waitForRequest(
    (r) =>
      r.method() === 'PUT' &&
      r.url().endsWith('/lab/content/cards/fixture.rune-axe'),
  )
  await page.getByRole('button', { name: 'Salvar rascunho' }).click()
  expect((await saved).postDataJSON().abilities[0].amplify).toEqual({
    unitCost: [{ kind: 'payGold', amount: 1 }],
    maxUnits: 2,
    powerPerUnit: 3,
    effectsPerUnit: [],
    text,
  })
  await expect(page.getByText('Carta salva.', { exact: true })).toBeVisible()
})
