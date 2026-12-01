import { expect, test, type Page } from '@playwright/test'

const viewports = [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]

async function openEditor(page: Page): Promise<void> {
  await page.goto('/lab/editor')
  await page
    .getByRole('list', { name: 'Coleções' })
    .getByRole('button')
    .first()
    .click()
  await expect(
    page.getByRole('button', { name: 'Editar coleção' }),
  ).toBeVisible()
  await expect(page.getByRole('list', { name: 'Cartas' })).toBeVisible()
  await expect(
    page
      .getByRole('region', { name: 'Classes', exact: true })
      .getByRole('list'),
  ).toBeVisible()
}

async function box(page: Page, selector: ReturnType<Page['locator']>) {
  const b = await selector.boundingBox()
  if (b === null) throw new Error('sem caixa')
  return b
}

for (const viewport of viewports) {
  test.describe(`REQ-153: editor em ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('REQ-153: sem rolagem horizontal e com a carta aberta', async ({
      page,
    }) => {
      await openEditor(page)
      await page
        .getByRole('list', { name: 'Cartas' })
        .getByRole('button')
        .first()
        .click()
      await expect(
        page.getByRole('heading', { name: 'Carta', exact: true }),
      ).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })

    test('REQ-153: lista à esquerda e detalhe da coleção à direita', async ({
      page,
    }) => {
      await openEditor(page)
      const list = await box(page, page.getByRole('list', { name: 'Coleções' }))
      const edit = await box(
        page,
        page.getByRole('button', { name: 'Editar coleção' }),
      )
      expect(edit.x).toBeGreaterThanOrEqual(list.x + list.width)
    })

    test('REQ-153: cartas e classes também têm lista à esquerda e formulário à direita', async ({
      page,
    }) => {
      await openEditor(page)
      await page
        .getByRole('list', { name: 'Cartas' })
        .getByRole('button')
        .first()
        .click()
      const cards = await box(page, page.getByRole('list', { name: 'Cartas' }))
      const cardForm = await box(
        page,
        page.getByRole('textbox', { name: 'Identificador' }),
      )
      expect(cardForm.x).toBeGreaterThanOrEqual(cards.x + cards.width)

      await page
        .getByRole('list', { name: 'Classes' })
        .getByRole('button')
        .first()
        .click()
      const classes = await box(
        page,
        page
          .getByRole('region', { name: 'Classes', exact: true })
          .getByRole('list'),
      )
      const save = await box(
        page,
        page.getByRole('button', { name: 'Salvar classe' }),
      )
      expect(save.x).toBeGreaterThanOrEqual(classes.x + classes.width)
    })

    test('REQ-153: filtros numa barra acima da lista de cartas', async ({
      page,
    }) => {
      await openEditor(page)
      const list = await box(page, page.getByRole('list', { name: 'Cartas' }))
      for (const name of ['Tipo de carta', 'Situação']) {
        const group = await box(page, page.getByRole('radiogroup', { name }))
        expect(group.y + group.height).toBeLessThanOrEqual(list.y)
      }
      const search = await box(
        page,
        page.getByRole('searchbox', { name: 'Buscar por nome' }),
      )
      expect(search.y + search.height).toBeLessThanOrEqual(list.y)
    })

    test('REQ-153: "Excluir coleção" fica separado e em cor de perigo', async ({
      page,
    }) => {
      await openEditor(page)
      const remove = page.getByRole('button', { name: 'Excluir coleção' })
      const others = ['Editar coleção', 'Validar como dimensão', 'Exportar']
      const removeBox = await box(page, remove)
      for (const name of others) {
        const other = await box(page, page.getByRole('button', { name }))
        expect(removeBox.x).toBeGreaterThanOrEqual(other.x + other.width + 8)
      }
      const color = await remove.evaluate((el) => getComputedStyle(el).color)
      const danger = await page.evaluate(() => {
        const probe = document.createElement('div')
        document.body.append(probe)
        probe.style.color = 'var(--color-danger)'
        const value = getComputedStyle(probe).color
        probe.remove()
        return value
      })
      expect(color).toBe(danger)
    })

    test('REQ-153: contagens da coleção em etiquetas compactas', async ({
      page,
    }) => {
      await openEditor(page)
      const items = page
        .getByRole('list', { name: 'Por tipo' })
        .getByRole('listitem')
      const count = await items.count()
      expect(count).toBeGreaterThan(1)
      const first = await box(page, items.nth(0))
      const second = await box(page, items.nth(1))
      // Etiquetas lado a lado, não uma lista vertical longa.
      expect(Math.abs(second.y - first.y)).toBeLessThan(first.height)
    })

    test('REQ-153: controles usam os tokens (sem visual nativo)', async ({
      page,
    }) => {
      await openEditor(page)
      await page
        .getByRole('list', { name: 'Cartas' })
        .getByRole('button')
        .first()
        .click()
      const style = (locator: ReturnType<Page['locator']>) =>
        locator.evaluate((el) => {
          const s = getComputedStyle(el)
          return { bg: s.backgroundColor, border: s.borderTopColor }
        })
      const tokens = await page.evaluate(() => {
        const read = (name: string, prop: 'color') => {
          const probe = document.createElement('div')
          document.body.append(probe)
          probe.style[prop] = `var(${name})`
          const value = getComputedStyle(probe)[prop]
          probe.remove()
          return value
        }
        return {
          bg: read('--color-bg', 'color'),
          border: read('--color-border', 'color'),
        }
      })
      const field = await style(
        page.getByRole('textbox', { name: 'Identificador' }),
      )
      expect(field.bg).toBe(tokens.bg)
      expect(field.border).toBe(tokens.border)
      const select = await style(page.locator('form select').first())
      expect(select.bg).toBe(tokens.bg)
      const button = await style(
        page.getByRole('button', { name: 'Editar coleção' }),
      )
      expect(button.bg).toBe(tokens.bg)
    })

    test('REQ-153: o foco é visível e a ordem do teclado segue a visual', async ({
      page,
    }) => {
      await openEditor(page)
      const buttons = [
        'Editar coleção',
        'Validar como dimensão',
        'Exportar',
        'Excluir coleção',
      ]
      await page.getByRole('button', { name: buttons[0] }).focus()
      for (const name of buttons.slice(1)) {
        await page.keyboard.press('Tab')
        await expect(page.getByRole('button', { name })).toBeFocused()
      }
      const outline = await page
        .getByRole('button', { name: buttons[3] })
        .evaluate((el) => getComputedStyle(el).outlineStyle)
      expect(outline).not.toBe('none')
    })

    test('REQ-153: a área de status não desloca o formulário', async ({
      page,
    }) => {
      await openEditor(page)
      await page
        .getByRole('list', { name: 'Cartas' })
        .getByRole('button')
        .first()
        .click()
      const field = page.getByRole('textbox', { name: 'Identificador' })
      const pageY = () =>
        field.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)
      const before = await pageY()
      await page.getByRole('button', { name: 'Salvar rascunho' }).click()
      await page.waitForTimeout(300)
      const after = await pageY()
      expect(after).toBe(before)
    })
  })
}
