import { expect, test } from '@playwright/test'
import { newCard, openCard } from './helpers'

test('REQ-278 slot de habilidade e troca de tipo no ferreiro', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  await openCard(page, 'Espada Curta · Equipamento · Publicada')
  const slots = page.getByRole('group', { name: 'Slots', exact: true })
  await slots.getByRole('button', { name: 'Editar' }).click()
  const modal = page.getByRole('dialog', { name: 'Editar slot' })
  const type = modal.getByLabel('Tipo 1', { exact: true })
  await modal.getByRole('button', { name: 'Ajuda: Tipo 1' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Elemento, Efeito ou Habilidade',
  )
  await expect(type.getByRole('option', { name: 'Habilidade' })).toHaveCount(1)
  await type.selectOption('ability')
  await modal.getByRole('button', { name: 'Concluir' }).click()
  await expect(slots.getByRole('row', { name: /Habilidade/ })).toContainText(
    '2',
  )
  await openCard(page, 'Porto Cinzento · Zona · Publicada')
  const offer = page.getByRole('group', { name: /Encantamento 1 · Fio/ })
  const kind = offer.getByLabel('Tipo', { exact: true })
  await kind.selectOption('ability')
  const picker = offer.getByRole('button', { name: 'Habilidade', exact: true })
  await expect(picker).toBeVisible()
  await kind.selectOption('effect')
  await expect(picker).toHaveCount(0)
  await expect(offer.getByRole('group', { name: 'Efeitos' })).toBeVisible()
})
for (const [card, label, name] of [
  ['Pônei de Guerra · Montaria · Publicada', 'Habilidades', 'Corte Flamejante'],
  [
    'Dimensão de Teste · Dimensão · Publicada',
    'Habilidades do inimigo 1 do chefe final',
    'Estilhaçar',
  ],
  ['Missão de zona', 'Habilidades do inimigo 1', 'Estilhaçar'],
  ['Espada Curta · Equipamento · Publicada', 'Habilidades', 'Corte Flamejante'],
  [
    'Lobos Uivantes · Evento de combate · Publicada',
    'Habilidades do inimigo 1',
    'Estilhaçar',
  ],
  ['Porto Cinzento · Zona · Publicada', 'Habilidade', 'Corte Flamejante'],
]) {
  test('REQ-275 escolhe por referência em ' + card, async ({ page }) => {
    await page.goto('/lab/editor?colecao=fixture')
    if (card === 'Missão de zona') {
      await newCard(page, card)
      await page
        .getByRole('group', { name: 'Etapas da missão' })
        .getByRole('button', { name: 'Adicionar', exact: true })
        .click()
      await page
        .getByLabel('Tipo de etapa', { exact: true })
        .selectOption('combatEvent')
      await page
        .getByLabel('Combate embutido (JSON)', { exact: true })
        .fill('{"enemies":[{"name":"Lobo","abilities":[]}],"noEscape":true}')
    } else await openCard(page, card)
    if (card.startsWith('Dimensão')) {
      await page.getByLabel('Tem chefe final').check()
      await page
        .getByRole('group', { name: 'Inimigos do chefe final' })
        .getByRole('button', { name: 'Adicionar', exact: true })
        .click()
    }
    if (label === 'Habilidade')
      await page
        .getByRole('group', { name: /Encantamento 1 · Fio/ })
        .getByLabel('Tipo', { exact: true })
        .selectOption('ability')
    const group = page.getByRole('group', { name: label, exact: true })
    await group
      .getByRole('button', {
        name: label === 'Habilidade' ? 'Habilidade' : 'Adicionar',
        exact: true,
      })
      .click()
    const query = page.waitForRequest((request) => {
      const url = new URL(request.url())
      return (
        url.pathname === '/lab/content/abilities' &&
        url.searchParams.get('q') === name
      )
    })
    await group.getByRole('searchbox').fill(name)
    const params = new URL((await query).url()).searchParams
    if (
      card.includes('Montaria') ||
      label.startsWith('Habilidades do inimigo')
    ) {
      expect([...params].filter(([key]) => key.startsWith('fit'))).toEqual([
        ['fitHolder', card.includes('Montaria') ? 'player' : 'enemy'],
      ])
    }
    await group.getByRole('button', { name: 'Ver habilidade' }).click()
    await expect(
      page.getByRole('dialog').getByText('Quem pode ter'),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await group.getByRole('button', { name, exact: true }).click()
    const selected =
      label === 'Habilidade'
        ? group
        : group.getByRole('row').filter({ hasText: name })
    await expect(
      selected.getByRole('link', { name: 'Editar', exact: true }),
    ).toHaveAttribute('target', '_blank')
    if (card.includes('Montaria')) {
      await selected.dragTo(group.getByRole('row').filter({ hasText: 'Trote' }))
      const saved = page.waitForRequest(
        (r) => r.method() === 'PUT' && r.url().includes('/lab/content/cards/'),
      )
      await page
        .getByRole('button', { name: 'Salvar rascunho', exact: true })
        .click()
      const payload = (await saved).postDataJSON()
      expect(payload.abilityIds).toEqual(['fixture.flame-cut', 'pony-trot'])
      expect(payload).not.toHaveProperty('abilities')
      return
    }
    await selected.getByRole('button', { name: 'Remover' }).click()
    if (card === 'Missão de zona')
      expect(
        JSON.parse(
          await page
            .getByLabel('Combate embutido (JSON)', { exact: true })
            .inputValue(),
        ),
      ).toEqual({ enemies: [{ name: 'Lobo', abilityIds: [] }], noEscape: true })
    await expect(group.getByText(name)).toHaveCount(0)
  })
}

test('REQ-275 Cartas afetadas por substituição', async ({ page }) => {
  await page.goto('/lab/editor')
  await page.getByRole('button', { name: 'Importar coleção' }).click()
  await page.getByLabel('Substituir se já existir').check()
  await page.getByLabel('Arquivo da coleção').setInputFiles({
    name: 'teste.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        abilities: [{ id: 'fixture.flame-cut', holder: 'enemy' }],
      }),
    ),
  })
  const list = page.getByRole('list', { name: 'Cartas afetadas' })
  await expect(list.getByRole('listitem')).toHaveText([
    'Espada Curta · fixture',
    'Pônei de Guerra · bosque',
  ])
  await expect(
    page
      .getByText('A substituição invalidaria cartas.', { exact: true })
      .first(),
  ).toBeVisible()
})
