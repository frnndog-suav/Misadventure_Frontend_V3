import { expect, test, type Page } from '@playwright/test'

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

test('REQ-59, REQ-117 e REQ-118: consulta a recompensa sem arte e retoma após recusa', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-premio-urbano')
  await page.reload()
  const reward = page.getByRole('region', { name: 'Recompensa pendente' })
  await expect(reward).toContainText('Minério de Ferro')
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
  await expect(reward.getByRole('status')).toHaveText(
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
})

test('REQ-57 e REQ-58: revela, paga por cópia e encerra o evento', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-aleatorio')
  await openHere(page)
  await page.getByRole('button', { name: 'Iniciar evento' }).click()
  const event = page.getByRole('region', { name: 'Evento aleatório' })
  await expect(
    event.getByRole('heading', { name: 'Antecipação' }),
  ).toBeVisible()
  await expect(event.getByRole('article')).toHaveCount(0)
  await event.getByRole('button', { name: 'Revelar carta' }).click()
  await expect(
    event.getByRole('heading', { name: 'Carroça na estrada' }),
  ).toBeVisible()
  // REQ-245: in-game, requisitos sem desfechos até o backend decidir.
  const face = event.getByRole('region', { name: 'Texto da carta' })
  await expect(face.getByRole('list', { name: 'Requisitos' })).toBeVisible()
  await expect(face.getByRole('group', { name: 'Coisa boa' })).toHaveCount(0)
  await expect(face.getByRole('group', { name: 'Coisa ruim' })).toHaveCount(0)
  await event.getByRole('checkbox', { name: /\(h2\)/ }).check()
  await event.getByRole('button', { name: 'Pagar requisito' }).click()
  await expect(
    event.getByRole('list', { name: 'Recibos de pagamento' }),
  ).toContainText('h2')
  await expect(event.getByRole('button', { name: 'Fugir' })).toHaveCount(0)
  await event.getByRole('checkbox', { name: /\(h1\)/ }).check()
  await event.getByRole('button', { name: 'Pagar requisito' }).click()
  const result = page.getByRole('region', {
    name: 'Resultado do último evento',
  })
  await expect(result.getByRole('heading', { name: 'Êxito' })).toBeVisible()
  await expect(result.getByText('Reposição: 2 de 2 cartas.')).toBeVisible()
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

test('REQ-210: o evento abre em sobreposição e fecha ao terminar', async ({
  page,
}) => {
  await page.goto('/grupo/party-evento-aleatorio')
  await openHere(page)
  await page.getByRole('button', { name: 'Iniciar evento' }).click()
  const overlay = page.getByRole('region', { name: 'Evento em andamento' })
  await expect(overlay).toBeVisible()
  await expect(page.getByRole('region', { name: 'Mapa' })).toHaveCount(0)
  const timeline = overlay.getByRole('list', { name: 'Fases do evento' })
  await expect(timeline.locator('[aria-current="step"]')).toHaveText(
    'Antecipação',
  )
  await overlay.getByRole('button', { name: 'Revelar carta' }).click()
  await expect(timeline.locator('[aria-current="step"]')).toHaveText('Encontro')
  await overlay.getByRole('checkbox', { name: /\(h2\)/ }).check()
  await overlay.getByRole('button', { name: 'Pagar requisito' }).click()
  await overlay.getByRole('checkbox', { name: /\(h1\)/ }).check()
  await overlay.getByRole('button', { name: 'Pagar requisito' }).click()
  await expect(overlay).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Mapa' })).toBeVisible()
})
