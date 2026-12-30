import { expect, test, type Page } from '@playwright/test'
// Em `/` a área de status da ponte (REQ-01) vem antes da de "Seus jogos"// (REQ-14): `.first()` escolhe a da ponte.

/** REQ-333: o nome da dimensão fica no alto dos Objetivos. */
async function expectDimension(page: Page, name: string) {
  await page.getByRole('button', { name: 'Objetivos' }).click()
  const panel = page.getByRole('dialog', { name: 'Objetivos' })
  await expect(panel.getByText(`Dimensão: ${name}`)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
}

test('T-03: a rota inicial abre sem o conteúdo do template', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Misadventures' }),
  ).toBeVisible()
  await expect(page.getByText('Get started')).toHaveCount(0)
})

test('REQ-01: a área de status mostra o servidor conectado e a versão do contrato', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('status').first()).toContainText(
    'Servidor conectado · contrato v0.4',
  )
})

test('T-03: com VITE_USE_MOCKS=true o console mostra o MSW ativo', async ({
  page,
}) => {
  const mensagens: string[] = []
  page.on('console', (msg) => mensagens.push(msg.text()))

  await page.goto('/')

  await expect
    .poll(() => mensagens.some((m) => /\[MSW\]/i.test(m)), { timeout: 10_000 })
    .toBe(true)
})

test('REQ-96: save congelado oferece Abandonar e oculta Continuar', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Carregar jogo' }).click()
  const save = page.getByRole('row').filter({ hasText: 'Save congelado' })
  await expect(save).toContainText('Congelado · aguardando a próxima dimensão')
  await expect(save.getByRole('button', { name: 'Continuar' })).toHaveCount(0)
  await save.getByRole('button', { name: 'Abandonar' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Abandonar “Save congelado”?' }),
  ).toBeVisible()
})

test('REQ-96: save descongelado aparece pausado e abre a nova dimensão', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Carregar jogo' }).click()
  const save = page.getByRole('row').filter({ hasText: 'Save descongelado' })
  await expect(save).toContainText('Pausado')
  await save.getByRole('button', { name: 'Continuar' }).click()
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toContainText('Próxima dimensão: Segunda Dimensão')
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await expect(dialog).toHaveCount(0)
  await expectDimension(page, 'Segunda Dimensão')
})

test.describe('REQ-14 e REQ-17: menu inicial e abandono (MSW)', () => {
  test.use({ timezoneId: 'America/Sao_Paulo' })

  test('REQ-14: mostra "Jogar" e o save de exemplo; "Continuar" vai ao grupo', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    await expect(page.getByRole('link', { name: 'Jogar' })).toHaveAttribute(
      'href',
      '/jogar',
    )
    const games = page.getByRole('region', { name: 'Seus jogos' })
    const save = games.getByRole('row').filter({ hasText: 'Os Teimosos' })
    await expect(save).toHaveCount(1)
    await expect(save).toContainText('Os Teimosos')
    await expect(save).toContainText('Lia')
    await expect(save).toContainText('Pausado')
    await expect(save).toContainText('14/11/2026 18:30')

    await save.getByRole('button', { name: 'Continuar' }).click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)
  })

  test('REQ-17: Cancelar devolve o foco; confirmar mostra "Grupo abandonado."', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    const abandon = games
      .getByRole('row')
      .filter({ hasText: 'Os Teimosos' })
      .getByRole('button', { name: 'Abandonar' })

    await abandon.click()
    const dialog = page.getByRole('dialog', {
      name: 'Abandonar “Os Teimosos”?',
    })
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(abandon).toBeFocused()

    await abandon.click()
    await dialog.getByRole('button', { name: 'Abandonar' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(games.getByRole('status')).toHaveText('Grupo abandonado.')
  })
})

