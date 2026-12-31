import { publishedClassesFixture } from '../../../src/mocks/publishedClassesFixture'
import {
  batchThreeClassesFixture,
  batchTwoClassesFixture,
} from '../../../src/mocks/classFixtures'
import { expect, test, type Page } from '@playwright/test'

const next = (page: Page) => page.getByRole('button', { name: 'Próximo' })

async function identity(page: Page, group = 'Os Teimosos', character = 'Lia') {
  await page.getByRole('textbox', { name: 'Nome do grupo' }).fill(group)
  await page
    .getByRole('textbox', { name: 'Nome do personagem' })
    .fill(character)
}

/** Identidade → Classe (escolhida) → Build. */
async function toBuild(page: Page, cls: RegExp = /^Guerreiro/) {
  await next(page).click()
  await page.getByRole('radio', { name: cls }).check()
  await next(page).click()
  await expect(page.getByText(/Cartas no deck:/)).toBeVisible()
}

test.describe('REQ-284: fundo em movimento e troca de etapa (MSW)', () => {
  test('REQ-284: o fundo faz o zoom lento (~30 s); com movimento reduzido, fica parado', async ({
    page,
  }) => {
    await page.goto('/novo')
    const animation = () =>
      page.locator('.new-game').evaluate((el) => {
        const style = getComputedStyle(el, '::before')
        return {
          name: style.animationName,
          duration: style.animationDuration,
          iterations: style.animationIterationCount,
        }
      })
    const moving = await animation()
    expect(moving.name).not.toBe('none')
    expect(moving.duration).toBe('30s')
    expect(moving.iterations).toBe('infinite')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect((await animation()).name).toBe('none')
  })

  test('REQ-284: a etapa nova entra com fade e deslize e não bloqueia cliques', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    const content = page.locator('.new-game__step-content')
    await next(page).click()
    // Sem esperar: o clique seguinte já vale, mesmo no meio da animação.
    await page.getByRole('radio', { name: /^Guerreiro/ }).check()
    await expect(content).toHaveCSS('opacity', '1')
    await next(page).click()
    await expect(page.getByText(/Cartas no deck:/)).toBeVisible()
  })

  test('REQ-284: a entrada começa transparente e deslocada no sentido da navegação', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    const sample = () =>
      page.locator('.new-game__step-content').evaluate((el) => {
        const style = getComputedStyle(el)
        const matrix =
          style.transform === 'none' ? [] : style.transform.split(',')
        return {
          opacity: Number(style.opacity),
          x: matrix.length > 4 ? Number(matrix[4]) : 0,
        }
      })
    const forward = await sample()
    expect(forward.opacity).toBeLessThan(1)
    expect(forward.x).toBeGreaterThan(0)

    await page.getByRole('button', { name: 'Voltar' }).click()
    expect((await sample()).x).toBeLessThan(0)
  })

  test('REQ-284: com movimento reduzido, a etapa só troca', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    const style = await page
      .locator('.new-game__step-content')
      .evaluate((el) => {
        const s = getComputedStyle(el)
        return { opacity: s.opacity, transform: s.transform }
      })
    expect(style).toEqual({ opacity: '1', transform: 'none' })
  })
})

