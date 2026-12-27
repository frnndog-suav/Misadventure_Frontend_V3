import { expect, test } from '@playwright/test'
// Em `/` a área de status da ponte (REQ-01) vem antes da de "Seus jogos"// (REQ-14): `.first()` escolhe a da ponte.

const viewports = [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]

for (const viewport of viewports) {
  test.describe(`REQ-02: rota inicial em ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-02: não existe rolagem horizontal', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('status').first()).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
}

test('REQ-02: fundo e texto usam os tokens do tema escuro', async ({
  page,
}) => {
  await page.goto('/')
  const colors = await page.evaluate(() => {
    const probe = document.createElement('div')
    document.body.append(probe)
    probe.style.color = 'var(--color-bg)'
    const bg = getComputedStyle(probe).color
    probe.style.color = 'var(--color-text)'
    const text = getComputedStyle(probe).color
    probe.remove()
    const body = getComputedStyle(document.body)
    return { bg, text, bodyBg: body.backgroundColor, bodyText: body.color }
  })
  expect(colors.bg).not.toBe('')
  expect(colors.bodyBg).toBe(colors.bg)
  expect(colors.bodyText).toBe(colors.text)
})

test('REQ-02: títulos em Cinzel Decorative e textos em IM Fell English', async ({
  page,
}) => {
  await page.goto('/')
  const title = page.getByRole('heading', { level: 1, name: 'Misadventures' })
  const status = page.getByRole('status').first()
  await expect(title).toHaveCSS('font-family', /Cinzel Decorative/)
  await expect(status).toHaveCSS('font-family', /IM Fell English/)
})

test('REQ-02: as duas famílias carregam com o app', async ({ page }) => {
  await page.goto('/')
  for (const font of [
    '400 16px "Cinzel Decorative"',
    '700 16px "Cinzel Decorative"',
    '900 16px "Cinzel Decorative"',
    '16px "IM Fell English"',
    'italic 16px "IM Fell English"',
  ]) {
    const faces = await page.evaluate(async (family) => {
      return (await document.fonts.load(family)).length
    }, font)
    expect(faces, font).toBeGreaterThan(0)
  }
})
