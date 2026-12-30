import { expect, test, type Page } from '@playwright/test'
import { dragCard } from './hand'

/** As ações do host ficam no popover da zona onde ele está (REQ-139). */
async function openHere(page: Page) {
  await page
    .getByRole('region', { name: 'Mapa' })
    .locator('[aria-current="location"]')
    .click()
  const here = page.getByRole('dialog').last()
  await expect(here).toBeVisible()
  return here
}

/** REQ-336: o pagamento sai do mini menu da carta da mão. */
async function payWith(page: Page, copyId: string) {
  await page
    .locator(`[data-payment-copy="${copyId}"] .detail-card`)
    .press('Enter')
  await page.getByRole('button', { name: 'Pagar com esta carta' }).click()
}

test('REQ-59, REQ-117, REQ-118 e REQ-299: consulta a recompensa sem arte e retoma após recusa', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-premio-urbano')
  await page.reload()
  const reward = page.getByRole('region', { name: 'Recompensa pendente' })
  await expect(reward).toContainText('Minério de Ferro')
  // REQ-299: o palco segue no encontro, com a escolha obrigatória acessível.
  const overlay = page.getByRole('region', { name: 'Evento em andamento' })
  await expect(overlay).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Voltar ao mapa' }),
  ).toHaveCount(0)
  const details = reward.getByText('Ver carta · Item', { exact: true })
  await details.focus()
  await details.press('Enter')
  const card = reward.getByRole('article', { name: 'Minério de Ferro' })
  await expect(
    card.getByRole('heading', { name: 'Minério de Ferro' }),
  ).toBeVisible()
  await expect(card.locator('.card-category-frame')).toBeVisible()
  await expect(card.getByRole('img')).toHaveCount(0)
  await reward.getByRole('button', { name: 'Manter' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'O lote não libera espaço para a recompensa.',
  )
  await reward
    .getByLabel('Descartar Peixe Prateado (Inventário)')
    .selectOption('1')
  await reward.getByRole('button', { name: 'Manter' }).click()
  await expect(
    page.getByText('Minério de Ferro foi para o inventário.'),
  ).toBeVisible()
  await expect(reward).toContainText('Poção de Cura')
  await reward.getByRole('button', { name: 'Deixar' }).click()
  await expect(page.getByText('Poção de Cura saiu da reserva.')).toBeVisible()
  await expect(reward).toHaveCount(0)
  await expect(
    overlay.getByRole('region', { name: 'Resultado do último evento' }),
  ).toBeVisible()
  await overlay.getByRole('button', { name: 'Voltar ao mapa' }).click()
  await expect(page.getByRole('region', { name: 'Mapa' })).toBeVisible()
})