test.describe('REQ-281 e REQ-283: tabela, ordem e páginas (MSW)', () => {
  test('REQ-281: a tabela mostra as colunas e "Salvo em" decrescente por padrão', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await expect(games.getByRole('columnheader')).toHaveText([
      'Grupo',
      'Personagens',
      'Situação',
      'Salvo em',
      'Criado em',
      'Ações',
    ])
    await expect(
      games.getByRole('columnheader', { name: 'Salvo em' }),
    ).toHaveAttribute('aria-sort', 'descending')
    await expect(
      games.getByRole('combobox', { name: 'Por página' }),
    ).toHaveValue('10')
  })

  test('REQ-281 e REQ-283: ordenar pelo cabeçalho troca a ordem e a URL, e "Voltar" desfaz', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    const firstRow = games.getByRole('row').nth(1)
    await expect(firstRow).toContainText('Os Teimosos')

    await games.getByRole('button', { name: 'Grupo' }).click()
    await expect(page).toHaveURL(/\/\?sort=name&order=asc$/)
    await expect(
      games.getByRole('columnheader', { name: 'Grupo' }),
    ).toHaveAttribute('aria-sort', 'ascending')
    await expect(firstRow).not.toContainText('Os Teimosos')

    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await expect(firstRow).toContainText('Os Teimosos')
    await expect(
      games.getByRole('columnheader', { name: 'Salvo em' }),
    ).toHaveAttribute('aria-sort', 'descending')
  })

  test('REQ-281 e REQ-283: página além do fim cai na última; "Anterior" volta à primeira', async ({
    page,
  }) => {
    await page.goto('/?page=3')
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await expect(games).toContainText('11–12 de 12')
    await expect(page).toHaveURL(/\/\?page=2$/)
    await expect(games.getByRole('button', { name: 'Próxima' })).toBeDisabled()
    await games.getByRole('button', { name: 'Anterior' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(games.getByRole('button', { name: 'Anterior' })).toBeDisabled()
  })

  test('REQ-281 e REQ-283: "Por página" 25 guarda o tamanho na URL', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await games.getByRole('combobox', { name: 'Por página' }).selectOption('25')
    await expect(page).toHaveURL(/\/\?pageSize=25$/)
    await expect(
      games.getByRole('combobox', { name: 'Por página' }),
    ).toHaveValue('25')
  })

  test('REQ-283: valor inválido na URL é ignorado', async ({ page }) => {
    await page.goto('/?page=0&pageSize=7&sort=x')
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await expect(
      games.getByRole('columnheader', { name: 'Salvo em' }),
    ).toHaveAttribute('aria-sort', 'descending')
    await expect(games.getByRole('row').nth(1)).toContainText('Os Teimosos')
  })
})

test.describe('REQ-282 e REQ-283: filtros dos saves (MSW)', () => {
  test('REQ-282: "Grupo" filtra depois da digitação e vai para a URL; "Limpar filtros" desfaz', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    const filters = games.getByRole('group', { name: 'Filtros de jogos' })
    await filters.getByRole('searchbox', { name: 'Grupo' }).fill(' Teimosos ')
    await expect(page).toHaveURL(/\/\?q=Teimosos$/)
    await expect(games.getByRole('row')).toHaveCount(2)
    await expect(games.getByRole('row').nth(1)).toContainText('Os Teimosos')

    await filters.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(filters.getByRole('searchbox', { name: 'Grupo' })).toHaveValue(
      '',
    )
  })

  test('REQ-282: filtro sem resultado mostra "Nenhum jogo encontrado."', async ({
    page,
  }) => {
    await page.goto('/?q=zzz')
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await expect(games.getByText('Nenhum jogo encontrado.')).toBeVisible()
    await expect(games.getByRole('searchbox', { name: 'Grupo' })).toHaveValue(
      'zzz',
    )
  })

  test('REQ-282: datas invertidas mostram a message do 400 e os filtros seguem editáveis', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await games.getByLabel('Salvo de').fill('2026-12-02')
    await games.getByLabel('Salvo até').fill('2026-12-01')
    await expect(games.getByRole('status')).toHaveText(
      'Filtro de jogos inválido.',
    )
    await expect(games.getByRole('table')).toHaveCount(0)
    await expect(games.getByLabel('Salvo de')).toBeEditable()
  })
})

test('REQ-146: o menu inicial não tem mais "Configurações"', async ({
  page,
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Misadventures' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Configurações' })).toHaveCount(
    0,
  )
})