test.describe('REQ-212: novo jogo em etapas (MSW)', () => {
  test('REQ-102: cria um grupo com o máximo padrão de cinco ajudantes', async ({
    page,
  }) => {
    await page.goto('/novo')
    const helpers = page.getByRole('combobox', { name: 'Ajudantes de IA' })
    await expect(helpers.getByRole('option')).toHaveText([
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
    ])
    await expect(helpers).toHaveValue('0')
    await helpers.selectOption('5')
    await identity(page)
    await toBuild(page)
    await page.getByRole('button', { name: 'Criar grupo' }).click()
    await expect(page).toHaveURL(/\/grupo\/fixture\.party-with-5-helpers$/)
    // REQ-320: grupo recém-criado mostra o overlay; recarregar não repete.
    const overlay = page.getByTestId('turn-overlay')
    await expect(overlay).toContainText('Sua vez')
    await page.reload()
    await expect(
      page.getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeEnabled()
    await expect(overlay).toHaveCount(0)
  })

  test('REQ-15: criar "Os Teimosos" / "Lia" vai para o grupo criado', async ({
    page,
  }) => {
    await page.goto('/novo')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Novo jogo' }),
    ).toBeVisible()
    await identity(page)
    await toBuild(page)
    await page.getByRole('button', { name: 'Criar grupo' }).click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)
  })

  test('REQ-212: o indicador mostra as três etapas; sem classe não se avança', async ({
    page,
  }) => {
    await page.goto('/novo')
    const steps = page.getByRole('navigation', { name: 'Etapas' })
    await expect(steps.getByRole('button')).toHaveText([
      'Identidade',
      'Classe',
      'Build',
    ])
    await identity(page)
    await next(page).click()
    await expect(next(page)).toBeDisabled()
    await steps.getByRole('button', { name: 'Build' }).click()
    await expect(page.getByText(/Cartas no deck:/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Voltar' }).click()
    await expect(
      page.getByRole('textbox', { name: 'Nome do grupo' }),
    ).toHaveValue('Os Teimosos')
  })

  test('REQ-212: o avatar do modal vai no pedido de criação', async ({
    page,
  }) => {
    await page.goto('/novo')
    await expect(
      page
        .getByRole('combobox', { name: 'Ajudantes de IA' })
        .getByRole('option'),
    ).toHaveCount(6)
    await page.getByRole('button', { name: 'Escolher avatar' }).click()
    const gallery = page
      .getByRole('dialog', { name: 'Avatar' })
      .getByRole('radiogroup', { name: 'Escolher um avatar' })
    await expect(gallery.getByRole('radio')).toHaveCount(2)
    await gallery.getByRole('radio', { name: 'Avatar B' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await identity(page)
    await toBuild(page)
    const request = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/parties$/.test(r.url()),
    )
    await page.getByRole('button', { name: 'Criar grupo' }).click()
    expect((await request).postDataJSON()).toMatchObject({
      avatarId: 'test-avatar-b',
    })
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)
    // REQ-328
    await expect(page.locator('.hud-avatar img')).toHaveAttribute(
      'src',
      /vigor\.webp/,
    )
    await page.reload()
    await expect(page.locator('.hud-avatar img')).toHaveAttribute(
      'src',
      /vigor\.webp/,
    )
  })

  test('REQ-15: erros por campo levam à Identidade e aviso de grupo de 1', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page, '   ', 'Um nome com mais de vinte e quatro letras')
    await toBuild(page)
    await page.getByRole('button', { name: 'Criar grupo' }).click()
    const name = page.getByRole('textbox', { name: 'Nome do grupo' })
    const character = page.getByRole('textbox', { name: 'Nome do personagem' })
    await expect(name).toHaveAccessibleDescription('Informe o nome do grupo.')
    await expect(character).toHaveAccessibleDescription(
      'Use até 24 caracteres.',
    )
    await expect(next(page)).toBeDisabled()

    await identity(page, 'Solo', 'Lia')
    await expect(next(page)).toBeEnabled()
    await toBuild(page)
    await page.getByRole('button', { name: 'Criar grupo' }).click()
    await expect(page.getByRole('status')).toHaveText(
      'A configuração atual não permite jogar com um grupo de 1.',
    )
  })

  test('REQ-316: "Voltar" leva a /jogar/campanha', async ({ page }) => {
    await page.goto('/novo')
    await page.getByRole('link', { name: 'Voltar' }).click()
    await expect(page).toHaveURL(/\/jogar\/campanha$/)
  })
})

