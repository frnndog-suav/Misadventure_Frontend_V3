import { expect, test, type Page } from '@playwright/test'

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

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test.beforeEach(async ({ page }) => {
      await page.goto('/')
      await page.evaluate(() => localStorage.clear())
    })

    test('REQ-128: mapa em perspectiva, mão em leque na borda inferior e contadores', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const map = page.getByRole('region', { name: 'Mapa' })
      await expect(map).toBeVisible()
      await expect(map.locator('.campaign-map-grid')).toHaveCSS(
        'transform',
        /matrix3d/,
      )
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      await expect(hand.getByRole('group')).toHaveCount(7)
      await expect(
        hand.getByRole('img', { name: 'Deck: 53 cartas' }),
      ).toBeVisible()
      await expect(
        hand.getByRole('img', { name: 'Descarte: 0 cartas' }),
      ).toBeVisible()
      const box = await hand.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height)
      await expectNoOverflow(page)

      const card = hand.getByRole('group').nth(3)
      const before = await card.boundingBox()
      await card.hover()
      await expect
        .poll(async () => (await card.boundingBox())?.width ?? 0)
        .toBeGreaterThan(before!.width)
      await expect(
        page.getByRole('button', { name: 'Encerrar a vez' }),
      ).toBeVisible()
    })

    test('REQ-198: a carta ampliada da mão aparece inteira, sem corte, e as vizinhas continuam visíveis', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      const cards = hand.getByRole('group')
      await expect(cards).toHaveCount(7)
      for (const index of [0, 3, 6]) {
        const card = cards.nth(index)
        const before = (await card.boundingBox())!
        await card.hover()
        // Espera o fim da transição (REQ-300): a carta na largura do layout.
        const full = await card.evaluate((n) => (n as HTMLElement).offsetWidth)
        expect(full).toBeGreaterThan(before.width * 1.5)
        await expect
          .poll(async () => (await card.boundingBox())?.width ?? 0)
          .toBeCloseTo(full, 0)
        // A carta cabe na tela e nenhum contêiner esconde um canto dela.
        const clipped = await card.evaluate((node) => {
          const box = node.getBoundingClientRect()
          const inside =
            box.left >= 0 &&
            box.top >= 0 &&
            box.right <= innerWidth &&
            box.bottom <= innerHeight
          const corners = [
            [box.left + 3, box.top + 3],
            [box.right - 3, box.top + 3],
            [box.left + 3, box.bottom - 3],
            [box.right - 3, box.bottom - 3],
          ] as const
          const covered = corners.some(
            ([x, y]) =>
              document.elementFromPoint(x, y)?.closest('[role=group]') !== node,
          )
          return { inside, covered }
        })
        expect(clipped).toEqual({ inside: true, covered: false })
        // O conteúdo do frame cabe e aparece: título legível e sub-linha com largura.
        const title = await card.getByRole('heading').boundingBox()
        expect(title!.height).toBeGreaterThan(10)
        expect(title!.width).toBeGreaterThan(20)
        const subtitle = await card
          .locator('.ma-subtitle-viewport')
          .boundingBox()
        expect(subtitle!.width).toBeGreaterThan(20)
        for (const other of [index - 1, index + 1]) {
          if (other < 0 || other > 6) continue
          await expect(cards.nth(other)).toBeVisible()
        }
      }
      await expectNoOverflow(page)
    })

    test('REQ-129: clique direito abre o detalhe, sem o menu do navegador; Esc devolve o foco', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const card = page
        .getByRole('region', { name: 'Mão (7)' })
        .getByRole('group')
        .first()
      await card.click({ button: 'right' })
      const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('article')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      await expect(card).toBeFocused()

      await card.press('Shift+F10')
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(card).toBeFocused()
    })

    test('REQ-300: em repouso o leque mostra título e arte, sem cobrir a mesa nem rolar a página', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      const cards = hand.getByRole('group')
      await expect(cards).toHaveCount(7)
      const height = page.viewportSize()!.height
      for (let index = 0; index < 7; index++) {
        const card = cards.nth(index)
        const title = (await card.getByRole('heading').boundingBox())!
        expect(title.y + title.height).toBeLessThanOrEqual(height)
        // Ao menos 2,5rem do ícone padrão (a arte) aparecem na tela.
        const art = (await card
          .locator('.ma-standard-art__icon')
          .boundingBox())!
        expect(height - art.y).toBeGreaterThanOrEqual(40)
        await expect(card.locator('.ma-attribute-icon')).toHaveCount(0)
      }
      const map = (await page
        .getByRole('region', { name: 'Mapa' })
        .boundingBox())!
      const top = (await hand.boundingBox())!.y
      expect(map.y + map.height).toBeLessThanOrEqual(top + 1)
      const end = (await page
        .getByRole('button', { name: 'Encerrar a vez' })
        .boundingBox())!
      expect(end.y + end.height).toBeLessThanOrEqual(height)
      await cards.nth(3).focus()
      expect(
        await page.evaluate(() => [
          document.scrollingElement!.scrollTop,
          document.querySelector('.hud')!.scrollTop,
          document.scrollingElement!.scrollHeight <= innerHeight,
        ]),
      ).toEqual([0, 0, true])
    })

    test('REQ-300: ampliar e reduzir a carta transita sem mover as vizinhas nem oscilar na borda', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const cards = page
        .getByRole('region', { name: 'Mão (7)' })
        .getByRole('group')
      await expect(cards).toHaveCount(7)
      const card = cards.nth(2)
      const rest = (await card.boundingBox())!
      const neighbors = [
        (await cards.nth(1).boundingBox())!,
        (await cards.nth(3).boundingBox())!,
      ]
      const transition = () =>
        card.evaluate((node) => getComputedStyle(node).transitionProperty)
      expect(await transition()).toContain('transform')
      // Ponteiro no último pixel da tela: a carta abre e continua aberta.
      await page.mouse.move(
        rest.x + rest.width / 2,
        page.viewportSize()!.height - 1,
      )
      const width = async () => (await card.boundingBox())!.width
      const full = await card.evaluate((n) => (n as HTMLElement).offsetWidth)
      await expect.poll(width).toBeCloseTo(full, 0)
      await page.waitForTimeout(300)
      expect(await width()).toBeCloseTo(full, 0)
      expect(await cards.nth(1).boundingBox()).toEqual(neighbors[0])
      expect(await cards.nth(3).boundingBox()).toEqual(neighbors[1])
      await page.mouse.move(0, 0)
      await expect.poll(width).toBeCloseTo(rest.width, 0)

      await page.emulateMedia({ reducedMotion: 'reduce' })
      expect(await transition()).not.toContain('transform')
      await card.hover()
      expect(await width()).toBeCloseTo(full, 0)
    })

    test('REQ-228: atributo sem arte usa o fundo e o ícone padrão na mão e no detalhe', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      const card = hand
        .getByRole('group', { name: 'Força', exact: true })
        .first()
      await expect(card.locator('.ma-standard-art__background')).toBeAttached()
      await expect(card.locator('.ma-standard-art__icon')).toHaveAttribute(
        'src',
        /\/strength\.webp$/,
      )
      await card.click({ button: 'right' })
      const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
      await expect(
        dialog.getByRole('article').locator('.ma-standard-art__background'),
      ).toBeVisible()
      await expect(dialog.locator('.ma-standard-art__icon')).toHaveAttribute(
        'src',
        /\/strength\.webp$/,
      )
    })

    test('REQ-306: a carta ocupa a altura da janela, os textos crescem junto e o clique fora fecha', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const zone = page
        .getByRole('region', { name: 'Mapa' })
        .locator('[aria-current="location"]')
      await zone.click({ button: 'right' })
      const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
      const card = dialog.getByRole('article')
      await expect(card).toBeVisible()
      const box = (await card.boundingBox())!
      expect(box.height).toBeCloseTo(viewport.height - 48, 0)
      expect(box.width / box.height).toBeCloseTo(848 / 1264, 2)
      expect(box.x + box.width / 2).toBeCloseTo(viewport.width / 2, 0)
      for (const name of ['Fechar', 'Ver informações da carta']) {
        const button = (await dialog
          .getByRole('button', { name })
          .boundingBox())!
        expect(button.x).toBeGreaterThan(box.x + box.width)
        expect(button.x + button.width).toBeLessThanOrEqual(viewport.width)
      }
      // O texto acompanha a escala da carta (altura do título / da carta).
      const title = (await card.getByRole('heading').boundingBox())!
      expect(title.height / box.height).toBeGreaterThan(0.02)
      await expectNoOverflow(page)

      await dialog
        .getByRole('button', { name: 'Ver informações da carta' })
        .click()
      const info = page.getByRole('dialog', { name: /^Informações: / })
      await expect(info).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Escape')
      await expect(info).toHaveCount(0)
      await expect(card).toBeVisible()

      await page.mouse.click(20, viewport.height / 2)
      await expect(dialog).toHaveCount(0)
      await expect(zone).toBeFocused()
    })

    test('REQ-306: aberto de dentro do popover da zona, o detalhe continua aberto ao ver as informações', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      await page
        .getByRole('region', { name: 'Mapa' })
        .locator('[aria-current="location"]')
        .click()
      const popover = page.getByRole('dialog').first()
      const card = popover.getByRole('group').first()
      await card.click({ button: 'right' })
      const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
      await dialog
        .getByRole('button', { name: 'Ver informações da carta' })
        .click()
      await expect(
        page.getByRole('dialog', { name: /^Informações: / }),
      ).toBeVisible()
      await page.keyboard.press('Escape')
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(card).toBeFocused()
    })

    test('REQ-138: o detalhe da carta cobre a tela inteira', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const zone = page
        .getByRole('region', { name: 'Mapa' })
        .getByRole('button')
        .first()
      await zone.click({ button: 'right' })
      const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
      await expect(dialog.getByRole('article')).toBeVisible()
      const box = await page.locator('.overlay-backdrop').boundingBox()
      const viewport = page.viewportSize()
      expect(box).toEqual({
        x: 0,
        y: 0,
        width: viewport!.width,
        height: viewport!.height,
      })
      await dialog.getByRole('button', { name: 'Fechar' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(zone).toBeFocused()
    })
  })
}
