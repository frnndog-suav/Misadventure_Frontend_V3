import { expect, test, type Locator, type Page } from '@playwright/test'

async function expectNoOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBe(0)
}

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let index = 0; index < 160; index++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement))
      break
  }
  await expect(target).toBeFocused()
  await expect(target).toHaveCSS('outline-color', 'rgb(127, 184, 255)')
  await expect(target).toHaveCSS('outline-style', 'solid')
}

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-115 e REQ-116 — campanha solo com teclado', async ({ page }) => {
      await page.goto('/')
      await page.getByRole('button', { name: 'Carregar jogo' }).click()
      const saves = page.getByRole('region', { name: 'Seus jogos' })
      await expect(
        saves.getByText('Os Teimosos', { exact: true }),
      ).toBeVisible()
      await expectNoOverflow(page)
      await page.keyboard.press('Escape')
      await expect(saves).toHaveCount(0)
      await tabTo(page, page.getByRole('link', { name: 'Jogar' }))
      await page.keyboard.press('Enter')
      await tabTo(page, page.getByRole('button', { name: 'Campanha' }))
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/\/jogar\/campanha$/)
      // A tela da campanha, com o "Novo jogo", chega na T-345.
      await page.goto('/novo')

      const group = page.getByRole('textbox', { name: 'Nome do grupo' })
      await tabTo(page, group)
      await page.keyboard.type('Os Teimosos')
      await tabTo(
        page,
        page.getByRole('textbox', { name: 'Nome do personagem' }),
      )
      await page.keyboard.type('Lia')
      await tabTo(page, page.getByRole('button', { name: 'Próximo' }))
      await page.keyboard.press('Enter')
      // REQ-291: classes em ordem alfabética; o Tab entra pela primeira.
      const warrior = page.getByRole('radio', { name: /^Guerreiro/ })
      const rogue = page.getByRole('radio', { name: /^Ladino/ })
      await tabTo(page, warrior)
      await page.keyboard.press('Space')
      await expect(warrior).toBeChecked()
      await page.keyboard.press('ArrowRight')
      await expect(rogue).toBeChecked()
      await expect(rogue).toBeFocused()
      await expect(rogue).toHaveCSS('outline-color', 'rgb(127, 184, 255)')
      await expect(rogue).toHaveCSS('outline-style', 'solid')
      await page.keyboard.press('ArrowLeft')
      await expect(warrior).toBeChecked()
      await expect(
        page.getByRole('heading', { level: 2, name: /^Guerreiro/ }),
      ).toBeVisible()
      await expectNoOverflow(page)
      await tabTo(page, page.getByRole('button', { name: 'Próximo' }))
      await page.keyboard.press('Enter')
      await expect(
        page.getByRole('button', { name: 'Criar grupo' }),
      ).toBeEnabled()
      await expectNoOverflow(page)
      await tabTo(page, page.getByRole('button', { name: 'Criar grupo' }))
      await page.keyboard.press('Enter')

      await tabTo(page, page.getByRole('button', { name: 'Menu' }))
      await page.keyboard.press('Enter')
      const endSession = page.getByRole('button', { name: 'Encerrar sessão' })
      await expect(endSession).toBeEnabled()
      await tabTo(page, endSession)
      await page.keyboard.press('Enter')
      await expect(saves.getByRole('status')).toHaveText('Sessão encerrada.')
      await tabTo(
        page,
        saves
          .getByRole('row')
          .filter({ hasText: 'Os Teimosos' })
          .getByRole('button', { name: 'Continuar' }),
      )
      await page.keyboard.press('Enter')
      await expect(page.getByText('Rodada 1')).toBeVisible()

      // REQ-362: o avatar do host abre o resumo.
      const avatar = page.getByRole('button', { name: 'Resumo de Lia' })
      await tabTo(page, avatar)
      await page.keyboard.press('Enter')
      const summary = page.getByRole('dialog', { name: 'Resumo de Lia' })
      await expect(summary).toBeVisible()
      await expectNoOverflow(page)
      await page.keyboard.press('Escape')
      await expect(summary).toHaveCount(0)
      await expect(avatar).toBeFocused()

      // REQ-145: a seção do membro fica na ficha, aberta pelo tambor.
      const character = page.getByRole('region', { name: 'Lia', exact: true })
      const roster = page.getByRole('list', { name: 'Membros' })
      await tabTo(
        page,
        roster.getByRole('button', { name: 'Lia', exact: true }),
      )
      await page.keyboard.press('Enter')
      await expect(character.getByText(/^Zona atual: /)).toBeVisible()
      await expectNoOverflow(page)
      await page.keyboard.press('Escape')
      await expect(character).toHaveCount(0)

      const map = page.getByRole('region', { name: 'Mapa' })
      const destination = map.getByRole('button', { name: /Curva de Pedra/ })
      await expect(destination).toContainText('Pode ir')
      await tabTo(page, destination)
      await page.keyboard.press('Enter')
      await expect(destination).toHaveAttribute('aria-pressed', 'true')
      // REQ-139: a zona escolhida aparece num popover ancorado nela.
      const zone = page.getByRole('dialog', { name: 'Curva de Pedra' })
      await expect(zone).toContainText('Travessias')
      await expectNoOverflow(page)
      await tabTo(
        page,
        zone.getByRole('button', {
          name: 'Movimentar para Curva de Pedra',
          exact: true,
        }),
      )
      await page.keyboard.press('Enter')
      await expect(destination).toContainText('Lia está aqui')
      await expect(destination).toHaveAttribute('aria-current', 'location')

      await tabTo(page, page.getByRole('button', { name: 'Encerrar a vez' }))
      await page.keyboard.press('Enter')
      await expect(page.getByText('Rodada 2', { exact: true })).toBeVisible()
      // REQ-139: as ações ficam no popover da zona onde o host está.
      await tabTo(page, map.locator('[aria-current="location"]'))
      await page.keyboard.press('Enter')
      await tabTo(
        page,
        page.getByRole('button', { name: 'Ir ao Mercado', exact: true }),
      )
      await page.keyboard.press('Enter')
      const market = page.getByRole('region', { name: 'Mercado' })
      // REQ-359: as abas andam com as setas.
      await tabTo(page, market.getByRole('tab', { selected: true }))
      const services = market.getByRole('tab', { name: 'Serviços' })
      for (let i = 0; i < 8; i++) {
        if ((await services.getAttribute('aria-selected')) === 'true') break
        await page.keyboard.press('ArrowRight')
      }
      await expect(services).toBeFocused()
      await tabTo(
        page,
        market.getByRole('button', { name: 'Comprar Expansão do cofre' }),
      )
      await page.keyboard.press('Enter')
      await expect(
        market.getByRole('list', { name: 'Operações' }),
      ).toContainText('Comprar Expansão do cofre')
      await expectNoOverflow(page)
    })
  })
}