test.describe('REQ-213: classe (MSW)', () => {
  test('REQ-324: detalhes, classes e navegação cabem sem rolagem', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    const details = page.getByRole('region', { name: 'Detalhes da classe' })
    const classes = page.getByRole('radiogroup', { name: 'Classe' })
    await expect(classes.getByRole('radio').first()).toBeVisible()
    for (const option of await classes.getByRole('radio').all()) {
      await option.check()
      await expect(details.getByRole('heading').first()).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      expect(
        await details.evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBe(0)
      await expect(classes).toBeInViewport({ ratio: 1 })
      await expect(next(page)).toBeInViewport({ ratio: 1 })
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight),
      ).toBe(720)
    }
  })

  test('REQ-243: Voltar ao topo restaura a rolagem dos detalhes da classe', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 520 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    await page.getByRole('radio', { name: /^Guerreiro/ }).check()
    const details = page.getByRole('region', { name: 'Detalhes da classe' })
    const backToTop = page.getByRole('button', { name: /Voltar ao topo/ })
    await expect(backToTop).toBeHidden()
    const pageOffset = await page.evaluate(() => window.scrollY)
    await details.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect
      .poll(() => details.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0)
    await expect(backToTop).toBeVisible()
    await backToTop.click()
    await expect.poll(() => details.evaluate((el) => el.scrollTop)).toBe(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(pageOffset)
    await expect(backToTop).toBeHidden()

    await details.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(backToTop).toBeVisible()
    await page.getByRole('button', { name: 'Voltar', exact: true }).click()
    await expect(details).toHaveCount(0)
    await expect(backToTop).toBeHidden()
  })

  test('REQ-288: o modal do avatar é largo, com 4 colunas', async ({
    page,
  }) => {
    await page.goto('/novo')
    await page.getByRole('button', { name: 'Escolher avatar' }).click()
    const dialog = page.getByRole('dialog', { name: 'Avatar' })
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(700)
    const columns = await dialog
      .getByRole('radiogroup')
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
      )
    expect(columns).toBe(4)
  })

  test('REQ-288: a classe mostra mecânicas, ajuda dos atributos principais e especializações', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    await expect(
      page.getByRole('radiogroup', { name: 'Classe' }).getByRole('radio'),
    ).toHaveCount(2)
    await page.getByRole('radio', { name: /^Guerreiro/ }).check()
    const details = page.getByRole('region', { name: 'Detalhes da classe' })
    await expect(
      details.getByText('Onde o escudo pisa, a linha não recua.'),
    ).toBeVisible()
    await expect(details.getByText('Outras afinidades')).toHaveCount(0)
    await expect(details.getByText('Introdução')).toHaveCount(0)
    const help = details.getByRole('button', {
      name: 'Ajuda: Atributos principais',
    })
    // O "?" aparece de fato: a imagem ocupa o botão (sem o padding de `.campaign button`).
    const icon = await help.locator('img').boundingBox()
    expect(icon?.width ?? 0).toBeGreaterThan(16)
    await help.hover()
    await expect(page.getByRole('tooltip')).toContainText('outros atributos')
    await expect(
      details
        .getByRole('list', { name: 'Pontos fortes' })
        .getByRole('listitem'),
    ).toHaveText(['Aguenta a linha de frente.', 'Dano alto corpo a corpo.'])
    await expect(
      details.getByRole('list', { name: 'Pontos fracos' }),
    ).toHaveText('Pouca defesa contra magia.')
    const main = details.getByRole('list', { name: 'Atributos principais' })
    await expect(main.getByRole('listitem')).toHaveText([
      'Força',
      'Resistência',
      'Destreza',
    ])
    await expect
      .poll(() =>
        main
          .locator('img')
          .first()
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0)
    await expect(
      details
        .getByRole('list', { name: 'Especializações' })
        .getByRole('listitem'),
    ).toHaveCount(4)
    await expect(
      details
        .getByRole('list', { name: 'Especializações' })
        .getByRole('listitem')
        .first()
        .getByRole('group', { name: /^Atributos de / })
        .getByText('Resistência'),
    ).toBeVisible()
    await details.getByRole('img', { name: 'Força' }).first().hover()
    await expect(page.getByRole('tooltip')).toContainText('Força')
    await expect(details).not.toContainText('Reforça')
    await details
      .getByRole('button', { name: 'Ajuda: Especializações' })
      .hover()
    await expect(page.getByRole('tooltip')).toContainText('missão de provação')
  })
})

