import { expect, test } from '@playwright/test'

test('REQ-167: visualizador mostra a coleção, a carta sob o ponteiro e a carta fixada (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await expect(viewer.getByText('Escolha uma coleção.')).toBeVisible()

  await page.goto('/lab/editor?colecao=fixture')
  const table = page.getByRole('region', { name: 'Mesa de cartas' })
  const list = table.getByRole('list', { name: 'Cartas' })
  const first = list.getByRole('button').first()
  const second = list.getByRole('button').nth(1)
  await expect(first).toBeVisible()

  // Sem carta: a coleção, com "Editar coleção".
  await expect(viewer.getByText(/publicadas · \d+ rascunhos/)).toBeVisible()
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // REQ-176: a carta inteira tem identificador e não oferece link de edição.
  const firstId = await first.getAttribute('data-card-id')
  await first.hover()
  await expect(viewer.locator('article.ma-card-root')).toHaveCount(1)
  await expect(viewer.getByText(firstId!, { exact: true })).toBeVisible()
  await expect(viewer.getByRole('link', { name: 'Editar carta' })).toHaveCount(
    0,
  )

  // Sair da carta volta à coleção.
  const vp = await table.getByTestId('card-table-viewport').boundingBox()
  const firstBox = (await first.boundingBox())!
  const gap = { x: firstBox.x + firstBox.width + 4, y: vp!.y + 10 }
  await page.mouse.move(gap.x, gap.y)
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // Clique fixa; passar por outra mostra a outra; sair volta à fixada.
  await first.click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  const secondId = await second.getAttribute('data-card-id')
  await second.hover()
  await expect(viewer.getByText(secondId!, { exact: true })).toBeVisible()
  await page.mouse.move(gap.x, gap.y)
  await expect(viewer.getByText(firstId!, { exact: true })).toBeVisible()

  // Clique no fundo solta.
  await page.mouse.click(gap.x, gap.y)
  await expect(first).toHaveAttribute('aria-pressed', 'false')
  await expect(
    viewer.getByRole('link', { name: 'Editar coleção' }),
  ).toBeVisible()

  // Esc com foco na mesa solta a fixada; foco pelo teclado mostra a carta.
  await first.click()
  await second.focus()
  await expect(viewer.getByText(secondId!, { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(first).toHaveAttribute('aria-pressed', 'false')

  // Duplo clique abre a edição pela mesa.
  await list.getByRole('button').first().dblclick()
  await expect(page).toHaveURL(/\/lab\/editor\/colecoes\/fixture\/cartas\//)
})

test('REQ-220: o frame do visualizador mostra a raridade só em losangos, com o nome no tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const card = page
    .getByRole('region', { name: 'Mesa de cartas' })
    .getByRole('list', { name: 'Cartas' })
    .getByRole('button')
    .first()
  await card.click()
  const frame = page
    .getByRole('region', { name: 'Visualizador' })
    .getByRole('article')
    .first()
  const pips = frame.getByRole('img', { name: /^Raridade: / })
  await expect(pips).toHaveText(/^◆+$/)
  await expect(frame).not.toContainText(/PICO|COMUM|INCOMUM|RARA|ÉPICA/)
  await pips.focus()
  await expect(page.getByRole('tooltip')).toContainText(
    /Comum|Incomum|Rara|Épica|Lendária/,
  )
})

test('REQ-221: carta de atributo sem caixa de texto, ícones com tooltip; id e situação abaixo do frame, sem "Dados completos" (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  await page
    .getByRole('region', { name: 'Mesa de cartas' })
    .getByRole('button', { name: /^Destreza · Atributo · / })
    .click()
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  const frame = viewer.locator('article.ma-card-root')
  await expect(frame).toBeVisible()
  await expect(frame.locator('.ma-lower-third')).toHaveCount(0)
  await expect(viewer.getByText('Dados completos')).toHaveCount(0)
  await expect(viewer.getByText('fixture.dexterity-basic')).toBeVisible()
  await expect(viewer.getByText('Publicada')).toBeVisible()

  const icon = frame.getByRole('img', { name: 'Destreza' })
  await expect(icon).toBeVisible()
  const header = (await frame.locator('.ma-header-box').boundingBox())!
  const box = (await icon.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(header.y + header.height)
  expect(box.x).toBeLessThan(header.x + header.width / 3)
  await icon.focus()
  await expect(page.getByRole('tooltip')).toContainText('Destreza')
})

test('REQ-223: termo do catálogo no efeito da carta aparece em destaque, com tooltip (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  await page
    .getByRole('region', { name: 'Mesa de cartas' })
    .getByRole('button', { name: /^Tônico de Força · / })
    .click()
  const frame = page
    .getByRole('region', { name: 'Visualizador' })
    .locator('article.ma-card-root')
  const term = frame.locator('.ma-effect-body .term', { hasText: 'Ataque' })
  await expect(term).toBeVisible()
  await term.focus()
  await expect(page.getByRole('tooltip')).toContainText(
    'O valor do ataque desferido no oponente.',
  )
})

test('REQ-247: o visualizador mostra os efeitos dos desfechos como ícones (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await page
    .getByRole('button', {
      name: 'Carroça na estrada · Evento aleatório · Publicada',
    })
    .click()
  const good = viewer.getByRole('group', { name: 'Coisa boa' })
  const gold = good.getByRole('img', { name: 'Ouro: +5' })
  await expect(gold).toBeVisible()
  await expect(good.getByText('Ganhe 5 de ouro.')).toHaveCount(0)
  await gold.hover()
  await expect(page.getByRole('tooltip')).toHaveText('Ganhe 5 de ouro.')
})