test('REQ-329, REQ-57 e REQ-58: revela, paga por cópia e encerra o evento', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-aleatorio')
  await page.setViewportSize({ width: 1280, height: 720 })
  await openHere(page)
  await page
    .getByRole('button', { name: 'Iniciar evento', exact: true })
    .click()
  const event = page.getByRole('region', { name: 'Evento aleatório' })
  await expect(
    event.getByRole('heading', { name: 'Antecipação' }),
  ).toBeVisible()
  await expect(event.getByRole('article')).toHaveCount(0)
  await event.getByRole('button', { name: 'Revelar carta' }).click()
  // REQ-328
  await expect(
    page.getByRole('region', { name: 'Inventário do encontro' }),
  ).toBeVisible()
  await expect(event.locator('.campaign-reveal')).toBeInViewport({ ratio: 1 })
  await expect
    .poll(() =>
      event.evaluate(
        (el) =>
          el.querySelector('article')!.getBoundingClientRect().right <=
          el.querySelector('fieldset')!.getBoundingClientRect().left,
      ),
    )
    .toBe(true)
  expect(
    await page
      .locator('.event-overlay__center')
      .evaluate((el) => el.scrollHeight - el.clientHeight),
  ).toBe(0)
  await expect(
    event.getByRole('heading', { name: 'Carroça na estrada' }),
  ).toBeVisible()
  // REQ-245: in-game, requisitos sem desfechos até o backend decidir.
  const face = event.getByRole('region', { name: 'Texto da carta' })
  await expect(face.getByRole('list', { name: 'Requisitos' })).toBeVisible()
  await expect(face.getByRole('group', { name: 'Coisa boa' })).toHaveCount(0)
  await expect(face.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
  const copy = page.locator('[data-payment-copy="h2"]')
  await expect(copy).toBeVisible()
  // REQ-336: a área de soltar ocupa a altura que sobra no painel.
  const drop = (await event.locator('.event-drop').boundingBox())!
  const panel = (await event.boundingBox())!
  expect(drop.height).toBeGreaterThan(panel.height * 0.3)
  await dragCard(page, copy, event.getByText('Solte aqui para pagar'))
  await expect(event.locator('.event-due')).toContainText('Falta pagar 1')
  // T-391: a carta paga fica na área, sem voo para o descarte.
  await expect(event.locator('[data-payment-card="h2"]')).toBeVisible()
  await expect(page.locator('.hand-flight')).toHaveCount(0)
  await expect(event.getByText('Solte aqui para pagar')).toHaveCount(0)
  await expect(event.getByRole('button', { name: 'Fugir' })).toHaveCount(0)
  await expect(event.getByRole('checkbox')).toHaveCount(0)
  await payWith(page, 'h1')
  const result = page.getByRole('region', {
    name: 'Resultado do último evento',
  })
  await expect(result.getByRole('heading', { name: 'Êxito' })).toBeVisible()
  await expect(result.getByText('2 de 2', { exact: true })).toBeVisible()
  await expect(page.locator('.payment-ghost')).toHaveCount(0)
  // REQ-245: com êxito, só a coisa boa.
  await expect(result.getByRole('group', { name: 'Coisa boa' })).toBeVisible()
  await expect(result.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
  // REQ-247: o efeito aparece como ícone com rótulo; o texto vai ao tooltip.
  const gold = result.getByRole('img', { name: 'Ouro: +5' })
  await expect(gold).toBeVisible()
  await expect(result.getByText('Ganhe 5 de ouro.')).toHaveCount(0)
  await gold.focus()
  await expect(page.getByRole('tooltip')).toHaveText('Ganhe 5 de ouro.')
})

test('REQ-210 e REQ-299: o evento abre em sobreposição e fecha em "Voltar ao mapa"', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-aleatorio')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Iniciar evento', exact: true })
    .click()
  const overlay = page.getByRole('region', { name: 'Evento em andamento' })
  await expect(overlay).toBeVisible()
  await expect(page.getByRole('region', { name: 'Mapa' })).toHaveCount(0)
  const timeline = overlay.getByRole('list', { name: 'Fases do evento' })
  await expect(timeline.locator('[aria-current="step"]')).toHaveText(
    'Antecipação',
  )
  await overlay.getByRole('button', { name: 'Revelar carta' }).click()
  await expect(timeline.locator('[aria-current="step"]')).toHaveText('Encontro')
  await payWith(page, 'h2')
  await expect(overlay.locator('.event-due')).toContainText('Falta pagar 1')
  await payWith(page, 'h1')
  // REQ-299: a carta e o resultado ficam no palco até o retorno explícito.
  const result = overlay.getByRole('region', {
    name: 'Resultado do último evento',
  })
  await expect(result.getByRole('heading', { name: 'Êxito' })).toBeVisible()
  // REQ-342: o foco vai ao resultado, e a carta da mão não cobre o retorno.
  await expect(result).toBeFocused()
  await expect(result.getByRole('article')).toBeVisible()
  await expect(timeline.locator('[aria-current]')).toHaveText('Êxito')
  expect(
    await timeline
      .locator('[aria-current]')
      .evaluate((el) => getComputedStyle(el, '::before').backgroundColor),
  ).toBe('rgb(104, 239, 149)')
  await expect(page.getByRole('region', { name: 'Mapa' })).toHaveCount(0)
  await overlay.getByRole('button', { name: 'Voltar ao mapa' }).click()
  await expect(overlay).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Mapa' })).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Resultado do último evento' }),
  ).toHaveCount(0)
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
])
  test(`REQ-299: ${viewport.width}×${viewport.height} — carta legível e "Voltar ao mapa" à vista sem rolar`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-evento-minimo-ok')
    await page.getByRole('button', { name: 'Resolver evento' }).click()
    const overlay = page.getByRole('region', { name: 'Evento em andamento' })
    const face = overlay
      .getByRole('region', { name: 'Resultado do último evento' })
      .getByRole('article')
    await expect(face).toBeVisible()
    const card = await face.boundingBox()
    const center = await overlay.locator('.event-overlay__center').boundingBox()
    // T-406: a carta à esquerda e o desfecho à direita.
    expect(card!.width).toBeGreaterThanOrEqual(220)
    const good = (await overlay
      .getByRole('group', { name: 'Coisa boa' })
      .boundingBox())!
    expect(card!.x + card!.width).toBeLessThanOrEqual(good.x)
    expect(
      await overlay
        .locator('.event-overlay__center')
        .evaluate((el) => el.scrollHeight - el.clientHeight),
    ).toBe(0)
    // REQ-342: dentro do painel, no centro e acima da mão.
    const back = overlay
      .getByRole('region', { name: 'Resultado do último evento' })
      .getByRole('button', { name: 'Voltar ao mapa' })
    await expect(back).toBeInViewport({ ratio: 1 })
    const button = (await back.boundingBox())!
    expect(
      Math.abs(button.x + button.width / 2 - center!.x - center!.width / 2),
    ).toBeLessThan(2)
    const hand = (await page.locator('.table-hand').boundingBox())!
    expect(hand.y - (button.y + button.height)).toBeGreaterThan(40)
  })

