import { expect, test } from '@playwright/test'
import { openSheetFromGroup } from './sheet'

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-141 e REQ-142 — HUD colado, página sem rolagem e faixa de status', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const header = page.getByRole('banner')
      await expect(header.getByRole('heading', { level: 1 })).toBeVisible()

      // Cabeçalho colado no topo e nas laterais, sem margem.
      const top = await header.boundingBox()
      expect(top).not.toBeNull()
      expect(top!.x).toBe(0)
      expect(top!.y).toBe(0)
      expect(top!.width).toBe(viewport.width)

      // A página não rola em nenhum eixo.
      const overflow = await page.evaluate(() => ({
        x:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        y:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      }))
      expect(overflow).toEqual({ x: 0, y: 0 })

      // REQ-333: os recursos do host ficam dentro do cabeçalho.
      const strip = page.getByRole('list', { name: 'Status' })
      const stripBox = await strip.boundingBox()
      expect(stripBox!.y + stripBox!.height).toBeLessThanOrEqual(
        top!.y + top!.height,
      )

      // Mão fixa na borda inferior; deck no canto inferior esquerdo.
      const hand = page.getByRole('region', { name: /^Mão \(/ })
      const handBox = await hand.boundingBox()
      expect(
        Math.abs(handBox!.y + handBox!.height - viewport.height),
      ).toBeLessThanOrEqual(1)
      const deck = hand.getByRole('img', { name: /^Deck: / })
      const deckBox = await deck.boundingBox()
      expect(deckBox!.x).toBeLessThan(viewport.width / 4)

      // Palco ocupa o espaço entre a faixa e a mão, com o mapa.
      const stage = page.getByRole('region', { name: 'Palco' })
      await expect(stage.getByRole('region', { name: 'Mapa' })).toBeVisible()

      // Tooltip da faixa por ponteiro e por foco.
      const gold = strip.getByRole('img', { name: /^Ouro: \d+$/ })
      await gold.hover()
      await expect(page.getByRole('tooltip')).toContainText(
        'OuroO que éO dinheiro do jogo.',
      )
      await page.mouse.move(viewport.width - 2, viewport.height / 2)
      await expect(page.getByRole('tooltip')).toHaveCount(0)
      const vigor = strip.getByRole('img', { name: /^Vigor: / })
      await strip.getByRole('img', { name: /^Pico: / }).focus()
      await page.keyboard.press('Tab')
      await expect(vigor).toBeFocused()
      await expect(vigor).toHaveCSS('outline-style', 'solid')
      // REQ-249: nome do termo e as quatro partes do autor.
      await expect(page.getByRole('tooltip')).toContainText('VigorO que é')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('tooltip')).toHaveCount(0)
    })

    test('REQ-146 — "Inventário" e "Pasta TCG" abaixo do cabeçalho abrem modais', async ({
      page,
    }) => {
      await page.goto('/grupo/fixture.party-with-3-helpers-recovery')
      const header = page.getByRole('banner')
      const inventory = page.getByRole('button', { name: 'Inventário' })
      const folder = page.getByRole('button', { name: 'Pasta TCG' })
      await expect(
        header.getByRole('button', { name: 'Inventário' }),
      ).toHaveCount(0)
      const headerBox = (await header.boundingBox())!
      const inventoryBox = (await inventory.boundingBox())!
      const folderBox = (await folder.boundingBox())!
      expect(inventoryBox.y).toBeGreaterThanOrEqual(
        headerBox.y + headerBox.height,
      )
      expect(folderBox.x).toBeGreaterThan(inventoryBox.x)

      await inventory.focus()
      await page.keyboard.press('Enter')
      const inventoryModal = page.getByRole('dialog', { name: 'Inventário' })
      // REQ-309: só o inventário, em modal largo e sem rolagem horizontal.
      await expect(
        inventoryModal.getByRole('list', { name: 'Equipamentos' }),
      ).toHaveCount(0)
      await expect(
        inventoryModal.getByRole('heading', { name: /^Inventário \(/ }),
      ).toBeVisible()
      const viewport = page.viewportSize()!
      const rem = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).fontSize),
      )
      // A entrada do modal é animada: espera o tamanho final.
      await expect
        .poll(async () => (await inventoryModal.boundingBox())!.width)
        .toBeCloseTo(Math.min(72 * rem, viewport.width * 0.92), 0)
      expect(
        await inventoryModal
          .locator('.overlay-modal__body')
          .evaluate((body) => body.scrollWidth - body.clientWidth),
      ).toBeLessThanOrEqual(0)
      await page.keyboard.press('Escape')
      await expect(inventoryModal).toHaveCount(0)
      await expect(inventory).toBeFocused()

      await folder.click()
      const folderModal = page.getByRole('dialog', { name: 'Pasta TCG' })
      await expect(
        folderModal.getByRole('button', { name: /^Build \(/ }),
      ).toBeVisible()
      await expect(
        folderModal.getByRole('button', { name: /^Pasta \(/ }),
      ).toBeVisible()
      expect(
        await folderModal
          .locator('.overlay-modal__body')
          .evaluate((body) => body.scrollWidth - body.clientWidth),
      ).toBeLessThanOrEqual(0)
      await folderModal.getByRole('button', { name: 'Fechar' }).click()
      await expect(folderModal).toHaveCount(0)

      // A ficha do host não repete o que está nos modais.
      await openSheetFromGroup(page, 'Lia')
      const sheet = page.getByRole('dialog', { name: 'Lia' })
      await expect(sheet.getByText(/^Zona atual: /)).toBeVisible()
      await expect(
        sheet.getByRole('heading', { name: /^Build \(/ }),
      ).toHaveCount(0)
      expect(
        await sheet
          .locator('.overlay-modal__body')
          .evaluate((body) => body.scrollWidth - body.clientWidth),
      ).toBeLessThanOrEqual(0)
    })

    test('REQ-143 e REQ-301: "Menu" abre modal e "Objetivos" abre popover no cabeçalho', async ({
      page,
    }) => {
      await page.goto('/grupo/party-conclusao')
      const header = page.getByRole('banner')

      const menuButton = header.getByRole('button', { name: 'Menu' })
      await menuButton.focus()
      await page.keyboard.press('Enter')
      const menu = page.getByRole('dialog', { name: 'Menu' })
      await expect(menu).toBeVisible()
      await expect(menu.getByText(/^Dimensão: /)).toBeVisible()
      await expect(
        menu.getByText('Cidade inicial: Porto Cinzento'),
      ).toBeVisible()
      await expect(menu.getByText(/^Salvo em /)).toBeVisible()
      await expect(
        menu.getByRole('button', { name: 'Configurações' }),
      ).toHaveCount(0)
      await expect(
        menu.getByRole('button', { name: 'Encerrar sessão' }),
      ).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(menu).toHaveCount(0)
      await expect(menuButton).toBeFocused()

      const objectivesButton = header.getByRole('button', {
        name: 'Objetivos',
      })
      await objectivesButton.focus()
      await page.keyboard.press('Enter')
      const objectives = page.getByRole('dialog', { name: 'Objetivos' })
      await expect(
        objectives.getByRole('list', { name: 'Progressão' }),
      ).toContainText('Concluir a dimensão em Mina Velha')
      // O popover cabe na janela.
      await expect(objectives).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Escape')
      await expect(objectives).toHaveCount(0)
      await expect(objectivesButton).toBeFocused()

      await objectivesButton.click()
      await objectives.getByRole('button', { name: 'Fechar' }).click()
      await expect(objectives).toHaveCount(0)
      await expect(objectivesButton).toBeFocused()
    })
  })
}

