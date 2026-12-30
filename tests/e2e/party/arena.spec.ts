import { expect, test, type Page } from '@playwright/test'
import { attackEnemy, openEnemy, skipCombat } from './combat'

const overflow = (page: Page) =>
  page.evaluate(() => {
    const over = (el: Element) => el.scrollHeight - el.clientHeight
    return {
      page: over(document.documentElement),
      arena: over(document.querySelector('.combat-arena')!),
    }
  })

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-339: 3 aliados e 3 inimigos cabem sem rolar, sem se sobrepor, com a linha do tempo no alto e as ações à direita', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-crowd')
      const arena = page.locator('.combat-arena')
      const fighters = arena.locator('.fighter')
      await expect(fighters).toHaveCount(6)
      expect(await overflow(page)).toEqual({ page: 0, arena: 0 })
      const boxes = []
      for (const fighter of await fighters.all()) {
        await expect(fighter).toBeInViewport({ ratio: 1 })
        boxes.push((await fighter.boundingBox())!)
      }
      for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(i + 1))
          expect(
            a.x + a.width <= b.x + 1 ||
              b.x + b.width <= a.x + 1 ||
              a.y + a.height <= b.y + 1 ||
              b.y + b.height <= a.y + 1,
          ).toBe(true)
      const order = (await arena
        .getByRole('list', { name: 'Ordem de combate' })
        .boundingBox())!
      expect(order.y + order.height).toBeLessThanOrEqual(
        Math.min(...boxes.map(({ y }) => y)) + 1,
      )
      const cycle = (await arena.getByText('Ciclo').boundingBox())!
      const end = (await arena
        .getByRole('button', { name: 'Encerrar turno' })
        .boundingBox())!
      expect(end.x).toBeGreaterThan(cycle.x + cycle.width)
    })

    test('REQ-311: o título longo da carta aparece inteiro, sem cortar', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-crowd')
      const viewport = page.locator('.campaign-reveal .ma-title-viewport')
      const title = viewport.locator('.ma-card-title:not(.ma-marquee-clone)')
      await title.evaluate((el) => {
        el.textContent = 'A Montanha Troca de Pele'
      })
      const sizes = await viewport.evaluate((el) => ({
        text: [el.scrollWidth, el.scrollHeight],
        box: [el.clientWidth, el.clientHeight],
      }))
      expect(sizes.text[0]).toBeLessThanOrEqual(sizes.box[0])
      // Até 2 px são o respiro da fonte, que passa da linha sem cortar letra.
      expect(sizes.text[1]).toBeLessThanOrEqual(sizes.box[1] + 2)
    })

    test('REQ-340: o menu do inimigo cabe na tela, tem "Atacar" primeiro e responde ao teclado', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-active')
      const enemy = page
        .getByRole('list', { name: 'Inimigos' })
        .getByRole('button')
        .first()
      await enemy.focus()
      await page.keyboard.press('Enter')
      const menu = page.locator('.combat-menu')
      await expect(menu).toBeInViewport({ ratio: 1 })
      await expect(
        menu.locator('.combat-menu__options button').first(),
      ).toHaveText('Atacar')
      await page.keyboard.press('Escape')
      await expect(menu).toHaveCount(0)
      await expect(enemy).toBeFocused()
      await openEnemy(page)
      await page.mouse.click(5, 5)
      await expect(menu).toHaveCount(0)
    })

    test('REQ-342: "Voltar ao mapa" fica centralizado no painel do resultado, sem a mão por perto', async ({
      page,
    }) => {
      await page.goto('/grupo/party-combat-solo')
      await page.getByRole('button', { name: 'Revelar carta' }).click()
      await skipCombat(page)
      await attackEnemy(page)
      await skipCombat(page)
      const report = page.getByRole('region', { name: 'Relatório de combate' })
      const back = page.getByRole('button', { name: 'Voltar ao mapa' })
      await expect(back).toBeInViewport({ ratio: 1 })
      const panel = (await report.boundingBox())!
      const button = (await back.boundingBox())!
      const middle = (box: { x: number; width: number }) =>
        box.x + box.width / 2
      expect(Math.abs(middle(button) - middle(panel))).toBeLessThan(3)
      // REQ-350: a mão sai de cena enquanto o resultado está no palco.
      await expect(page.getByRole('region', { name: /^Mão \(/ })).toHaveCount(0)
    })
  })
}

