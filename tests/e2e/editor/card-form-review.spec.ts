import { expect, test, type Page } from '@playwright/test'
import { newCard } from './helpers'

const cards = [
  ['Zona', 'Bosque Sussurrante'],
  ['Atributo', 'Força'],
  ['Equipamento', 'Lâmina do Crepúsculo'],
  ['Item', 'Poção de Cura'],
  ['Evento aleatório', 'Viajante Ferido'],
  ['Missão de zona', 'Missão da revisão'],
  ['Evento de combate', 'Lobos Uivantes'],
  ['Dimensão', 'Dimensão de Teste'],
  ['Montaria', 'Pônei de Guerra'],
] as const

function cardForm(page: Page) {
  return page.getByRole('region', { name: 'Carta', exact: true })
}

async function checkForm(page: Page, isNew: boolean) {
  const form = cardForm(page)
  const identifier = form.getByLabel('Identificador', { exact: true })
  await expect(identifier).toBeVisible()
  if (isNew) await expect(identifier).toHaveValue('')
  else await expect(identifier).not.toHaveValue('')

  await identifier.focus()
  await expect(identifier).toBeFocused()
  await expect(identifier).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Tab')
  await expect(identifier).not.toBeFocused()
  expect(
    await form.evaluate((element) => element.contains(document.activeElement)),
  ).toBe(true)

  const publish = form
    .getByRole('group', { name: 'Ajuda para publicar' })
    .or(
      form
        .getByRole('button', { name: 'Publicar', exact: true })
        .and(page.locator(':enabled')),
    )
  await publish.focus()
  await expect(page.getByRole('tooltip')).toContainText('catálogo e no jogo')
  const save = form.getByRole('button', { name: 'Salvar rascunho' })
  const saveHelp = form.getByRole('group', {
    name: 'Ajuda para salvar rascunho',
  })
  await saveHelp.or(save.and(page.locator(':enabled'))).focus()
  await expect(page.getByRole('tooltip')).toContainText('disponível no Editor')
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function checkLinkedArt(page: Page) {
  const art = cardForm(page).getByLabel('Arte', { exact: true })
  const previous = await art.inputValue()
  await art.selectOption('1'.repeat(64) + '.png')
  await expect(page.getByRole('img', { name: 'Arte da carta' })).toHaveCount(1)
  const trigger = page.getByRole('button', { name: 'Ampliar arte da carta' })
  await trigger.press('Shift+F10')
  const dialog = page.getByRole('dialog', { name: /^Carta ampliada:/ })
  await expect(dialog.getByRole('img')).toHaveCSS('object-fit', 'contain')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await art.selectOption(previous)
}

async function checkEffectHelp(page: Page) {
  const effects = cardForm(page).getByRole('group', {
    name: 'Efeitos',
    exact: true,
  })
  await effects
    .getByRole('button', { name: 'Adicionar', exact: true })
    .press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: /Descrição/ })).toBeVisible()
  await dialog.getByLabel('Texto', { exact: true }).fill('Altera o ataque.')
  await dialog.getByRole('button', { name: 'Avançar' }).press('Enter')
  await dialog.getByLabel('Tipo de ativação').selectOption('modifierFlat')
  await expect(
    dialog.getByLabel('Modificador', { exact: true }),
  ).toHaveAccessibleDescription(/valor/i)
  await dialog.getByRole('button', { name: 'Cancelar' }).press('Enter')
  await expect(dialog).toBeHidden()
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`T-188 em ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    for (const [type, title] of cards) {
      test(`REQ-187: controles comuns de ${type} em criação e edição`, async ({
        page,
      }) => {
        await page.goto('/lab/editor?colecao=fixture')
        await newCard(page, type)
        await checkForm(page, true)
        if (type !== 'Atributo') await checkLinkedArt(page)
        const checkEffects = ['Item', 'Dimensão', 'Montaria'].includes(type)
        if (checkEffects) await checkEffectHelp(page)

        if (type === 'Missão de zona') {
          const form = cardForm(page)
          await form.getByLabel('Identificador').fill('missao-revisao')
          await form.getByLabel('Título', { exact: true }).fill(title)
          await form.getByLabel('Resumo').fill('Socorra o viajante')
          await form
            .getByRole('group', { name: 'Etapas da missão' })
            .getByRole('button', { name: 'Adicionar' })
            .click()
          await form.getByLabel('Tipo de etapa').selectOption('randomEvent')
          await form.getByLabel('Texto da etapa').fill('Ajude o viajante')
          await form
            .getByLabel('Identificar destino por')
            .selectOption('zoneTitle')
          await form.getByLabel('Título da zona de destino').fill('Porto')
          await form
            .getByLabel('ID do evento da coleção')
            .fill('fixture.wounded-traveler')
          await form
            .getByRole('button', { name: 'Salvar rascunho' })
            .press('Enter')
          await expect(page).toHaveURL(/editor\?colecao=fixture$/)
        } else {
          await page
            .getByRole('link', { name: 'Voltar à coleção', exact: true })
            .click()
        }
        const status = type === 'Missão de zona' ? 'Rascunho' : 'Publicada'
        await page
          .getByRole('button', {
            name: `${title} · ${type} · ${status}`,
            exact: true,
          })
          .press('Enter')
        await checkForm(page, false)
        if (type !== 'Atributo') await checkLinkedArt(page)
        if (checkEffects) await checkEffectHelp(page)
      })
    }
  })
}