test('REQ-144 e REQ-333 — relógio e grupo no cabeçalho', async ({ page }) => {
  await page.goto('/grupo/fixture.party-with-3-helpers-recovery')
  const header = page.getByRole('banner')
  const clock = header.getByRole('region', { name: 'A vez' })
  const members = header.getByRole('list', { name: 'Membros' })
  const endTurn = clock.getByRole('button', { name: 'Encerrar a vez' })

  await expect(clock).toContainText('Rodada 1')
  await expect(clock).not.toContainText('Vez de')
  await expect(clock).toContainText('pontos de ação')
  await expect(clock.getByRole('list')).toHaveCount(0)
  await expect(
    header.getByRole('heading', { level: 1, name: 'Lia' }),
  ).toBeVisible()
  await header.locator('.hud-members summary').click()
  await expect(members.getByRole('listitem')).toHaveText([
    'Ajudante 1 (IA)',
    'Lia (host)',
    'Ajudante 2 (IA)',
    'Ajudante 3 (IA)',
  ])
  await expect(members.locator('[aria-current="true"]')).toHaveText(
    'Lia (host)',
  )

  await endTurn.click()
  await page.getByRole('button', { name: 'Reenviar ação' }).click()
  await expect(clock).toContainText('Rodada 2')
})

test('REQ-145 e REQ-362 — o avatar do host abre o resumo; o nome na lista do grupo, a ficha do membro', async ({
  page,
}) => {
  await page.goto('/grupo/fixture.party-with-3-helpers-recovery')
  const header = page.getByRole('banner')
  const avatar = header.getByRole('button', { name: 'Resumo de Lia' })
  await expect(avatar).toBeVisible()
  // O avatar fica no canto superior esquerdo.
  const box = await avatar.boundingBox()
  expect(box!.x).toBeLessThan(40)
  expect(box!.y).toBeLessThan(40)

  await avatar.click()
  const summary = page.getByRole('dialog', { name: 'Resumo de Lia' })
  await expect(summary).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(summary).toHaveCount(0)
  await expect(avatar).toBeFocused()

  await openSheetFromGroup(page, 'Lia')
  const sheet = page.getByRole('dialog', { name: 'Lia', exact: true })
  await expect(sheet.getByText(/^Classe: /).first()).toBeVisible()
  await expect(sheet.getByText(/^Zona atual: /)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)

  const members = header.getByRole('list', { name: 'Membros' })
  await members.getByRole('button', { name: 'Ajudante 1' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Ajudante 1' }).getByRole('region', {
      name: 'Ajudante 1',
    }),
  ).toBeVisible()
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test(`REQ-147 e REQ-207 — modificadores no cabeçalho, equipamentos na lateral (${viewport.width}×${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-os-teimosos')
    const left = page.getByRole('complementary', {
      name: 'Modificadores do host',
    })
    const equipment = page
      .getByRole('region', { name: 'Painéis provisórios' })
      .getByRole('complementary', { name: 'Equipamentos em uso' })
    await expect(left.getByRole('img')).toHaveCount(7)
    await expect(equipment.getByRole('button')).toHaveCount(8)

    const l = await left.boundingBox()
    const stage = await page
      .getByRole('region', { name: 'Palco' })
      .boundingBox()
    expect(l!.y + l!.height).toBeLessThanOrEqual(stage!.y)
    // REQ-334: equipamentos e mapa ocupam a largura da janela.
    const e = await equipment.boundingBox()
    expect(e!.x).toBeLessThan(viewport.width * 0.02)
    expect(stage!.x + stage!.width).toBeGreaterThan(viewport.width * 0.98)
    const overflowX = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflowX).toBe(0)

    // O teclado alcança o modificador e o popover mostra "Valor final".
    await left.getByRole('img').first().focus()
    await expect(page.getByRole('tooltip')).toContainText('Valor final:')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })
}

test('REQ-151 — o popover do modificador mostra as parcelas recebidas e o valor final', async ({
  page,
}) => {
  await page.goto('/grupo/party-os-teimosos')
  const left = page.getByRole('complementary', {
    name: 'Modificadores do host',
  })
  await left.getByRole('img', { name: 'Ataque: 6' }).focus()
  const tip = page.getByRole('tooltip')
  await expect(tip.getByRole('listitem')).toHaveText([
    'Base da classe +6',
    'Pico ×1,10',
  ])
  await expect(tip).toContainText('Valor final: 6')
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test(`REQ-206 e REQ-215 — cabeçalho e controles da partida (${viewport.width}×${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-os-teimosos')
    const header = page.getByRole('banner')
    const clock = header.getByRole('region', { name: 'A vez' })

    // Pontos de ação num painel digital e, ao lado, o painel menor da rodada.
    const digits = clock.locator('.hud-clock__digits')
    const round = clock.locator('.hud-clock__round')
    await expect(digits).toBeVisible()
    await expect(round).toHaveText(/^Rodada \d+$/)
    const d = await digits.boundingBox()
    const r = await round.boundingBox()
    expect(r!.x).toBeGreaterThan(d!.x)
    expect(r!.height).toBeLessThanOrEqual(d!.height)
    // REQ-333: tudo cabe no cabeçalho, sem sobreposição.
    const parts = await header
      .locator('> *')
      .evaluateAll((items) =>
        items
          .map((item) => item.getBoundingClientRect())
          .map((b) => [b.x, b.right]),
      )
    parts.forEach(([start, end], i) => {
      expect(end).toBeLessThanOrEqual(viewport.width)
      if (i > 0) expect(start).toBeGreaterThanOrEqual(parts[i - 1][1])
    })

    // Membros: acordeão compacto no cabeçalho, fechado de início.
    const members = header.getByRole('list', { name: 'Membros' })
    await expect(members).toBeHidden()
    await header.locator('.hud-members summary').click()
    await expect(members).toBeVisible()
    await expect(members).toContainText('(host)')
    const headerBox = await header.boundingBox()
    await header.locator('.hud-members summary').click()
    expect((await header.boundingBox())!.height).toBe(headerBox!.height)

    // Modificadores em uma linha, com os recursos do host.
    const modifiers = header.getByRole('complementary', {
      name: 'Modificadores do host',
    })
    await expect(modifiers.locator('.modifier-icon')).toHaveCount(7)

    // REQ-334: Inventário e Pasta TCG abaixo dos equipamentos, à esquerda.
    const panels = page.getByRole('group', { name: 'Painéis do host' })
    const p = (await panels.boundingBox())!
    const equipment = (await page
      .getByRole('complementary', { name: 'Equipamentos em uso' })
      .boundingBox())!
    expect(p.y).toBeGreaterThanOrEqual(equipment.y + equipment.height)
    expect(p.x + p.width).toBeLessThanOrEqual(viewport.width / 3)

    // "Encerrar a vez" flutua no canto inferior direito.
    const endTurn = page.getByRole('button', { name: 'Encerrar a vez' })
    await expect(endTurn).toHaveCSS('position', 'fixed')
    const e = (await endTurn.boundingBox())!
    expect(viewport.width - (e.x + e.width)).toBeLessThan(64)
    expect(viewport.height - (e.y + e.height)).toBeLessThan(64)
  })
}