test('REQ-339: a linha do tempo que não cabe é percorrida por arrasto e pelo teclado', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-combat-crowd')
  const order = page.getByRole('list', { name: 'Ordem de combate' })
  await expect(order).toBeVisible()
  // Com 6 participantes cabe quase tudo: estreita para sobrar o que percorrer.
  await order.evaluate((el) => (el.style.maxInlineSize = '20rem'))
  const left = () => order.evaluate((el) => el.scrollLeft)
  await order.evaluate((el) => (el.scrollLeft = 0))
  const box = (await order.boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width - 20, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 60, y, { steps: 5 })
  await page.mouse.up()
  const dragged = await left()
  expect(dragged).toBeGreaterThan(50)
  // Solto, o ponteiro não arrasta mais.
  await page.mouse.move(box.x + box.width - 20, y)
  expect(await left()).toBe(dragged)
  await order.focus()
  await page.keyboard.press('ArrowLeft')
  await expect.poll(left).toBeLessThan(dragged)
})

test('REQ-341: a apresentação vai até o fim sozinha, mostra o golpe e só então o resultado', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-active')
  await attackEnemy(page)
  await expect(page.locator('.fighter[data-striking]')).toHaveCSS(
    'pointer-events',
    'auto',
  )
  await expect(page.locator('.fighter__hit').first()).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Encerrar turno' }),
  ).toHaveCount(0)
  await expect(
    page
      .getByRole('region', { name: 'Relatório de combate' })
      .or(page.getByRole('button', { name: 'Encerrar turno' })),
  ).toBeVisible({ timeout: 15000 })
})

test('REQ-341: com movimento reduzido não há deslocamento, e os textos continuam', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/grupo/party-combat-active')
  await attackEnemy(page)
  const striking = page.locator('.fighter[data-striking]')
  await expect(striking.locator('.fighter__bubble')).toHaveText('Ataque')
  await expect(striking.locator('.fighter__orb')).toHaveCSS(
    'animation-name',
    'none',
  )
  await expect(page.locator('.fighter__hit').first()).toBeVisible()
})

test('REQ-344 e REQ-345: opção bloqueada, revelação, cura e dica do item', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-combat-secrets')
  const card = page.getByRole('region', { name: 'Texto da carta' })
  const hidden = card.getByText(
    'Outras informações deste inimigo estão ocultas.',
  )
  await expect(card.getByRole('list', { name: /^Modificadores/ })).toBeVisible()
  await expect(hidden).toBeAttached()
  await expect(card).not.toContainText('Morde o oponente.')

  const menu = await openEnemy(page)
  const blocked = menu.getByRole('button', { name: /^Usar strike/ })
  await blocked.focus()
  await expect(page.getByRole('tooltip')).toHaveText('Faltam 2 de Vigor.')
  await expect(blocked).toHaveAttribute('aria-disabled', 'true')
  await menu.getByRole('button', { name: /Estudar o inimigo/ }).click()

  await expect(page.locator('.fighter__hit[data-healed]')).toHaveText('+3')
  await expect(page.locator('.cycle-overlay')).toHaveText(
    'Revelado: Habilidades, Vigor, Fases',
  )
  await expect(card).toContainText('Morde o oponente.')
  await expect(hidden).toHaveCount(0)
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight,
    ),
  ).toBe(0)

  await page.getByRole('button', { name: 'Objetivos' }).click()
  await page.getByText(/^3× /).focus()
  await expect(page.getByRole('tooltip')).toHaveText(
    'Dizem que as raízes mais velhas guardam promessas.',
  )
})