test.describe('REQ-214: build (MSW)', () => {
  test('REQ-286: ajuda, ícones e restauração preservam a build salva', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await toBuild(page)
    await expect(
      page.getByRole('heading', { level: 3, name: 'Como montar' }),
    ).toBeVisible()
    await expect(page.getByText(/^Modificadores base da classe/)).toBeVisible()
    const strength = page.getByRole('button', { name: /^Força/ })
    await expect(strength.locator('img')).toHaveCSS('filter', /drop-shadow/)
    const modifiers = page.getByRole('list', { name: 'Modificadores base' })
    await expect(
      modifiers.locator('.modifier-icon__frame').first(),
    ).toBeHidden()
    await expect(modifiers.locator('.modifier-icon__glyph--evasion')).toHaveCSS(
      'filter',
      /drop-shadow/,
    )
    await strength.click()
    await page.getByLabel('Nome da build').fill('Extra')
    const save = page.getByRole('button', { name: 'Salvar build' })
    await save.hover()
    await expect(page.getByRole('tooltip')).toHaveText(
      'Guarda a build atual neste navegador com o nome digitado.',
    )
    await save.click()
    const saved = page.getByRole('radio', { name: 'Extra' })
    await saved.check()
    for (const [name, text] of [
      ['Duplicar', 'Cria uma cópia da build selecionada.'],
      [
        'Atualizar com a build atual',
        'Troca as cartas da build selecionada pelas da build atual.',
      ],
      ['Apagar', 'Apaga a build selecionada deste navegador.'],
      ['Restaurar padrão', 'Volta às cartas iniciais da classe.'],
    ] as const) {
      await page.getByRole('button', { name }).focus()
      await expect(page.getByRole('tooltip')).toHaveText(text)
    }
    await page.getByRole('button', { name: 'Restaurar padrão' }).click()
    await expect(strength).toHaveAccessibleName('Força: 30')
    await saved.check()
    await expect(strength).toHaveAccessibleName('Força: 31')
  })

  test('REQ-214: somar, tirar e a trava vinda do backend', async ({ page }) => {
    await page.goto('/novo')
    await identity(page)
    await toBuild(page)
    const counter = page.getByText(/Cartas no deck:/)
    await expect(counter).toHaveText('Cartas no deck: 60')
    await expect(page.getByText(/pelo menos 60 cartas para/)).toBeVisible()
    const strength = page.getByRole('button', { name: /^Força/ })
    await expect(strength).toHaveAccessibleName('Força: 30')
    const create = page.getByRole('button', { name: 'Criar grupo' })
    await expect(create).toBeEnabled()
    await strength.click({ button: 'right' })
    await expect(counter).toHaveText('Cartas no deck: 59')
    await expect(create).toBeDisabled()
    await expect(
      page.getByRole('list', { name: 'Problemas da build' }),
    ).toContainText('O deck precisa de pelo menos 60 cartas.')
    await strength.click()
    await expect(create).toBeEnabled()
    await strength.hover()
    const info = page.getByRole('group', { name: 'Sobre Força' })
    await expect(info).toContainText('Afinidade: Essencial')
    // T-395: o ponteiro alcança o termo sem fechar o quadro.
    await info.getByText('Trava').hover()
    await expect(info).toBeVisible()
    await expect(page.getByRole('tooltip')).toBeInViewport({ ratio: 1 })
  })

  test('REQ-214: salva, carrega e apaga uma build neste navegador', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await toBuild(page)
    await page.getByRole('button', { name: /^Destreza/ }).click()
    await page.getByRole('textbox', { name: 'Nome da build' }).fill('Ágil')
    await page.getByRole('button', { name: 'Salvar build' }).click()
    await page.getByRole('textbox', { name: 'Nome da build' }).fill('ágil')
    await page.getByRole('button', { name: 'Salvar build' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Já existe uma build com este nome.',
    )
    await page.getByRole('button', { name: /^Destreza/ }).click({
      button: 'right',
    })
    await expect(
      page.getByRole('button', { name: /^Destreza/ }),
    ).toHaveAccessibleName('Destreza: 0')
    await page.reload()
    await identity(page)
    await toBuild(page)
    const saved = page.getByRole('radiogroup', { name: 'Builds salvas' })
    await saved.getByRole('radio', { name: 'Ágil' }).check()
    await expect(
      page.getByRole('button', { name: /^Destreza/ }),
    ).toHaveAccessibleName('Destreza: 1')
    await page.getByRole('button', { name: 'Apagar', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Apagar a build “Ágil”?')
    await dialog.getByRole('button', { name: 'Apagar' }).click()
    await expect(saved.getByRole('radio')).toHaveCount(0)
  })
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-131: ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('cria o grupo só pelo teclado, com os limites legíveis e sem rolagem horizontal', async ({
      page,
    }) => {
      await page.goto('/novo')
      const helpers = page.getByRole('combobox', { name: 'Ajudantes de IA' })
      await expect(helpers).toHaveAccessibleDescription(
        'De 0 a 5 ajudantes de IA.',
      )
      const noOverflow = () =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        )
      expect(await noOverflow()).toBe(true)
      await helpers.focus()
      await page.keyboard.press('ArrowDown')
      await expect(helpers).toHaveValue('1')
      await page.getByRole('textbox', { name: 'Nome do grupo' }).focus()
      await page.keyboard.type('Os Teimosos')
      await page.keyboard.press('Tab')
      await page.keyboard.type('Lia')
      await next(page).focus()
      await page.keyboard.press('Enter')
      const warrior = page.getByRole('radio', { name: /^Guerreiro/ })
      await warrior.focus()
      await page.keyboard.press('Space')
      await expect(warrior).toBeChecked()
      expect(await noOverflow()).toBe(true)
      await next(page).focus()
      await page.keyboard.press('Enter')
      await expect(page.getByText(/Cartas no deck:/)).toBeVisible()
      expect(await noOverflow()).toBe(true)
      const create = page.getByRole('button', { name: 'Criar grupo' })
      await expect(create).toBeEnabled()
      await create.focus()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/\/grupo\//)
    })
  })
}

