import { expect, test } from '@playwright/test'
import { chooseCollection, openCard } from '../editor/helpers'

test.describe('REQ-226: regras do jogo (MSW)', () => {
  test('REQ-243: Voltar ao topo restaura a rolagem da página de regras', async ({
    page,
  }) => {
    await page.goto('/regras')
    await expect(
      page.getByRole('navigation', { name: 'Sumário' }),
    ).toBeVisible()
    const backToTop = page.getByRole('button', { name: /Voltar ao topo/ })
    await expect(backToTop).toBeHidden()
    await page.evaluate(() => window.scrollTo(0, 800))
    await expect(backToTop).toBeVisible()
    await backToTop.click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(backToTop).toBeHidden()
  })

  test('REQ-226: a tela inicial leva a /regras e o sumário leva a uma seção', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Regras' }).click()
    await expect(page).toHaveURL(/\/regras$/)
    await expect(
      page.getByRole('heading', { name: 'Regras', level: 1 }),
    ).toBeVisible()
    const toc = page.getByRole('navigation', { name: 'Sumário' })
    await toc.getByRole('link', { name: '24.3 Boosters' }).click()
    await expect(page).toHaveURL(/\/regras$/)
    await expect(
      page.getByRole('heading', { name: /^24\.3 Boosters/ }),
    ).toBeInViewport()
  })

  for (const width of [360, 1280, 2560])
    test(`T-423: a página não rola na horizontal em ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 720 })
      await page.goto('/regras')
      const toc = page.getByRole('navigation', { name: 'Sumário' })
      const link = toc.getByRole('link', { name: '24.3 Boosters' })
      await expect(toc).toBeVisible()
      await expect(link).toBeVisible({ visible: width > 960 })
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
      // T-433: os diagramas cabem no texto e não aparecem como código.
      const flows = page.locator('.flow')
      await expect(flows.first()).toContainText('Início da vez')
      expect(
        await flows.evaluateAll((all) =>
          all.filter((flow) => flow.scrollWidth > flow.clientWidth),
        ),
      ).toEqual([])
      await expect(page.getByText('flowchart')).toHaveCount(0)
    })

  test('REQ-226: no formulário de carta, a citação abre o modal rolado até a seção; Esc fecha', async ({
    page,
  }) => {
    await page.goto('/lab/editor')
    await chooseCollection(page, /Coleção de Teste/)
    await openCard(page, 'Lâmina do Crepúsculo · Equipamento · Publicada')
    await page.getByRole('button', { name: 'Ajuda: Pico mínimo' }).click()
    await page.getByRole('button', { name: 'Regras 7.3' }).click()
    const modal = page.getByRole('dialog', { name: 'Regras 7.3' })
    await expect(modal).toBeVisible()
    await expect(
      modal.getByRole('heading', { name: /^7\.3 Regras da Energia/ }),
    ).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()
  })
})