test('REQ-346: o chefe final sem fuga explica em pt-BR, sem o código e sem rolar a página', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-chefe-final')
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  await skipCombat(page)
  const reason = page.getByText('Fuga indisponível')
  await expect(reason).toHaveText(
    'Fuga indisponível: não é possível fugir deste combate agora.',
  )
  await expect(reason).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Fugir' })).toHaveCount(0)
  expect(await overflow(page)).toEqual({ page: 0, arena: 0 })
})

for (const reducedMotion of ['no-preference', 'reduce'] as const)
  test(`REQ-339: o brilho da minha vez é o mesmo no número e no avatar (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto('/grupo/party-combat-active')
    const mine = page.locator('.combat-arena [data-my-turn]')
    await expect(mine).toHaveCount(2)
    const glow = () =>
      mine.evaluateAll((els) =>
        els.map((el) => {
          const { animationName, getPropertyValue } = getComputedStyle(el)
          return [
            animationName,
            getPropertyValue.call(getComputedStyle(el), '--turn-glow'),
          ]
        }),
      )
    const [number, avatar] = await glow()
    expect(number).toEqual(avatar)
    expect(number![0]).toBe(reducedMotion === 'reduce' ? 'none' : 'turn-glow')
    if (reducedMotion === 'reduce') expect(number![1]).toBe('85%')
    else await expect.poll(async () => (await glow())[0]![1]).not.toBe('85%')
  })

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
])
  test(`REQ-361: o Reforço é escolhido na mão em ${viewport.width}×${viewport.height}, com a faixa e o alvo à vista`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-combat-boost')
    const menu = await openEnemy(page)
    await menu.getByRole('button', { name: 'Reforçar ataque' }).click()
    await expect(menu).toHaveCount(0)
    const strip = page.getByRole('group', { name: 'Reforçar ataque' })
    const attack = strip.getByRole('button', { name: 'Atacar' })
    await expect(attack).toBeDisabled()
    const cards = page.locator('.table-hand__card')
    // Todas as válidas respondem ao clique; a Sorte, não.
    for (const index of [0, 1, 2, 3]) {
      await cards.nth(index).click()
      await expect(cards.nth(index)).toHaveAttribute('data-boost', 'picked')
    }
    await cards.nth(4).click()
    await expect(cards.nth(4)).toHaveAttribute('data-boost', 'off')
    // Desmarca com o mouse e com o teclado.
    await cards.nth(3).click()
    await cards.nth(2).locator('.detail-card').focus()
    await page.keyboard.press('Enter')
    await expect(strip.getByRole('status')).toHaveText('Ataque 6 → 10')
    // O nome do comando não quebra ao lado de "Encerrar turno" (devlog 580).
    const line = (await page
      .getByRole('button', { name: 'Encerrar turno' })
      .boundingBox())!.height
    for (const command of await strip.getByRole('button').all())
      expect((await command.boundingBox())!.height).toBeCloseTo(line, 0)
    const stripBox = (await strip.boundingBox())!
    for (const other of [
      page.locator('[data-boost-target] .fighter__orb'),
      page.getByRole('button', { name: 'Encerrar turno' }),
      ...(await cards.locator('.detail-card').all()),
    ]) {
      const box = (await other.boundingBox())!
      expect(
        box.x >= stripBox.x + stripBox.width - 1 ||
          box.x + box.width <= stripBox.x + 1 ||
          box.y >= stripBox.y + stripBox.height - 1 ||
          box.y + box.height <= stripBox.y + 1,
      ).toBe(true)
    }
    await expect(strip).toBeInViewport({ ratio: 1 })
    expect(await overflow(page)).toEqual({ page: 0, arena: 0 })
    // O botão direito ainda amplia, e o Esc fecha só a ampliação.
    await cards.nth(0).click({ button: 'right' })
    const detail = page.getByRole('dialog', { name: /^Detalhe: / })
    await expect(detail).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(detail).toHaveCount(0)
    await expect(strip).toBeVisible()
    const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
    await attack.click()
    expect((await request).postDataJSON()).toMatchObject({
      type: 'combatAttack',
      targetId: 'wolf-1',
      boostCopyIds: ['f1', 'f2'],
    })
    await expect(page.locator('.fighter__bubble')).toHaveText('Reforço +60%')
    await skipCombat(page)
    await expect(page.getByRole('region', { name: 'Mão (3)' })).toBeVisible()
  })

test('REQ-340: a Técnica de classe é usada no menu do próprio avatar, sem gastar o turno (T-386)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-combat-boost')
  await page
    .getByRole('list', { name: 'Aliados' })
    .getByRole('button', { name: /^Lia/ })
    .click()
  const menu = page.getByRole('dialog', { name: /^Lia/ })
  await menu.getByRole('button', { name: /^Usar Técnica de Força/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Técnica de Força' })
  await expect(dialog).toBeInViewport({ ratio: 1 })
  const cards = dialog.getByRole('checkbox')
  await cards.nth(0).click()
  await cards.nth(1).click()
  const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
  await dialog.getByRole('button', { name: 'Usar Técnica de Força' }).click()
  expect((await request).postDataJSON()).toMatchObject({
    type: 'useClassTechnique',
    playerClass: 'warrior',
    discardCopyIds: ['f1', 'f2'],
  })
  await expect(dialog).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Encerrar turno' }),
  ).toBeEnabled()
})

test('REQ-361: o inimigo que impede o Reforço só oferece "Atacar" (T-412)', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-boost-forbidden')
  const enemies = page.getByRole('list', { name: 'Inimigos' })
  await enemies.getByRole('button', { name: /^#2 / }).click()
  const menu = page.getByRole('dialog', { name: /^#2 / })
  await expect(menu.getByRole('button', { name: 'Atacar' })).toBeEnabled()
  await expect(menu.getByRole('button', { name: /Refor/ })).toHaveCount(0)
})

test('REQ-369: a compra do Espadachim mostra o texto do efeito, sem carta de origem', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-swordsman')
  await attackEnemy(page)
  await expect(page.locator('.combat-arena')).toContainText(
    'No seu primeiro ataque de cada turno, compre 1 carta de atributo',
  )
})

test('REQ-361: com dois ataques, o segundo aceita Reforço e começa sem cartas escolhidas (T-439)', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-martial-master')
  await attackEnemy(page)
  await skipCombat(page)
  const menu = await openEnemy(page)
  await expect(
    menu.getByRole('button', { name: 'Atacar', exact: true }),
  ).toBeEnabled()
  await menu.getByRole('button', { name: 'Reforçar ataque' }).click()
  const strip = page.getByRole('group', { name: 'Reforçar ataque' })
  const cards = page.locator('.table-hand__card')
  await expect(page.locator('[data-boost="picked"]')).toHaveCount(0)
  await cards.nth(0).click()
  await cards.nth(1).click()
  await expect(strip.getByRole('status')).toHaveText('Ataque 5 → 8')
  const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
  await strip.getByRole('button', { name: 'Atacar' }).click()
  expect((await request).postDataJSON()).toMatchObject({
    type: 'combatAttack',
    boostCopyIds: ['d1', 'd2'],
  })
  await skipCombat(page)
  await expect(page.getByRole('region', { name: 'Mão (1)' })).toBeVisible()
  await expect(
    (await openEnemy(page)).getByRole('button', {
      name: 'Atacar',
      exact: true,
    }),
  ).toBeDisabled()
})

test('REQ-361: o turno pode acabar sem o segundo ataque (T-439)', async ({
  page,
}) => {
  await page.goto('/grupo/party-combat-martial-master')
  await attackEnemy(page)
  await skipCombat(page)
  const request = page.waitForRequest((req) => req.url().endsWith('/actions'))
  await page.getByRole('button', { name: 'Encerrar turno' }).click()
  expect((await request).postDataJSON()).toMatchObject({
    type: 'endCombatTurn',
  })
  await expect(page.getByRole('alert')).toHaveCount(0)
})
