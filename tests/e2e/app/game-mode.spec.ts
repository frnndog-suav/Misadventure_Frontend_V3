import { expect, test } from '@playwright/test'

test('REQ-322: Modo de jogo usa o fundo de Novo jogo e respeita movimento reduzido', async ({
  page,
}) => {
  const background = () =>
    page.getByRole('main').evaluate((main) => {
      const style = getComputedStyle(main, '::before')
      return { image: style.backgroundImage, animation: style.animation }
    })

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/novo')
  const reference = await background()
  expect(reference.image).not.toBe('none')
  await page.goto('/jogar')
  expect(await background()).toEqual(reference)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await background()).image).toBe(reference.image)
  expect(
    await page
      .getByRole('main')
      .evaluate((main) => getComputedStyle(main, '::before').animationName),
  ).toBe('none')
})

test('REQ-314 e REQ-315: "Jogar" abre o modo de jogo; o teclado percorre os modos', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Jogar' }).click()
  await expect(page).toHaveURL(/\/jogar$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Modo de jogo' }),
  ).toBeVisible()
  const order = page.getByRole('list', { name: 'Ordem atual da campanha' })
  await expect(order.getByRole('listitem')).toContainText([
    'Coleção de Teste',
    'Segunda Dimensão',
  ])

  const soon = page.getByRole('button', { name: 'Em breve' }).first()
  await soon.hover()
  await expect(
    page.getByText('Este modo ainda não está disponível.'),
  ).toBeVisible()
  await expect(order).toHaveCount(0)

  const campaign = page.getByRole('button', { name: 'Campanha' })
  await campaign.focus()
  await expect(order).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(soon).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/jogar$/)

  await campaign.click()
  await expect(page).toHaveURL(/\/jogar\/campanha$/)
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-314: ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-314: modos, explicação, ordem e "Voltar" cabem sem rolar a página', async ({
      page,
    }) => {
      await page.goto('/jogar')
      await expect(
        page.getByRole('list', { name: 'Ordem atual da campanha' }),
      ).toBeVisible()
      const overflow = await page.evaluate(() => ({
        x:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        y:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      }))
      expect(overflow.x).toBeLessThanOrEqual(0)
      expect(overflow.y).toBeLessThanOrEqual(0)
      await expect(page.getByRole('link', { name: 'Voltar' })).toBeInViewport()
    })
  })
}
