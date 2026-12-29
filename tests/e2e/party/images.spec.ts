import { expect, test } from '@playwright/test'
import { openSheetFromGroup } from './sheet'
import { testImageUrl, withImages } from '../images'

test.describe('REQ-155: arte e avatar pela URL do backend (MSW)', () => {
  test('REQ-155: carta com imageUrl mostra a imagem na mão e no detalhe; sem, a arte padrão', async ({
    page,
  }) => {
    await withImages(page, { ids: { 'fixture.strength-basic': testImageUrl } })
    await page.goto('/grupo/party-os-teimosos')
    const hand = page.getByRole('region', { name: 'Mão (7)' })
    const strength = hand.getByRole('article', { name: 'Força' }).first()
    await expect(strength.locator('img.ma-art-image')).toHaveAttribute(
      'src',
      testImageUrl,
      // A partida pode demorar a carregar com vários processos em paralelo.
      { timeout: 15_000 },
    )
    await expect(strength.locator('.ma-art-image--pending')).toHaveCount(0)
    // Resistência chega com imageUrl: null; atributo usa o fundo padrão (REQ-228).
    await expect(
      hand
        .getByRole('article', { name: 'Resistência' })
        .first()
        .locator('.ma-standard-art__background'),
    ).toBeAttached()

    // O ponteiro é do grupo da carta, não do `article` dentro dele (REQ-325).
    await hand
      .getByRole('group', { name: 'Força', exact: true })
      .first()
      .click({ button: 'right' })
    const dialog = page.getByRole('dialog', { name: /^Detalhe: / })
    await expect(
      dialog.getByRole('article').locator('img.ma-art-image'),
    ).toHaveAttribute('src', testImageUrl)
  })

  test('REQ-155: imagem que não carrega → arte padrão', async ({ page }) => {
    await withImages(page, {
      ids: { 'fixture.strength-basic': '/nao-existe/forca.webp' },
    })
    await page.goto('/grupo/party-os-teimosos')
    const strength = page
      .getByRole('region', { name: 'Mão (7)' })
      .getByRole('article', { name: 'Força' })
      .first()
    await expect(strength.locator('img.ma-art-image--pending')).toHaveAttribute(
      'src',
      /default-card-art/,
    )
    // Uma só arte; os ícones do cabeçalho não contam.
    await expect(strength.locator('img.ma-art-image')).toHaveCount(1)
  })

  test('REQ-155: a galeria do avatar no "Novo jogo" mostra a imagem do avatar; sem imageUrl, só o nome', async ({
    page,
  }) => {
    await withImages(page, {
      ids: { 'test-avatar-a': testImageUrl, 'test-avatar-b': null },
    })
    await page.goto('/novo')
    // Espera o app carregar os dados antes de abrir o modal (REQ-212).
    await expect(
      page
        .getByRole('combobox', { name: 'Ajudantes de IA' })
        .getByRole('option'),
    ).toHaveCount(6)
    await page.getByRole('button', { name: 'Escolher avatar' }).click()
    const gallery = page.getByRole('radiogroup', { name: 'Avatar' })
    const a = gallery.locator('label', { hasText: 'Avatar A' })
    await expect(a.locator('img')).toHaveAttribute('src', testImageUrl)
    const b = gallery.locator('label', { hasText: 'Avatar B' })
    await expect(b.locator('img')).toHaveCount(0)
    await expect(gallery.getByRole('radio', { name: 'Avatar B' })).toBeVisible()
  })

  test('REQ-155: o cabeçalho e a ficha mostram a imagem do avatar do membro', async ({
    page,
  }) => {
    await withImages(page, {
      ids: { 'test-avatar-a': testImageUrl },
      memberAvatarId: 'test-avatar-a',
    })
    await page.goto('/grupo/party-os-teimosos')
    const avatar = page
      .getByRole('banner')
      .getByRole('button', { name: 'Resumo de Lia' })
    await expect(avatar.locator('img')).toHaveAttribute('src', testImageUrl)
    await openSheetFromGroup(page, 'Lia')
    await expect(
      page
        .getByRole('dialog', { name: 'Lia' })
        .locator('img.hud-sheet__avatar'),
    ).toHaveAttribute('src', testImageUrl)
  })
})

test.describe('REQ-217: imagens leves (MSW)', () => {
  test('REQ-217: a arte da carta na mão carrega sob demanda, decodifica assíncrona e a carta fora da tela não é renderizada', async ({
    page,
  }) => {
    await withImages(page, { ids: { 'fixture.strength-basic': testImageUrl } })
    await page.goto('/grupo/party-os-teimosos')
    const strength = page
      .getByRole('region', { name: 'Mão (7)' })
      .getByRole('article', { name: 'Força' })
      .first()
    const img = strength.locator('img.ma-art-image')
    await expect(img).toHaveAttribute('loading', 'lazy')
    await expect(img).toHaveAttribute('decoding', 'async')
    await expect(strength).toHaveCSS('content-visibility', 'auto')
  })
})