test.describe('REQ-291: ordem das classes, divisores e proporção dos ícones (MSW)', () => {
  test('REQ-291: classes em ordem alfabética, divisor entre especializações e ícone sem esticar', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    const radios = page
      .getByRole('radiogroup', { name: 'Classe' })
      .getByRole('radio')
    await expect(radios).toHaveCount(2)
    await expect(radios.first()).toHaveAccessibleName(/^Guerreiro/)
    await radios.first().check()
    const list = page.getByRole('list', { name: 'Especializações' })
    const items = list.getByRole('listitem')
    const count = await items.count()
    expect(count).toBeGreaterThan(1)
    await expect(list.locator('hr')).toHaveCount(count - 1)
    await expect(items.first().locator('hr')).toHaveCount(0)
    await expect(list.locator('hr').first()).toBeVisible()
    const proportion = await page
      .locator('.attribute-icon img')
      .evaluateAll((images) =>
        images.map((img) => {
          const el = img as HTMLImageElement
          const box = el.getBoundingClientRect()
          const fit = getComputedStyle(el).objectFit
          return { fit, box: box.width / box.height }
        }),
      )
    expect(proportion.length).toBeGreaterThan(0)
    for (const p of proportion) expect(p.fit).toBe('contain')
  })
})

test.describe('REQ-292: tipografia da classe e cabeçalho da Build (MSW)', () => {
  test('REQ-292: especialização na fonte da classe e cabeçalho da Build com ícones', async ({
    page,
  }) => {
    await page.goto('/novo')
    await identity(page)
    await next(page).click()
    await page
      .getByRole('radiogroup', { name: 'Classe' })
      .getByRole('radio', { name: /^Guerreiro/ })
      .check()
    const knight = page
      .getByRole('list', { name: 'Especializações' })
      .getByRole('heading', { name: 'Cavaleiro' })
    await expect(knight).toHaveCSS('font-family', /Cinzel/)
    await expect
      .poll(() =>
        page.evaluate(async () => {
          await document.fonts.ready
          return document.fonts.check("16px 'Cinzel'")
        }),
      )
      .toBe(true)
    await next(page).click()
    const title = page.getByRole('heading', { level: 2, name: 'Guerreiro' })
    await expect(title).toBeVisible()
    await expect(title).toHaveCSS('font-family', /Cinzel/)
    const group = page.getByRole('group', { name: 'Atributos de Guerreiro' })
    await expect(group.getByRole('img')).toHaveCount(6)
    await group.getByRole('img', { name: 'Sabedoria' }).hover()
    await expect(page.getByRole('tooltip')).toHaveText('Sabedoria')
  })
})

