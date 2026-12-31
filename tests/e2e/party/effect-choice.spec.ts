import { expect, test, type Page } from '@playwright/test'
import { publishedClassesFixture } from '../../../src/mocks/publishedClassesFixture'

/** Janela de escolha das especializações (REQ-371) e ações que a abrem (REQ-372). */
async function open(page: Page, id: string) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((classes) => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/catalog/classes'))
        return Response.json(classes)
      return fetch(input, init)
    }
  }, publishedClassesFixture)
  await page.goto(`/grupo/${id}`)
}

test('REQ-371: ordenar as cartas do topo pelo teclado e confirmar', async ({
  page,
}) => {
  await open(page, 'party-escolha-oraculo')
  const dialog = page.getByRole('dialog', { name: 'Oráculo' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Subir Destreza' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('listitem').nth(1)).toContainText('Destreza')
  const confirm = dialog.getByRole('button', { name: 'Confirmar ordem' })
  await expect(confirm).toBeInViewport({ ratio: 1 })
  await confirm.click()
  await expect(dialog).toBeHidden()
})

test('REQ-371: recarregar a página mantém a janela', async ({ page }) => {
  await open(page, 'party-escolha-elemental')
  const dialog = page.getByRole('dialog', { name: 'Elemental' })
  await expect(dialog).toBeVisible()
  await page.reload()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Fogo' }).click()
  await expect(dialog).toBeHidden()
})

test('REQ-371: a carta do Espião cabe na tela, com as duas decisões', async ({
  page,
}) => {
  await open(page, 'party-escolha-espiao')
  const dialog = page.getByRole('dialog', { name: 'Espião' })
  for (const name of ['Mandar para o fundo', 'Manter']) {
    const button = dialog.getByRole('button', { name })
    await expect(button).toBeInViewport({ ratio: 1 })
  }
  const card = await dialog.locator('.effect-choice__event').boundingBox()
  expect(card!.width).toBeGreaterThan(250)
  expect(card!.height).toBeGreaterThan(300)
})

test('REQ-372: as três ações cabem na lateral e trocar materiais abre a escolha', async ({
  page,
}) => {
  await open(page, 'party-acoes-especializacao')
  for (const name of [
    'Ver topo do deck',
    'Rolar dois dados',
    'Trocar materiais',
  ])
    await expect(page.getByRole('button', { name })).toBeInViewport({
      ratio: 1,
    })
  await page.getByRole('button', { name: 'Trocar materiais' }).click()
  const dialog = page.getByRole('dialog', { name: 'Trocar materiais' })
  await dialog.getByRole('combobox').selectOption('2')
  await dialog.getByRole('button', { name: 'Trocar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Transmutador' })).toBeVisible()
})