test('REQ-306: o detalhe da carta do evento não mostra os desfechos antes da decisão', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-minimo-ok')
  const card = page
    .getByRole('region', { name: 'Evento aleatório' })
    .getByRole('group', { name: 'Carroça na estrada' })
    .first()
  // Longe dos termos do texto, que também recebem foco.
  await card.click({ button: 'right', position: { x: 20, y: 20 } })
  const dialog = page.getByRole('dialog', {
    name: 'Detalhe: Carroça na estrada',
  })
  await expect(dialog.getByRole('article')).toBeVisible()
  await dialog.getByRole('button', { name: 'Ver informações da carta' }).click()
  await expect(
    page.getByRole('dialog', { name: /^Informações: / }),
  ).toBeVisible()
  await expect(dialog.getByText(/Coisa (boa|ruim)/)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(card).toBeFocused()
})

test('REQ-328: inventário inteiro à vista e indicador sem movimento', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/grupo/party-evento-inventario')
  const inventory = page.getByRole('region', { name: 'Inventário do encontro' })
  await expect(inventory.getByRole('listitem')).toHaveCount(5)
  const light = page.locator('.event-timeline [aria-current]')
  expect(
    await light.evaluate(
      (el) => getComputedStyle(el, '::before').animationName,
    ),
  ).toBe('none')
})
test('REQ-328: luz amarela no encontro e vermelha no revés', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-aleatorio')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Iniciar evento', exact: true })
    .click()
  const light = page.locator('.event-timeline [aria-current]')
  const color = () =>
    light.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
  await expect.poll(color).toBe('rgb(255, 218, 71)')
  await page.getByRole('button', { name: 'Revelar carta' }).click()
  await expect(light).toHaveText('Encontro')
  expect(await color()).toBe('rgb(255, 218, 71)')
  expect(
    await light.evaluate(
      (el) => getComputedStyle(el, '::before').animationName,
    ),
  ).toBe('event-light')
  await page.getByRole('button', { name: 'Desistir' }).click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(light).toHaveText('Revés')
  expect(await color()).toBe('rgb(255, 83, 83)')
})

test('REQ-329: recusa mantém a cópia disponível e o movimento reduzido desliga o pulso', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/grupo/party-evento-copia-recusada')
  const copy = page.locator('[data-payment-copy="h2"]')
  await expect(copy).toHaveCSS('animation-name', 'none')
  await dragCard(page, copy, page.locator('.event-drop'))
  await expect(page.getByText('Vigor — mínimo 5, atual 4')).toBeVisible()
  await expect(copy).toBeVisible()
})
