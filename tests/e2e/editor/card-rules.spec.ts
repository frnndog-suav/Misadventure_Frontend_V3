import { expect, test } from '@playwright/test'
import { chooseCollection, newCard } from './helpers'

for (const section of ['Efeitos', 'Habilidades']) {
  test(`REQ-178: edita, cancela, reordena e importa ${section}`, async ({
    page,
  }) => {
    await page.goto('/lab/editor')
    await chooseCollection(page, /Coleção de Teste/)
    await newCard(page, 'Montaria')
    const form = page.getByRole('region', { name: 'Carta', exact: true })
    await form.getByLabel('Identificador').fill('montaria-guiada')
    await form.getByLabel('Nome', { exact: true }).fill('Montaria guiada')
    await form.getByLabel('Raridade').selectOption('common')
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
      list.getByLabel('Importar JSON').setInputFiles({
        name: 'itens.json',
        mimeType: 'application/json',
        buffer: Buffer.from(data),
      })
    const upload = (data: unknown) => uploadRaw(JSON.stringify(data))
    const rows = list.getByRole('listitem')

    await list.getByRole('button', { name: 'Adicionar' }).click()
    await expect(dialog).toBeVisible()
    if (section === 'Habilidades')
      await dialog.getByLabel('Nome', { exact: true }).fill('Trote')
    await dialog.getByLabel('Texto', { exact: true }).fill('Primeiro')
    await dialog.getByRole('button', { name: 'Avançar' }).click()
    await dialog.getByRole('button', { name: 'Aplicar' }).click()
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
    await dialog.getByRole('button', { name: 'Avançar' }).click()
    await dialog.getByRole('button', { name: 'Aplicar' }).click()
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
    await expect(rows).toHaveCount(2)
    await rows.last().getByRole('button', { name: 'Subir' }).click()
    await expect(rows.first()).toContainText('Segundo')
    await expect(rows.last()).toContainText('Editado')
    const saved = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        new URL(request.url()).pathname ===
          '/lab/content/collections/fixture/cards',
    )
    await form.getByRole('button', { name: 'Salvar rascunho' }).click()
    await expect(form.getByRole('status')).toHaveText('Rascunho salvo.')
    const payload = (await saved).postDataJSON()
    const persisted =
      section === 'Efeitos' ? payload.effects : payload.abilities
    expect(persisted).toMatchObject([entry('Segundo'), { text: 'Editado' }])
  })
}
