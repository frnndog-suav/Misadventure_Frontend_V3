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
        // A carta aberta ocupa a largura do layout.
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
          // REQ-325: os cantos inferiores deixam o ponteiro passar para as
          // vizinhas. Inclui a superfície inteira só na medição de recorte.
          const surface = node as HTMLElement
          surface.style.pointerEvents = 'auto'
          const covered = corners.some(
            ([x, y]) =>
              document.elementFromPoint(x, y)?.closest('[role=group]') !== node,
          )
          surface.style.removeProperty('pointer-events')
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
      // REQ-304: o mapa segue por baixo da mão, até o fim da janela.
      expect(map.y + map.height).toBeCloseTo(height, 0)
      expect(top).toBeLessThan(height)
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

    test('REQ-300: a carta retorna com transição sem mover as vizinhas nem oscilar na borda', async ({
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

    test('REQ-325: troca rápida e estável na faixa de sobreposição', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.locator('.table-hand__fan')
      const slots = hand.locator('.table-hand__card')
      await expect(slots).toHaveCount(7)
      const box = (await slots.nth(3).boundingBox())!
      const expanded = () =>
        slots.evaluateAll((nodes) =>
          nodes.flatMap((slot, i) => {
            const card = slot.querySelector<HTMLElement>('.detail-card')!
            return card.getBoundingClientRect().width >= card.offsetWidth - 1
              ? [i]
              : []
          }),
        )
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion })
        const entries = await hand.evaluateHandle((fan) => {
          const entered: number[] = []
          fan
            .querySelectorAll('.table-hand__card')
            .forEach((node, i) =>
              node.addEventListener('pointerenter', () => entered.push(i)),
            )
          return entered
        })
        for (const index of [3, 4, 3, 2, 3]) {
          await page.mouse.move(
            box.x + (index - 2.5) * box.width,
            box.y + box.height / 4,
          )
          // Abre na hora, em um movimento curto (T-415).
          await expect.poll(expanded, { intervals: [20] }).toEqual([index])
        }
        await page.waitForTimeout(450)
        expect(await expanded()).toEqual([3])
        expect(await entries.jsonValue()).toEqual([3, 4, 3, 2, 3])
        await page.mouse.move(0, 0)
      }
    })

    test('REQ-308: passar de uma carta à vizinha troca a ampliada, e a que volta fica atrás', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      const cards = hand.getByRole('group')
      await expect(cards).toHaveCount(7)
      const slots = hand.locator('.table-hand__card')
      const width = async (index: number) =>
        (await cards.nth(index).boundingBox())!.width
      // A largura em repouso muda com o giro de cada carta no leque.
      const rest: number[] = []
      for (let index = 0; index < 7; index++) rest.push(await width(index))
      const full = await cards
        .nth(2)
        .evaluate((n) => (n as HTMLElement).offsetWidth)
      const centers: number[] = []
      for (const index of [2, 3, 4]) {
        const box = (await slots.nth(index).boundingBox())!
        centers.push(box.x + box.width / 2)
      }
      const y = viewport.height - 20
      await page.mouse.move(centers[0]!, y)
      await expect.poll(() => width(2)).toBeCloseTo(full, 0)

      // Ida e volta na linha de baixo do leque, uma vaga por vez.
      for (const [from, to] of [
        [2, 3],
        [3, 4],
        [4, 3],
      ] as const) {
        await page.mouse.move(centers[to - 2]!, y)
        const [leaving, entering] = await slots.evaluateAll(
          (nodes, pair) =>
            pair.map((i) => Number(getComputedStyle(nodes[i]!).zIndex)),
          [from, to] as const,
        )
        expect(leaving).toBeLessThan(entering!)
        await expect.poll(() => width(to)).toBeCloseTo(full, 0)
        await expect.poll(() => width(from)).toBeCloseTo(rest[from]!, 0)
      }

      // Uma carta com foco segue aberta, mas a do ponteiro fica na frente.
      await cards.nth(4).focus()
      await page.mouse.move(centers[1]!, y)
      await expect.poll(() => width(3)).toBeCloseTo(full, 0)
      const order = await slots.evaluateAll((nodes) =>
        [3, 4].map((i) => Number(getComputedStyle(nodes[i]!).zIndex)),
      )
      expect(order[0]).toBeGreaterThan(order[1]!)
    })

    test('REQ-308: cartas mais espaçadas, retorno gradual e leque inteiro na janela', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const hand = page.getByRole('region', { name: 'Mão (7)' })
      await expect(hand.getByRole('group')).toHaveCount(7)
      const slots = hand.locator('.table-hand__card')
      const step = () =>
        slots.first().evaluate((n) => {
          const rem = parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          )
          return (n as HTMLElement).offsetWidth / rem
        })
      expect(await step()).toBeGreaterThan(5)

      const motion = await hand
        .getByRole('group')
        .first()
        .evaluate((n) => {
          const style = getComputedStyle(n)
          return [style.transitionDuration, style.transitionTimingFunction]
        })
      expect(parseFloat(motion[0]!)).toBeGreaterThan(0.3)
      expect(motion[1]).toMatch(/^ease-out/)

      // Mão grande: as cartas repetidas servem só para medir o leque.
      await hand.locator('.table-hand__fan').evaluate((fan) => {
        const source = fan.firstElementChild!
        while (fan.childElementCount < 30) {
          fan.append(source.cloneNode(true))
        }
        fan
          .closest<HTMLElement>('.table-hand')!
          .style.setProperty('--hand-size', '30')
        Array.from(fan.children).forEach((slot, i) =>
          (slot as HTMLElement).style.setProperty('--hand-index', String(i)),
        )
      })
      expect(await step()).toBeGreaterThan(0)
      await expect
        .poll(() =>
          slots.evaluateAll((nodes) =>
            nodes.every((n) => {
              const box = n.firstElementChild!.getBoundingClientRect()
              return box.left >= 0 && box.right <= innerWidth
            }),
          ),
        )
        .toBe(true)
      await expectNoOverflow(page)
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
      // Sem os dados da carta, o clique direito na zona não abre o detalhe.
      await expect(zone).toContainText('Porto Cinzento')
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
      // Sem os dados da carta, o clique direito na zona não abre o detalhe.
      await expect(zone).toContainText('Porto Cinzento')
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