for (const [cls, attribute, keys] of [
  [/^Guerreiro/, /^Força/, ['click']],
  [/^Ladino/, /^Destreza/, ['Enter', 'Enter', 'Delete', 'Delete']],
] as const) {
  test(`REQ-321: quadro de ${attribute.source} preserva total, mensagem e navegação`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/novo')
    await identity(page)
    await toBuild(page, cls)
    const button = page.getByRole('button', { name: attribute })
    for (const key of keys) {
      if (key === 'click') await button.click()
      else await button.press(key)
      const tip = page.getByRole('group', { name: /^Sobre / })
      await expect(tip).toBeInViewport({ ratio: 1 })
      await expect(page.locator('.new-game__change')).toBeInViewport({
        ratio: 1,
      })
      await expect(page.locator('.new-game__change')).toHaveAttribute(
        'data-direction',
        key === 'Delete' ? '-1' : '1',
      )
      const overlaps = await tip.evaluate((el) => {
        const a = el.getBoundingClientRect()
        return Array.from(
          document.querySelectorAll(
            '.new-game__change, .new-game__deck, .new-game__footer',
          ),
        )
          .filter((item) => {
            const b = item.getBoundingClientRect()
            return (
              a.left < b.right &&
              a.right > b.left &&
              a.top < b.bottom &&
              a.bottom > b.top
            )
          })
          .map((item) => item.textContent)
      })
      expect(overlaps).toEqual([])
    }
  })
}

test('REQ-321: build cabe sem rolagem ou sobreposição do rodapé', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/novo')
  await identity(page)
  await toBuild(page)
  await page.getByRole('button', { name: /^Força/ }).click({ button: 'right' })
  await expect(
    page.getByRole('list', { name: 'Problemas da build' }),
  ).toBeVisible()
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
      .toBe(height)
    const bottom = await page
      .locator('.new-game__build')
      .evaluate((el) => el.getBoundingClientRect().bottom)
    expect(bottom).toBeLessThanOrEqual(
      await page
        .locator('.new-game__footer')
        .evaluate((el) => el.getBoundingClientRect().top),
    )
  }
})

