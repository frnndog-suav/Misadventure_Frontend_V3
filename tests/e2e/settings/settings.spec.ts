import { expect, test } from '@playwright/test'

test.describe('REQ-209: configurações e fundo do mapa (MSW)', () => {
  test('REQ-209: a tela inicial leva a /configuracoes e a escolha do fundo é marcada', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Configurações' }).click()
    await expect(page).toHaveURL(/\/configuracoes$/)
    await expect(
      page.getByRole('heading', { name: 'Configurações', level: 1 }),
    ).toBeVisible()
    const group = page.getByRole('radiogroup', { name: 'Fundo do mapa' })
    await expect(group.getByRole('radio', { name: /^Padrão/ })).toBeChecked()
    await group.getByRole('radio', { name: /Costa Velha/ }).click()
    await expect(
      group.getByRole('radio', { name: /Costa Velha/ }),
    ).toBeChecked()
    await group.getByRole('radio', { name: /^Padrão/ }).click()
    await expect(group.getByRole('radio', { name: /^Padrão/ })).toBeChecked()
  })

  test('REQ-209: enviar imagem a lista e a marca; arquivo recusado mostra a mensagem do backend', async ({
    page,
  }) => {
    await page.goto('/configuracoes')
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    )
    const input = page.getByLabel('Arquivo do fundo do mapa')
    await input.setInputFiles({
      name: 'fundo.png',
      mimeType: 'image/png',
      buffer: png,
    })
    await expect(
      page.getByRole('radio', { name: /Imagem enviada/ }),
    ).toBeChecked()
    await input.setInputFiles({
      name: 'fake.png',
      mimeType: 'image/png',
      buffer: png,
    })
    await expect(page.getByRole('alert')).toHaveText(
      'Envie uma imagem PNG, JPEG ou WebP.',
    )
  })

  test('REQ-209: o Menu da partida leva às configurações e o mapa tem o fundo atrás das peças', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    await expect(map.locator('[data-map-backdrop]')).toBeAttached()
    await page.getByRole('button', { name: 'Menu' }).click()
    await page
      .getByRole('dialog', { name: 'Menu' })
      .getByRole('link', { name: 'Configurações' })
      .click()
    await expect(page).toHaveURL(/\/configuracoes$/)
    await page.getByRole('button', { name: 'Voltar' }).click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)
  })
})
