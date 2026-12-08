import { expect, test } from '@playwright/test'

const partyUrl = '/grupo/fixture.party-helper-presentation'

test('REQ-107: apresenta abertura e ação na ordem do MSW e restaura o estado final', async ({
  page,
}) => {
  test.setTimeout(45_000)
  await page.goto(partyUrl)
  const sequence = page.getByRole('region', { name: 'Vezes dos ajudantes' })
  await expect(sequence).toContainText('Ajudante 1')
  await expect(sequence).toContainText('Movimento')
  await expect(
    sequence.getByRole('region', { name: 'Mapa' }).getByRole('button', {
      name: /Ajudante 1 está aqui/,
    }),
  ).toBeDisabled()
  await expect(sequence).toContainText('Antecipação')
  await expect(sequence).toContainText('Viajante ferido')
  await expect(sequence).toContainText('Combate iniciado')
  await expect(sequence).toContainText('Turno de')
  await expect(sequence).toContainText('Combate encerrado')
  await expect(sequence).toHaveCount(0)
  await expect(
    page.getByText('Combate iniciado', { exact: false }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Encerrar a vez' }).click()
  await expect(sequence).toBeVisible()
  await expect(sequence).toContainText('Movimento')
  await expect(
    sequence.getByRole('region', { name: 'Mapa' }).getByRole('button', {
      name: /Ajudante 1 está aqui/,
    }),
  ).toBeDisabled()
  await expect(sequence).toContainText('Antecipação')
  await expect(sequence).toContainText('Viajante ferido')
  await expect(sequence).toContainText('Combate iniciado')
  await expect(sequence).toContainText('Turno de')
  await expect(sequence).toContainText('Combate encerrado')
  await expect(sequence).toHaveCount(0)
  await expect(
    page.getByRole('list', { name: 'Transições de combate' }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Encerrar a vez' }),
  ).toBeEnabled()
})

test('REQ-108: bloqueia intenções durante o avanço e a apresentação e permite pular', async ({
  page,
}) => {
  let actions = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/actions'))
      actions++
  })
  await page.goto(partyUrl)
  const skip = page.getByRole('button', { name: 'Pular apresentação' })
  await skip.click()
  const pass = page.getByRole('button', { name: 'Encerrar a vez' })
  await pass.click()
  await expect(pass).toBeDisabled()
  await expect(skip).toBeVisible()
  await expect(pass).toBeHidden()
  await page.keyboard.press('Enter')
  await expect(skip).toBeVisible()
  expect(actions).toBe(1)
  await skip.click()
  await expect(pass).toBeEnabled()
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-131 e REQ-132: ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('identifica o membro da vez, mostra o passo e pula pelo teclado sem rolagem horizontal', async ({
      page,
    }) => {
      await page.goto(partyUrl)
      const sequence = page.getByRole('region', { name: 'Vezes dos ajudantes' })
      await expect(sequence).toContainText(/Passo 1 de \d+/)
      await expect(sequence).toContainText(
        'Ações indisponíveis durante a apresentação.',
      )
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true)
      const skip = sequence.getByRole('button', { name: 'Pular apresentação' })
      await skip.focus()
      await page.keyboard.press('Enter')
      await expect(sequence).toHaveCount(0)
      await page
        .getByRole('banner')
        .getByText('Membros', { exact: true })
        .click()
      const members = page.getByRole('list', { name: 'Membros' })
      await expect(members.locator('[aria-current="true"]')).toHaveCount(1)
      await expect(members.locator('[aria-current="true"]')).toContainText(
        'Lia (host)',
      )
    })
  })
}

test('REQ-132: com movimento reduzido os passos trocam sem animação e mantêm a ordem', async ({
  page,
}) => {
  test.setTimeout(45_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(partyUrl)
  const sequence = page.getByRole('region', { name: 'Vezes dos ajudantes' })
  const step = sequence.locator('.campaign-reveal')
  await expect(sequence).toContainText(/Passo 1 de \d+/)
  expect(await step.evaluate((el) => getComputedStyle(el).animationName)).toBe(
    'none',
  )
  await expect(sequence).toContainText(/Passo 2 de \d+/)
  await expect(sequence).toContainText('Movimento')
  await expect(sequence).toHaveCount(0, { timeout: 30_000 })
})

test('REQ-132: com movimento normal o passo entra com animação', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(partyUrl)
  const step = page
    .getByRole('region', { name: 'Vezes dos ajudantes' })
    .locator('.campaign-reveal')
  expect(await step.evaluate((el) => getComputedStyle(el).animationName)).toBe(
    'campaign-reveal',
  )
})