test('REQ-331: o painel da classe vai até a navegação, com divisor em toda linha', async ({
  page,
}) => {
  await page.goto('/novo')
  await identity(page)
  await next(page).click()
  await page.getByRole('radio', { name: /^Guerreiro/ }).check()
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height })
    const panel = await page.locator('.new-game__class-details').boundingBox()
    const footer = await page.locator('.new-game__footer').boundingBox()
    if (panel === null || footer === null) throw new Error('sem caixa')
    const gap = footer.y - (panel.y + panel.height)
    expect(gap).toBeGreaterThanOrEqual(0)
    expect(gap).toBeLessThan(height * 0.08)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight))
      .toBe(height)
    const lines = await page
      .locator('.new-game__specialization:nth-child(even)')
      .evaluateAll((items) =>
        items.map((item, i) => {
          if (i === 0)
            return item.querySelector('hr')!.getBoundingClientRect().height > 50
          return getComputedStyle(item, '::before').borderLeftWidth === '1px'
        }),
      )
    expect(lines.every(Boolean)).toBe(true)
  }
})

test('REQ-332: modificadores na altura do nome da classe, à direita e em uma linha', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/novo')
  await identity(page)
  await toBuild(page)
  const list = page.getByRole('list', { name: 'Modificadores base' })
  const box = await list.boundingBox()
  const title = await page
    .getByRole('heading', { level: 2, name: 'Guerreiro' })
    .boundingBox()
  if (box === null || title === null) throw new Error('sem caixa')
  expect(box.x).toBeGreaterThan(title.x + title.width)
  expect(box.x + box.width).toBeGreaterThan(1280 * 0.95)
  expect(box.y).toBeLessThan(title.y + title.height)
  const tops = await list
    .getByRole('listitem')
    .evaluateAll((items) => items.map((i) => i.getBoundingClientRect().top))
  expect(new Set(tops).size).toBe(1)
  await expect(list).toHaveCSS('border-top-width', '0px')
})

test.describe('REQ-293: linha de atributos da Build em destaque (MSW)', () => {
  test('REQ-293: builds salvas à esquerda, atributos em linha, química, trava e Esquiva centrada', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/novo')
    await identity(page)
    await toBuild(page)
    const saved = page.getByRole('region', { name: 'Builds salvas' })
    const row = page.getByRole('list', { name: 'Atributos do deck' })
    await expect(row.getByRole('button').first()).toBeVisible()
    const s = await saved.boundingBox()
    const c = await row.boundingBox()
    if (s === null || c === null) throw new Error('sem caixa')
    expect(s.x + s.width).toBeLessThanOrEqual(c.x)
    const tops = await row
      .getByRole('button')
      .evaluateAll((items) => items.map((i) => i.getBoundingClientRect().top))
    expect(new Set(tops).size).toBe(1)
    const strength = page.getByRole('button', { name: /^Força/ })
    const box = await strength.boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(4 * 16)
    await expect(strength).toHaveCSS('box-shadow', /rgb/)
    await expect(strength.locator('.new-game__lock')).toBeVisible()
    await strength.hover()
    const tip = page.getByRole('group', { name: 'Sobre Força' })
    await expect(tip).toContainText('Química com Bárbaro')
    await expect(tip).toContainText('Trava: mínimo 10')
    const modifiers = page.getByRole('list', { name: 'Modificadores base' })
    const evasion = modifiers.locator('.modifier-icon__glyph--evasion')
    const holder = evasion.locator('xpath=..')
    const g = await evasion.boundingBox()
    const h = await holder.boundingBox()
    if (g === null || h === null) throw new Error('sem caixa')
    expect(Math.abs(g.x + g.width / 2 - (h.x + h.width / 2))).toBeLessThan(1.5)
    expect(Math.abs(g.y + g.height / 2 - (h.y + h.height / 2))).toBeLessThan(
      1.5,
    )
  })
})

test('REQ-362: a Técnica escolhida na etapa Classe vai no pedido de criação', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/novo')
  await identity(page)
  await next(page).click()
  await page.getByRole('radio', { name: /^Guerreiro/ }).check()
  const details = page.getByRole('region', { name: 'Detalhes da classe' })
  const technique = details.getByRole('combobox', { name: 'Técnica escolhida' })
  await expect(technique).toBeInViewport({ ratio: 1 })
  await technique.selectOption('Técnica de Resistência')
  await expect(details).toContainText('busque 1 carta básica de Resistência')
  await next(page).click()
  const request = page.waitForRequest(
    (r) => r.method() === 'POST' && /\/parties$/.test(r.url()),
  )
  await page.getByRole('button', { name: 'Criar grupo' }).click()
  expect((await request).postDataJSON()).toMatchObject({
    techniqueAttribute: 'endurance',
  })
  await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)
})

