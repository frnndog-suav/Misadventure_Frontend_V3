import { expect, test, type Page } from '@playwright/test'

const partyUrl = '/grupo/fixture.party-helper-presentation'

const controls = (page: Page) =>
  page.getByRole('group', { name: 'Vez dos ajudantes' })
const toasts = (page: Page) => page.locator('.toast__text')

/** Distância entre a zona de quem joga e o centro livre do mapa, em px. */
const offCenter = (page: Page) =>
  page.evaluate(() => {
    const center = (el: Element) => {
      const { left, top, width, height } = el.getBoundingClientRect()
      return [left + width / 2, top + height / 2] as const
    }
    const zone = document
      .querySelector('.zone-token[data-watched]')!
      .closest('[data-zone-id]')!
    const [ax, ay] = center(zone)
    const [bx, by] = center(document.querySelector('[data-camera-free]')!)
    return Math.hypot(ax - bx, ay - by)
  })

test('REQ-107: a vez do ajudante passa no mapa, em ordem, com avisos curtos, e termina no estado confirmado', async ({
  page,
}) => {
  test.setTimeout(45_000)
  await page.goto(partyUrl)
  const map = page.getByRole('region', { name: 'Mapa' })
  await expect(controls(page)).toBeVisible()
  // A arena e a carta do encontro não aparecem para quem assiste.
  const watched = map.locator('[data-zone-id]', {
    has: page.locator('[data-watched]'),
  })
  await expect(watched).toContainText('Porto Cinzento')
  await expect.poll(() => offCenter(page)).toBeLessThan(40)
  await expect(watched).toContainText('Bosque Sussurrante')
  await expect.poll(() => offCenter(page)).toBeLessThan(40)
  for (const text of [
    'Ajudante 1 iniciou um evento aleatório.',
    'Ajudante 1 não conseguiu resolver o evento aleatório.',
    'Ajudante 1 iniciou um combate.',
    'Ajudante 1 venceu o combate.',
  ]) {
    await expect(toasts(page).filter({ hasText: text })).toBeVisible()
    await expect(map).toBeVisible()
  }
  await expect(controls(page)).toHaveCount(0)
  // Sem pular, não há resumo.
  await expect(page.getByText('Enquanto isso, na vez dos outros:')).toHaveCount(
    0,
  )
  await expect(
    page.getByRole('button', { name: 'Encerrar a vez' }),
  ).toBeEnabled()
  await expect(
    page.getByRole('button', { name: 'Centralizar em mim' }),
  ).toBeVisible()
})

test('REQ-108: bloqueia intenções durante a vez dos outros, deixa consultar e permite pular', async ({
  page,
}) => {
  let actions = 0
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/actions'))
      actions++
  })
  await page.goto(partyUrl)
  const skip = controls(page).getByRole('button', { name: 'Pular' })
  await skip.click()
  const pass = page.getByRole('button', { name: 'Encerrar a vez' })
  await pass.click()
  await expect(skip).toBeVisible()
  await expect(pass).toHaveCount(0)
  await page.getByRole('button', { name: 'Inventário', exact: true }).click()
  const inventory = page.getByRole('dialog', { name: 'Inventário' })
  await expect(inventory).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(inventory).toHaveCount(0)
  expect(actions).toBe(1)
  await skip.click()
  await expect(pass).toBeEnabled()
  await expect(
    page.getByText('Enquanto isso, na vez dos outros:'),
  ).toBeVisible()
})

test('REQ-295: na vez dos outros, quem assiste não move nem amplia o mapa', async ({
  page,
}) => {
  await page.goto(partyUrl)
  await expect(controls(page)).toBeVisible()
  await expect.poll(() => offCenter(page)).toBeLessThan(40)
  const content = page.locator('[data-camera-content]')
  const zoom = () =>
    content.evaluate((el) => el.style.transform.split('scale')[1])
  const before = await zoom()
  const box = (await page
    .getByRole('group', { name: 'Câmera do mapa' })
    .boundingBox())!
  await page.mouse.move(box.x + 400, box.y + 300)
  await page.mouse.wheel(0, -300)
  await page.mouse.down()
  await page.mouse.move(box.x + 600, box.y + 380, { steps: 4 })
  await page.mouse.up()
  await expect.poll(() => offCenter(page)).toBeLessThan(40)
  expect(await zoom()).toBe(before)
  await expect(page.getByRole('button', { name: 'Aproximar' })).toHaveCount(0)
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-131 e REQ-132: ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('identifica o membro da vez e pula pelo teclado sem rolagem horizontal', async ({
      page,
    }) => {
      await page.goto(partyUrl)
      const members = page.getByRole('list', { name: 'Membros' })
      const current = members.locator('[aria-current="true"]')
      await expect(current).toContainText('Ajudante 1')
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true)
      await controls(page).getByRole('button', { name: 'Pular' }).focus()
      await page.keyboard.press('Enter')
      await expect(controls(page)).toHaveCount(0)
      await expect(current).toHaveCount(1)
      await expect(current).toContainText('Lia (host)')
    })
  })
}

test('REQ-132: com movimento reduzido a moeda e a câmera mudam sem deslizar', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(partyUrl)
  const content = page.locator('[data-camera-content]')
  await expect(content).toHaveAttribute('data-smooth', 'true')
  expect(
    await content.evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe('0s')
  expect(
    await page
      .locator('[data-watched-token]')
      .evaluate((el) => el.getAnimations().length),
  ).toBe(0)
})
