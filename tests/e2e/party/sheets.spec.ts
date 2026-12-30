import { expect, test, type Page } from '@playwright/test'
import { openSheetFromGroup } from './sheet'

test('REQ-137 e REQ-349: o descarte abre em carrossel com a última carta no centro, sempre que abre', async ({
  page,
}) => {
  await page.goto('/grupo/party-technique')
  const pile = page.getByRole('button', { name: /^Descarte/ })
  const dialog = page.getByRole('dialog', { name: /^Descarte/ })
  const centered = () =>
    dialog.evaluate((el) => {
      const list = el.querySelector('.discard-viewer__list')!
      const card = list.querySelector('[aria-current]')!
      const a = list.getBoundingClientRect()
      const b = card.getBoundingClientRect()
      return (
        card === list.lastElementChild &&
        Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 2
      )
    })
  await pile.click()
  await expect(dialog).toContainText('6 de 6')
  await expect.poll(centered).toBe(true)
  await dialog.getByRole('button', { name: 'Carta anterior' }).click()
  await expect(dialog).toContainText('5 de 6')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(pile).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toContainText('6 de 6')
  await expect.poll(centered).toBe(true)
})

test('REQ-145: a ficha do ajudante cabe na janela, com o resumo parado e sem ações', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/fixture.party-with-2-helpers')
  await page
    .getByRole('list', { name: 'Membros' })
    .getByRole('button', { name: 'Ajudante 1' })
    .first()
    .click()
  const sheet = page.getByRole('dialog', { name: 'Ajudante 1' })
  await expect(sheet).toBeInViewport({ ratio: 1 })
  const more = sheet.locator('.helper-sheet__more')
  await more.evaluate((el) => el.scrollTo(0, el.scrollHeight))
  await expect(sheet.locator('.helper-sheet__summary')).toBeInViewport({
    ratio: 1,
  })
  await expect(
    sheet.getByRole('button', { name: /Negociar|Equipar|Guardar/ }),
  ).toHaveCount(0)
})

const swordsman =
  'Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.'

/** Troca a especialização das respostas pela de texto mais longo (REQ-370). */
async function asSwordsman(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.addInitScript(() => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      const response = await fetch(input, init)
      if (!/\/parties\/[^/]+(\/session)?$/.test(String(input))) return response
      const party = await response.json()
      for (const { player } of party.members) {
        player.specializations = [
          {
            classId: 'warrior',
            specializationId: 'swordsman',
            deckLockMet: false,
          },
        ]
        for (const choice of player.questChoices)
          if (choice.type === 'takeTrialQuest')
            choice.specializationId = 'swordsman'
      }
      return Response.json(party, { status: response.status })
    }
  })
}

test('REQ-370: o texto mais longo cabe na provação, no resumo e na ficha do host em 1280×720', async ({
  page,
}) => {
  await asSwordsman(page)
  await page.goto('/grupo/fixture.quest-progress')
  await page.getByRole('button', { name: 'Resumo de Lia' }).click()
  const summary = page.getByRole('dialog', { name: 'Resumo de Lia' })
  await expect(summary).toBeInViewport({ ratio: 1 })
  await summary.getByText(swordsman).scrollIntoViewIfNeeded()
  await expect(summary.getByText(swordsman)).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await openSheetFromGroup(page, 'Lia')
  const sheet = page.getByRole('dialog', { name: 'Lia', exact: true })
  const texts = sheet.getByText(swordsman)
  await expect(texts).toHaveCount(2)
  for (const text of await texts.all()) {
    await text.scrollIntoViewIfNeeded()
    await expect(text).toBeInViewport({ ratio: 1 })
  }
  const accept = sheet.getByRole('button', {
    name: /Aceitar provação.*Espadachim/,
  })
  await accept.scrollIntoViewIfNeeded()
  await expect(accept).toBeInViewport({ ratio: 1 })
  await accept.click({ trial: true })
})

test('REQ-370: o texto mais longo cabe na ficha do ajudante em 1280×720', async ({
  page,
}) => {
  await asSwordsman(page)
  await page.goto('/grupo/fixture.party-with-2-helpers')
  await openSheetFromGroup(page, 'Ajudante 1')
  const sheet = page.getByRole('dialog', { name: 'Ajudante 1' })
  await expect(sheet).toBeInViewport({ ratio: 1 })
  await expect(sheet.getByText(swordsman)).toBeInViewport({ ratio: 1 })
  // Os recursos seguem ao lado do texto, sem tirar altura dos equipamentos.
  const text = (await sheet.getByText(swordsman).boundingBox())!
  const resources = (await sheet
    .getByRole('list', { name: 'Recursos' })
    .boundingBox())!
  expect(resources.x).toBeGreaterThanOrEqual(text.x + text.width)
  expect(resources.y).toBeLessThan(text.y + text.height)
  await expect(sheet.locator('.hud-modifiers')).toBeInViewport({ ratio: 1 })
})