test('REQ-324 e REQ-369: os cinco textos do lote 2 cabem em 1280 × 720', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((classes) => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/catalog/classes'))
        return Response.json(classes)
      return fetch(input, init)
    }
  }, batchTwoClassesFixture)
  await page.goto('/novo')
  await identity(page)
  await next(page).click()
  const details = page.getByRole('region', { name: 'Detalhes da classe' })
  for (const [name, texts] of [
    [
      'Clérigo',
      ['Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque.'],
    ],
    [
      'Mago',
      [
        'Ao derrotar inimigos, restaure 5 de Vigor. Contra Mortos-vivos, ganhe +3 de Ataque.',
        'Sua vantagem elemental dá +50% de dano em vez de +25%.',
      ],
    ],
    ['Monge', ['Ganhe +8 de Esquiva. O valor para fugir diminui em 3.']],
    [
      'Feiticeiro',
      ['Ao causar dano com uma habilidade Celestial, cure 3 de vida.'],
    ],
  ] as const) {
    await page.getByRole('radio', { name: new RegExp('^' + name) }).check()
    await page.evaluate(() => document.fonts.ready)
    for (const text of texts)
      await expect(details.getByText(text, { exact: true })).toBeInViewport({
        ratio: 1,
      })
    expect(
      await details.evaluate((el) => el.scrollHeight - el.clientHeight),
    ).toBe(0)
    await expect(next(page)).toBeInViewport({ ratio: 1 })
  }
})

test('REQ-324 e REQ-369: os sete textos do lote 3 cabem em 1280 × 720', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((classes) => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/catalog/classes'))
        return Response.json(classes)
      return fetch(input, init)
    }
  }, batchThreeClassesFixture)
  await page.goto('/novo')
  await identity(page)
  await next(page).click()
  const details = page.getByRole('region', { name: 'Detalhes da classe' })
  for (const { name, specializations } of batchThreeClassesFixture) {
    await page.getByRole('radio', { name: new RegExp('^' + name) }).check()
    await page.evaluate(() => document.fonts.ready)
    for (const { description } of specializations)
      if (description)
        await expect(
          details.getByText(description, { exact: true }),
        ).toBeInViewport({ ratio: 1 })
    expect(
      await details.evaluate((el) => el.scrollHeight - el.clientHeight),
    ).toBe(0)
    await expect(next(page)).toBeInViewport({ ratio: 1 })
  }
})

test('REQ-324 e REQ-371: os 48 textos das especializações cabem em 1280 × 720', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((classes) => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/catalog/classes'))
        return Response.json(classes)
      return fetch(input, init)
    }
  }, publishedClassesFixture)
  await page.goto('/novo')
  await identity(page)
  await next(page).click()
  const details = page.getByRole('region', { name: 'Detalhes da classe' })
  let count = 0
  const overflow: string[] = []
  for (const { name, specializations } of publishedClassesFixture) {
    await page.getByRole('radio', { name: new RegExp('^' + name) }).check()
    await page.evaluate(() => document.fonts.ready)
    for (const { description } of specializations) {
      await expect(
        details.getByText(description!, { exact: true }),
      ).toBeVisible()
      count += 1
    }
    const extra = await details.evaluate(
      (el) => el.scrollHeight - el.clientHeight,
    )
    if (extra > 0) overflow.push(`${name}: ${extra}px`)
    await expect(next(page)).toBeInViewport({ ratio: 1 })
  }
  expect(count).toBe(48)
  expect(overflow).toEqual([])
})