test('REQ-247: o descarte no desfecho aparece com o ícone de descarte (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await page
    .getByRole('button', {
      name: 'Carroça na estrada · Evento aleatório · Publicada',
    })
    .click()
  const good = viewer.getByRole('group', { name: 'Coisa boa' })
  const discard = good.getByRole('img', { name: 'Descarte: −1' })
  await expect(discard).toBeVisible()
  await expect(discard.locator('img').first()).toHaveAttribute('src', /discard/)
  await discard.hover()
  await expect(page.getByRole('tooltip')).toHaveText('Descarte 1 carta da mão.')
})

test('REQ-262: compra do deck de atributos com termo e texto centralizado na vertical (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await page
    .getByRole('button', {
      name: 'Carroça na estrada · Evento aleatório · Publicada',
    })
    .click()
  const good = viewer.getByRole('group', { name: 'Coisa boa' })
  const bad = viewer.getByRole('group', { name: 'Coisa ruim' })
  await good.getByRole('img', { name: 'Baralho de atributos: +1' }).hover()
  await expect(page.getByRole('tooltip')).toContainText(
    'Compre 1 carta do deck de atributos.',
  )
  // Efeito em texto: centro vertical igual ao da linha de ícones.
  const offset = await bad.locator('.event-reward--effect').evaluate((el) => {
    const own = el.getBoundingClientRect()
    const row = el.parentElement!.getBoundingClientRect()
    return Math.abs(own.top + own.height / 2 - (row.top + row.height / 2))
  })
  expect(offset).toBeLessThanOrEqual(1)
})

test('REQ-260: desfechos legíveis — espaço, texto centralizado, deck de recompensas, montaria, compra, Vigor e modificador (MSW)', async ({
  page,
}) => {
  await page.goto('/lab/editor?colecao=fixture')
  const viewer = page.getByRole('region', { name: 'Visualizador' })
  await page
    .getByRole('button', {
      name: 'Carroça na estrada · Evento aleatório · Publicada',
    })
    .click()
  const good = viewer.getByRole('group', { name: 'Coisa boa' })
  const bad = viewer.getByRole('group', { name: 'Coisa ruim' })

  // Espaço de 1em (REQ-262) entre os elementos, nos dois blocos.
  for (const block of [good, bad]) {
    const gap = await block.locator('.event-rewards').evaluate((el) => {
      const style = getComputedStyle(el)
      return parseFloat(style.columnGap) / parseFloat(style.fontSize)
    })
    expect(gap).toBeCloseTo(1, 2)
  }

  // Ação sem ícone: texto centralizado com até 80% da largura.
  const text = bad.locator('.event-reward--effect')
  await expect(text).toHaveText('A dificuldade de fuga aumenta em 1.')
  await expect(text).toHaveCSS('text-align', 'center')
  const [textWidth, listWidth] = await text.evaluate((el) => [
    el.getBoundingClientRect().width,
    el.parentElement?.clientWidth ?? 0,
  ])
  expect(textWidth).toBeLessThanOrEqual(listWidth * 0.8 + 1)

  // Deck de recompensas com termo e tooltip.
  await expect(good).toContainText('2 do deck de recompensas')
  // Ícone do autor para o deck de recompensas (2026-12-16).
  await expect(good.locator('img.event-reward__deck')).toHaveAttribute(
    'src',
    /reward-deck/,
  )
  await good.getByText('deck de recompensas').hover()
  await expect(page.getByRole('tooltip')).toHaveText(
    'Deck da zona com as cartas de recompensa. Cada tipo de zona tem o seu, e os efeitos compram dele.',
  )

  // Perda da montaria com a seta vermelha.
  await expect(
    bad.getByRole('img', { name: 'Montaria' }).locator('.resource-icon__trend'),
  ).toHaveAttribute('src', /negative/)

  // Compra pelo ícone do baralho de atributos.
  await expect(
    good
      .getByRole('img', { name: 'Baralho de atributos: +1' })
      .locator('.resource-icon__glyph'),
  ).toHaveAttribute('src', /attribute-deck/)

  // Vigor ampliado e modificador clareado.
  await expect(
    good
      .getByRole('img', { name: 'Vigor: +9' })
      .locator('.resource-icon__glyph'),
  ).toHaveCSS('transform', 'matrix(1.5, 0, 0, 1.5, 0, 0)')
  await expect(
    good
      .getByRole('img', { name: 'Perfuração: +20%' })
      .locator('.resource-icon__glyph'),
  ).toHaveCSS('filter', /brightness\(1\.7\)/)
})
