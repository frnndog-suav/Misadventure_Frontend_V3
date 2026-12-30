import { expect, test, type Locator, type Page } from '@playwright/test'
import { openSheetFromGroup } from './sheet'
import { attackEnemy, openEnemy, skipCombat } from './combat'

/** Área visível da seta: a imagem do autor tem margem transparente. */
async function visible(arrow: Locator) {
  const box = (await arrow.boundingBox())!
  return {
    left: box.x + box.width * 0.18,
    right: box.x + box.width * 0.82,
    top: box.y + box.height * 0.29,
    bottom: box.y + box.height * 0.8,
  }
}

/** REQ-333: o nome da dimensão fica no alto dos Objetivos. */
async function expectDimension(page: Page, name: string) {
  await page.getByRole('button', { name: 'Objetivos' }).click()
  const panel = page.getByRole('dialog', { name: 'Objetivos' })
  await expect(panel.getByText(`Dimensão: ${name}`)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
}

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

/** Abre o popover "Objetivos" do cabeçalho (REQ-301). */
async function openObjectives(page: Page) {
  await page.getByRole('button', { name: 'Objetivos', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Objetivos' })
  await expect(dialog).toBeVisible()
  return dialog
}

/** Abre o modal de um botão de painel do HUD (REQ-146), se ainda não estiver aberto. */
async function openPanel(page: Page, name: 'Inventário' | 'Pasta TCG') {
  const dialog = page.getByRole('dialog', { name, exact: true })
  if (!(await dialog.isVisible()))
    await page.getByRole('button', { name, exact: true }).click()
  await expect(dialog).toBeVisible()
  return dialog
}

/** Equipamento em uso, na lateral (REQ-309). */
function weapon(page: Page, name: string | RegExp) {
  return page
    .getByRole('complementary', { name: 'Equipamentos em uso' })
    .getByRole('button', { name })
}

/** Inventário e montaria do host (REQ-146). */
async function openInventory(page: Page) {
  return openPanel(page, 'Inventário')
}

/** Abre a ficha do membro pelo avatar ou pela lista do grupo (REQ-145). */
async function openSheet(page: Page, name: string) {
  const sheet = page.getByRole('dialog', { name, exact: true })
  if (!(await sheet.isVisible())) {
    const avatar = page.getByRole('button', { name: `Ficha de ${name}` })
    if (await avatar.isVisible()) await avatar.click()
    else await openSheetFromGroup(page, name)
  }
  const section = sheet.getByRole('region', { name, exact: true })
  await expect(section).toBeVisible()
  return section
}

test('REQ-103 a REQ-105: abre com IA em primeiro e recupera o fim da vez sem enviar outra intenção', async ({
  page,
}) => {
  await page.goto('/grupo/fixture.party-with-3-helpers-recovery')
  const order = page.getByRole('list', { name: 'Membros' })
  const turn = page.getByRole('region', { name: 'A vez' })
  const endTurn = turn.getByRole('button', { name: 'Encerrar a vez' })
  await expect(order.locator('[aria-current="true"]')).toHaveText('Lia (host)')
  await expect(page.getByRole('list', { name: 'Membros' })).toContainText(
    'Ajudante 3 (IA)',
  )
  await expect(turn).toContainText('Rodada 1')

  await endTurn.click()
  const retry = page.getByRole('button', { name: 'Reenviar ação' })
  await expect(retry).toBeEnabled()
  await expect(endTurn).toBeDisabled()
  await expect(turn).toContainText('Rodada 1')
  await retry.click()
  await expect(turn).toContainText('Rodada 2')
  await expect(order.locator('[aria-current="true"]')).toHaveText('Lia (host)')
  await expect(endTurn).toBeEnabled()
  await expect(retry).toHaveCount(0)
})

test('REQ-301 e REQ-92: passos no popover "Objetivos" e itens na seção do membro', async ({
  page,
}) => {
  await page.goto('/grupo/party-conclusao')
  const objectives = await openObjectives(page)
  const list = objectives.getByRole('list', { name: 'Progressão' })
  await expect(list).toContainText('Dimensão de Teste')
  await expect(list).toContainText(/Reunir os itens\W*Concluído/)
  await expect(list).toContainText(
    /Concluir a dimensão em Mina Velha\W*Atual/,
    { useInnerText: true },
  )
  await expect(objectives.getByText('Chefe final:')).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(objectives).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Objetivos', exact: true }),
  ).toBeFocused()
  const lia = await openSheet(page, 'Lia')
  await expect(
    lia.getByRole('list', { name: 'Itens de conclusão' }),
  ).toHaveText('3× Fragmento')
  await expect(lia.getByText('3× Fragmento', { exact: true })).toHaveCount(1)
})

test('REQ-301 e REQ-92: chefe sem fuga, histórico persistido e dimensão sem conclusão', async ({
  page,
}) => {
  await page.goto('/grupo/party-chefe-final')
  await expect(
    (await openObjectives(page)).getByText(
      'Chefe final: Guardião da Mina · Sem fuga',
    ),
  ).toBeVisible()

  await page.goto('/grupo/party-dimensao-concluida')
  const summary = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await summary.getByRole('button', { name: 'Continuar' }).click()
  for (const reopened of [false, true]) {
    if (reopened) {
      await page.reload()
      await summary.getByRole('button', { name: 'Continuar' }).click()
    }
    const objectives = await openObjectives(page)
    const list = objectives.getByRole('list', { name: 'Progressão' })
    await expect(list).toContainText(/Dimensão de Teste\W*Concluído/)
    await expect(list).toContainText(/Segunda Dimensão\W*Atual/)
    await expect(objectives).toContainText(
      'Esta dimensão não tem conclusão cadastrada.',
    )
  }
  await page.keyboard.press('Escape')
  await expect(
    (await openSheet(page, 'Lia')).getByText('Nenhum item de conclusão.'),
  ).toBeVisible()
})

test('REQ-93, REQ-95 e REQ-301: concluir dimensão e continuar na próxima', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/parties/party-conclusao/actions')) {
        const released = new Promise<void>((resolve) =>
          window.addEventListener('release-completion', () => resolve(), {
            once: true,
          }),
        )
        const [result] = await Promise.all([fetch(input, init), released])
        return result
      }
      return fetch(input, init)
    }
  })
  await page.goto('/grupo/party-conclusao')
  await openHere(page)
  const conclude = page.getByRole('button', {
    name: 'Concluir dimensão (1 PA)',
    exact: true,
  })
  const request = page.waitForRequest('**/parties/party-conclusao/actions')
  await conclude.click()
  expect((await request).postDataJSON()).toEqual({ type: 'completeDimension' })
  await expect(conclude).toBeDisabled()
  await expect(
    page.getByRole('status').filter({ hasText: 'Concluindo a dimensão…' }),
  ).toBeVisible()
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-completion')),
  )
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByRole('list', { name: 'Prêmio máximo' }),
  ).toContainText('1× Lâmina do Crepúsculo para o inventário')
  await expect(dialog).toContainText('+100 de ouro')
  await expect(dialog).toContainText('Lia: Pico +25')
  await expect(dialog).toContainText('Itens de conclusão saíram do jogo.')
  await expect(dialog).toContainText('Próxima dimensão: Segunda Dimensão')
  const continueButton = dialog.getByRole('button', { name: 'Continuar' })
  await expect(continueButton).toBeFocused()
  await continueButton.click()
  await expect(dialog).toHaveCount(0)
  await expectDimension(page, 'Segunda Dimensão')
  await expect(conclude).toHaveCount(0)
  // REQ-139: o popover da zona antiga não sobrevive à passagem.
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(
    page.getByRole('region', { name: 'Mapa' }).locator('[aria-pressed="true"]'),
  ).toHaveCount(0)
  // REQ-301: o avanço confirmado aparece ao abrir os objetivos.
  const list = (await openObjectives(page)).getByRole('list', {
    name: 'Progressão',
  })
  await expect(list).toContainText(/Dimensão de Teste\W*Concluído/)
  await expect(list).toContainText(/Segunda Dimensão\W*Atual/)
})

test('REQ-93: concluir com chefe abre o combate com o título e as ações recebidas', async ({
  page,
}) => {
  await page.goto('/grupo/party-chefe-final')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  const combat = page.getByRole('region', {
    name: 'Chefe final · Guardião da Mina',
  })
  await expect(combat).toBeVisible()
  await expect(combat.getByRole('button', { name: /^Fugir/ })).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('REQ-117: recusa preserva o combate confirmado e libera nova tentativa', async ({
  page,
}) => {
  const refusal = Promise.withResolvers<void>()
  await page.exposeFunction('waitForAttackRefusal', () => refusal.promise)
  await page.addInitScript(() => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (
        String(input).endsWith('/parties/party-chefe-final/actions') &&
        JSON.parse(String(init?.body)).type === 'combatAttack'
      ) {
        await (
          window as Window & { waitForAttackRefusal: () => Promise<void> }
        ).waitForAttackRefusal()
        return Response.json(
          {
            error: {
              code: 'ACTION_NOT_ALLOWED',
              message: 'Ataque recusado.',
              details: { reason: 'noActionPoints' },
            },
          },
          { status: 409 },
        )
      }
      return fetch(input, init)
    }
  })
  await page.goto('/grupo/party-chefe-final')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  const combat = page.getByRole('region', { name: /^Chefe final ·/ })
  const participants = combat.getByRole('group', { name: 'Participantes' })
  await expect(participants).toBeVisible()
  await skipCombat(page)
  const confirmed = await participants.getByRole('listitem').allTextContents()
  const attack = (await openEnemy(page)).getByRole('button', {
    name: 'Atacar',
    exact: true,
  })
  await attack.click()
  await expect(attack).toBeDisabled()
  await expect(page.getByRole('status')).toBeEmpty()
  await expect(participants.getByRole('listitem')).toHaveText(confirmed)
  refusal.resolve()
  await expect(page.getByRole('status')).toHaveText('Ataque recusado.')
  await expect(participants.getByRole('listitem')).toHaveText(confirmed)
  await expect(attack).toBeEnabled()
})

test('REQ-118: booster revela o resultado sem arte e respeita movimento reduzido', async ({
  page,
}) => {
  await page.goto('/grupo/party-com-booster')
  await openInventory(page)
  await page.getByRole('button', { name: 'Abrir Booster de Teste' }).click()
  const result = page.getByRole('region', {
    name: 'Cartas do booster Booster de Teste',
  })
  await expect(result).toHaveCSS('animation-name', 'campaign-reveal')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(result).toHaveCSS('animation-name', 'none')
  // REQ-182: a face da carta de atributo segue a linha de texto no item.
  await expect(
    result.getByRole('listitem').first().locator(':scope > :first-child'),
  ).toHaveText('Força → pasta de TCG')
})

test('REQ-94 e REQ-119: lê a vitória antes do resumo da dimensão', async ({
  page,
}) => {
  await page.goto('/grupo/party-chefe-final')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  await skipCombat(page)
  await attackEnemy(page)
  await skipCombat(page)

  const result = page.getByText('Vitória · inimigos derrotados · Pico +15', {
    exact: true,
  })
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(result).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver conclusão da dimensão' }).click()
  await expect(dialog).toContainText('Lia: Pico +40')
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await expect(dialog).toHaveCount(0)
  await expectDimension(page, 'Segunda Dimensão')
})

test('REQ-94 e REQ-305: reabertura mostra o mapa com o resumo da dimensão, sem o resultado', async ({
  page,
}) => {
  await page.goto('/grupo/party-chefe-final-concluida')
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Relatório de combate' }),
  ).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Continuar' })).toBeFocused()
})

for (const [scenario, action, result] of [
  ['fuga', 'Fugir', 'Fuga · fuga bem-sucedida'],
  ['derrota', 'Encerrar turno', 'Derrota · jogador derrotado'],
  ['limite', 'Encerrar turno', 'Derrota · limite de ciclos'],
] as const) {
  test(`REQ-94: ${scenario} preserva os itens e permite tentar de novo`, async ({
    page,
  }) => {
    await page.goto(`/grupo/party-chefe-final-${scenario}`)
    await openHere(page)
    const conclude = page.getByRole('button', {
      name: 'Concluir dimensão (1 PA)',
      exact: true,
    })
    await conclude.click()
    await skipCombat(page)
    await page.getByRole('button', { name: action, exact: true }).click()
    if (action === 'Fugir')
      await page.getByRole('button', { name: 'Confirmar' }).click()
    await skipCombat(page)

    const report = page.getByText(result, { exact: false })
    await expect(report).toBeVisible()
    await expect(report.locator('xpath=following-sibling::*[1]')).toHaveText(
      'A dimensão não foi concluída. Você pode tentar de novo.',
    )
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(
      (await openSheet(page, 'Lia')).getByRole('list', {
        name: 'Itens de conclusão',
      }),
    ).toHaveText('3× Fragmento')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Voltar ao mapa' }).click()
    await openHere(page)
    await conclude.click()
    await expect(
      page.getByRole('region', { name: /^Chefe final ·/ }),
    ).toBeVisible()
    await expect(
      page.getByText('A dimensão não foi concluída.', { exact: false }),
    ).toHaveCount(0)
  })
}

test('REQ-93: recusa, resposta inválida e falha de rede preservam a partida', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fetch = window.fetch
    let attempts = 0
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/parties/party-conclusao/actions')) {
        attempts++
        if (attempts === 1)
          return Response.json(
            {
              error: {
                code: 'ACTION_NOT_ALLOWED',
                message: 'Você precisa estar na zona de conclusão.',
                details: { reason: 'notCompletionZone' },
              },
            },
            { status: 409 },
          )
        if (attempts === 2) return Response.json({})
        throw new TypeError('Falha de rede de teste')
      }
      return fetch(input, init)
    }
  })
  await page.goto('/grupo/party-conclusao')
  await openHere(page)
  const conclude = page.getByRole('button', {
    name: 'Concluir dimensão (1 PA)',
    exact: true,
  })
  const status = page.getByRole('status')
  for (const message of [
    'Você precisa estar na zona de conclusão.',
    'Servidor indisponível. Tente novamente.',
    'Servidor indisponível. Tente novamente.',
  ]) {
    await conclude.click()
    await expect(status.filter({ hasText: message })).toBeVisible()
    await expect(conclude).toBeEnabled()
    // Nenhum modal: só o popover da zona continua aberto (REQ-139).
    await expect(page.locator('[aria-modal="true"]')).toHaveCount(0)
  }
  // Os itens ficam na ficha (REQ-145), aberta depois de fechar o popover.
  await page.keyboard.press('Escape')
  await expect(
    (await openSheet(page, 'Lia')).getByRole('list', {
      name: 'Itens de conclusão',
    }),
  ).toHaveText('3× Fragmento')
})

test('REQ-95 e REQ-119: reabre o resumo persistido e volta ao início quando congela', async ({
  page,
}) => {
  await page.goto('/grupo/party-dimensao-concluida')
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await page.reload()
  await expect(dialog).toBeVisible()

  await page.goto('/grupo/party-ultima-dimensao')
  await openHere(page)
  await page
    .getByRole('button', { name: 'Concluir dimensão (1 PA)', exact: true })
    .click()
  await expect(dialog).toContainText(
    'O save ficou congelado até o lançamento da próxima dimensão.',
  )
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole('region', { name: 'Seus jogos' }).getByRole('status'),
  ).toHaveText('Save congelado.')
})

test('REQ-96 e REQ-119: reabre pelo GET o recibo do save que recusou a sessão', async ({
  page,
}) => {
  const rejected = page.waitForResponse(
    (response) =>
      response.url().endsWith('/parties/party-congelado/session') &&
      response.request().method() === 'POST',
  )
  await page.goto('/grupo/party-congelado')
  const refusal = await rejected
  expect(refusal.status()).toBe(409)
  expect((await refusal.json()).error.code).toBe('PARTY_FROZEN')
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toContainText('+100 de ouro')
  await expect(dialog).toContainText('O save ficou congelado')
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test.describe('REQ-16: grupo em sessão (MSW)', () => {
  test.use({ timezoneId: 'America/Sao_Paulo' })

  test('REQ-16: "Continuar" abre o grupo; "Encerrar sessão" volta a / com "Sessão encerrada."', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Carregar jogo' }).click()
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await games
      .getByRole('row')
      .filter({ hasText: 'Os Teimosos' })
      .getByRole('button', { name: 'Continuar' })
      .click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)

    await expect(
      page.getByRole('heading', { level: 1, name: 'Os Teimosos' }),
    ).toBeVisible()
    await expect(page.getByRole('list', { name: 'Membros' })).toHaveText(
      'Lia (host)',
    )
    await page.getByRole('button', { name: 'Menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu.getByText('Em sessão')).toBeVisible()
    await expect(menu.getByText('Salvo em 14/11/2026 18:30')).toBeVisible()

    await menu.getByRole('button', { name: 'Encerrar sessão' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(games.getByRole('status')).toHaveText('Sessão encerrada.')
  })

  test('REQ-283: "Encerrar sessão" volta a / com a mesma consulta e a mensagem', async ({
    page,
  }) => {
    await page.goto('/?sort=name&order=asc')
    const games = page.getByRole('region', { name: 'Seus jogos' })
    await games
      .getByRole('row')
      .filter({ hasText: 'Os Teimosos' })
      .getByRole('button', { name: 'Continuar' })
      .click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)

    await page.getByRole('button', { name: 'Menu' }).click()
    await page
      .getByRole('dialog', { name: 'Menu' })
      .getByRole('button', { name: 'Encerrar sessão' })
      .click()
    await expect(page).toHaveURL(/\/\?sort=name&order=asc$/)
    await expect(
      games.getByRole('columnheader', { name: 'Grupo' }),
    ).toHaveAttribute('aria-sort', 'ascending')
    await expect(games.getByRole('status')).toHaveText('Sessão encerrada.')
  })

  test('REQ-317: saindo da partida, volta a /jogar/campanha com a mesma consulta', async ({
    page,
  }) => {
    const campaign = '/jogar/campanha?q=Teimosos&sort=name&order=asc'
    await page.goto(campaign)
    const games = page.getByRole('region', { name: 'Continuar um jogo' })
    await games
      .getByRole('row')
      .filter({ hasText: 'Os Teimosos' })
      .getByRole('button', { name: 'Continuar' })
      .click()
    await expect(page).toHaveURL(/\/grupo\/party-os-teimosos$/)

    await page.getByRole('button', { name: 'Menu' }).click()
    await page
      .getByRole('dialog', { name: 'Menu' })
      .getByRole('button', { name: 'Encerrar sessão' })
      .click()
    await expect(page).toHaveURL(campaign)
    await expect(games.getByRole('status')).toHaveText('Sessão encerrada.')
  })

  test('REQ-30: a tela do grupo mostra a partida preparada', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    await expectDimension(page, 'Dimensão de Teste')
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(
      page
        .getByRole('dialog', { name: 'Menu' })
        .getByText('Cidade inicial: Porto Cinzento'),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('list', { name: 'Membros' }).getByRole('listitem'),
    ).toHaveText(['Lia (host)'])
    const lia = await openSheet(page, 'Lia')
    await expect(
      lia.getByText('Classe: Guerreiro (trava cumprida)'),
    ).toBeVisible()
    await expect(lia.getByText('Vida 22/22')).toBeVisible()
    const hand = page.getByRole('region', { name: 'Mão (7)' })
    await expect(hand.getByRole('article')).toHaveCount(7)
    await page.keyboard.press('Escape')
    // REQ-146: build e pasta do host ficam no modal "Pasta TCG".
    const folder = await openPanel(page, 'Pasta TCG')
    // REQ-310: um bolso por cópia, na ordem recebida.
    await expect(
      folder
        .getByRole('list', { name: 'Página 1' })
        .getByRole('group', { name: 'Resistência' }),
    ).toHaveCount(9)
    await expect(folder.getByText('Páginas 1–2 de 8')).toBeVisible()
    await expect(
      folder.getByRole('button', { name: 'Pasta (0 de 30)' }),
    ).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('')
  })

  test('REQ-44: ouro com a bolsa, modificadores, equipamentos e inventário', async ({
    page,
  }) => {
    await page.goto('/grupo/party-com-equipamento')
    const lia = await openSheet(page, 'Lia')
    await expect(lia.getByText('Ouro 10 (bolsa para 300)')).toBeVisible()
    await expect(
      lia
        .getByRole('list', { name: 'Modificadores', exact: true })
        .getByRole('listitem'),
    ).toHaveText([
      '6 Ataque',
      '5 Defesa',
      '49 Precisão',
      '16 Esquiva',
      '8 Celeridade',
      '0 Perfuração',
      '0 Reflexão',
    ])
    await expect(
      lia
        .getByRole('list', { name: 'Modificadores da classe' })
        .getByRole('listitem'),
    ).toHaveText([
      '6 Ataque',
      '5 Defesa',
      '45 Precisão',
      '15 Esquiva',
      '8 Celeridade',
      '0 Perfuração',
      '0 Reflexão',
    ])
    await page.keyboard.press('Escape')
    // REQ-146: equipamentos e inventário do host ficam no modal "Inventário".
    const inventory = await openInventory(page)
    // REQ-309: os equipamentos ficam só na lateral.
    await expect(
      inventory.getByRole('list', { name: 'Equipamentos' }),
    ).toHaveCount(0)
    await expect(
      inventory
        .getByRole('list', { name: 'Inventário (5 de 10 slots)' })
        .getByRole('listitem'),
      // `toContainText`: os itens também têm os botões do REQ-45.
    ).toContainText([
      '1× Lâmina do Crepúsculo',
      '1× Escudo de Carvalho',
      '1× Elmo de Ferro',
      '1× Varinha Arcana',
      '2× Poção de Cura',
    ])
  })

  test('REQ-44: inventário vazio mostra "Inventário vazio."', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const inventory = await openInventory(page)
    await expect(
      inventory.getByRole('heading', { name: 'Inventário (0 de 10 slots)' }),
    ).toBeVisible()
    await expect(inventory.getByText('Inventário vazio.')).toBeVisible()
  })

  test('REQ-16: grupo inexistente mostra a message e "Voltar ao início"', async ({
    page,
  }) => {
    await page.goto('/grupo/nope')
    await expect(page.getByRole('status')).toHaveText('Grupo não encontrado.')
    await page.getByRole('link', { name: 'Voltar ao início' }).click()
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('REQ-34: mapa da partida (MSW)', () => {
  test('REQ-208: zonas como peças quadradas e ficha redonda com a inicial', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const harbor = map.getByRole('button', { name: /Porto Cinzento/ })
    await expect(harbor).toHaveAttribute('data-piece', '')
    const box = await harbor.boundingBox()
    expect(box).not.toBeNull()
    // A mesa inclinada encurta a altura; a peça segue perto do quadrado.
    expect(box!.height / box!.width).toBeGreaterThan(0.75)
    const token = harbor.locator('[data-token]')
    await expect(token).toHaveText(/^L/)
    await expect(token).toHaveCSS('border-radius', '50%')
  })

  test('REQ-34: mapa em grade, escolha de zona com a arte e "Travessias"', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const harbor = map.getByRole('button', { name: /Porto Cinzento/ })
    await expect(harbor).toContainText('Lia está aqui')
    await expect(harbor).toHaveAttribute('aria-pressed', 'false')
    await expect(
      page.getByRole('region', { name: 'Zona escolhida' }),
    ).toHaveCount(0)

    await harbor.click()
    await expect(harbor).toHaveAttribute('aria-pressed', 'true')
    // REQ-139: a zona escolhida aparece num popover ancorado nela.
    const chosen = page.getByRole('dialog', { name: 'Porto Cinzento' })
    await expect(
      chosen.getByRole('group', { name: 'Porto Cinzento' }),
    ).toBeVisible()
    await expect(
      chosen.getByRole('list', { name: 'Travessias' }).getByRole('listitem'),
    ).toHaveText(['Curva de Pedra', 'Bosque Sussurrante'])
    await page.keyboard.press('Escape')
    await expect(chosen).toHaveCount(0)
    await expect(harbor).toBeFocused()

    await map.getByRole('button', { name: /Mina Velha/ }).click()
    await expect(harbor).toHaveAttribute('aria-pressed', 'false')
    await expect(
      page.getByRole('dialog', { name: 'Mina Velha' }),
    ).toContainText('TravessiasCurva de Pedra')
  })
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test(`REQ-327 e REQ-307: popover horizontal, ajuda e setas entre zonas em ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const harbor = map.getByRole('button', { name: /Porto Cinzento/ })

    const piece = (await harbor.boundingBox())!
    for (const direction of ['north', 'east', 'south', 'west']) {
      const arrow = harbor.locator(`img[data-direction="${direction}"]`)
      await expect(arrow).toHaveJSProperty('complete', true)
      expect(
        await arrow.evaluate((img: HTMLImageElement) => img.naturalWidth),
      ).toBeGreaterThan(0)
      const box = await visible(arrow)
      if (direction === 'north') expect(box.bottom).toBeLessThan(piece.y)
      if (direction === 'south')
        expect(box.top).toBeGreaterThan(piece.y + piece.height)
      if (direction === 'east')
        expect(box.left).toBeGreaterThan(piece.x + piece.width)
      if (direction === 'west') expect(box.right).toBeLessThan(piece.x)
    }

    await harbor.click()
    const popover = page.getByRole('dialog', { name: 'Porto Cinzento' })
    const art = (await popover
      .getByRole('group', { name: 'Porto Cinzento' })
      .boundingBox())!
    const heading = (await popover
      .getByRole('heading', { name: 'Porto Cinzento' })
      .boundingBox())!
    expect(art.x + art.width).toBeLessThanOrEqual(heading.x)
    const box = (await popover.boundingBox())!
    expect(box.width).toBeGreaterThan(box.height)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)

    const action = popover.getByRole('button', {
      name: 'Usar cofre',
      exact: true,
    })
    const help = popover.getByRole('button', { name: 'Ajuda: Usar cofre' })
    const outer = (await action.boundingBox())!
    const inner = (await help.boundingBox())!
    expect(inner.x).toBeGreaterThanOrEqual(outer.x)
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width)
    expect(inner.y).toBeGreaterThanOrEqual(outer.y)
    expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height)
    await help.click()
    await expect(page.getByRole('tooltip')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Cofre' })).toHaveCount(0)
    await expect(popover).toBeVisible()
  })
}

test('REQ-327: mapa acessível em janela estreita', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 600 })
  await page.goto('/grupo/party-os-teimosos')
  const camera = page.locator('.map-camera-viewport')
  await expect(camera).toBeVisible()
  await camera.scrollIntoViewIfNeeded()
  await expect(camera).toBeInViewport()
})

test('REQ-327: cursor e foco elevam a madeira sem deslocar setas', async ({
  page,
}) => {
  await page.goto('/grupo/party-os-teimosos')
  const tile = page.locator('[data-piece][data-destination]').first()
  await expect(tile).toBeVisible()
  const arrow = tile.locator('.zone-arrow').first()
  const before = await arrow.boundingBox()
  await tile.hover()
  await expect(tile).toHaveCSS('translate', '0px -5px')
  expect(await arrow.boundingBox()).toEqual(before)
  await page.mouse.move(0, 0)
  await expect(tile).toHaveCSS('translate', 'none')
  await tile.focus()
  await expect(tile).toHaveCSS('translate', '0px -5px')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(tile).toHaveCSS('translate', 'none')
  await expect(tile).toHaveCSS('transition-duration', '0s')
})

test('REQ-307: as setas não cruzam o selo nem o título, e ficam na frente das fichas', async ({
  page,
}) => {
  await page.goto('/grupo/fixture.party-with-5-helpers')
  const pieces = page
    .getByRole('region', { name: 'Mapa' })
    .locator('button[data-piece]')
  await expect(pieces).toHaveCount(4)
  await expect(page.locator('[data-token]')).toHaveCount(6)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const piece of await pieces.all()) {
    const title = (await piece.locator('[data-zone-title]').boundingBox())!
    const labels = await piece
      .locator('.zone-piece__go, .zone-piece__note')
      .or(page.locator('.zone-banner'))
      .all()
    for (const arrow of await piece.locator('img[data-direction]').all()) {
      const area = await visible(arrow)
      expect(
        area.bottom <= title.y ||
          area.top >= title.y + title.height ||
          area.right <= title.x ||
          area.left >= title.x + title.width,
      ).toBe(true)
      for (const label of labels) {
        const box = (await label.boundingBox())!
        const apart =
          area.bottom <= box.y + 1 ||
          area.top >= box.y + box.height - 1 ||
          area.right <= box.x ||
          area.left >= box.x + box.width
        expect(apart).toBe(true)
      }
      // A camada das setas fica acima das fichas: o ponto central é da seta.
      const covered = await arrow.evaluate((img) => {
        const layer = getComputedStyle(img.parentElement!)
        return layer.zIndex !== '1'
      })
      expect(covered).toBe(false)
    }
    for (const token of await piece.locator('[data-token]').all()) {
      const box = (await token.boundingBox())!
      expect(box.y + box.height).toBeLessThanOrEqual(title.y + 1)
    }
  }
})

test.describe('REQ-35: Movimentar (MSW)', () => {
  test('REQ-35: mover para Curva de Pedra e voltar à cidade', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const status = page.getByRole('status')
    /** A ficha (REQ-145) é modal: abre, confere a zona atual e fecha. */
    const expectZone = async (title: string) => {
      const lia = await openSheet(page, 'Lia')
      await expect(lia.getByText(`Zona atual: ${title}`)).toBeVisible()
      await page.keyboard.press('Escape')
    }
    const zone = (title: string) =>
      map.getByRole('button', { name: new RegExp(`^${title}`) })
    await expect(status).toHaveText('')

    await zone('Mina Velha').click()
    await expect(
      page.getByRole('button', {
        name: 'Movimentar para Mina Velha',
        exact: true,
      }),
    ).toHaveCount(0)
    // REQ-351: aberto para o centro, o popover pode cobrir a zona vizinha.
    await page.keyboard.press('Escape')

    await zone('Curva de Pedra').click()
    await page
      .getByRole('button', {
        name: 'Movimentar para Curva de Pedra',
        exact: true,
      })
      .click()
    await expect(status).toHaveText('Você está em Curva de Pedra.')
    await expectZone('Curva de Pedra')
    await expect(zone('Curva de Pedra')).toContainText('Lia está aqui')

    await zone('Porto Cinzento').click()
    await page
      .getByRole('button', {
        name: 'Movimentar para Porto Cinzento',
        exact: true,
      })
      .click()
    await expect(status).toHaveText('Você está em Porto Cinzento.')
    await expectZone('Porto Cinzento')
  })
})

test.describe('REQ-37: ações disponíveis (MSW)', () => {
  test('REQ-37: com 0 pontos não há "Movimentar" e aparece o aviso', async ({
    page,
  }) => {
    await page.goto('/grupo/party-sem-pontos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const turn = page.getByRole('region', { name: 'A vez' })
    await expect(page.getByRole('status')).toHaveText('')
    await expect(turn).toContainText('0 pontos de ação')
    await expect(
      turn.getByRole('button', { name: 'Encerrar a vez' }),
    ).toBeVisible()

    await map.getByRole('button', { name: /^Porto Cinzento/ }).click()
    const chosen = page.getByRole('dialog', { name: 'Porto Cinzento' })
    await expect(chosen).toContainText('Sem pontos de ação para Movimentar.')
    await expect(
      page.getByRole('button', { name: /^Movimentar para/ }),
    ).toHaveCount(0)
  })
})

test.describe('REQ-36/REQ-38: a vez e Encerrar a vez (MSW)', () => {
  test('REQ-38: encerrar a vez mostra a rodada 2', async ({ page }) => {
    await page.goto('/grupo/party-os-teimosos')
    const turn = page.getByRole('region', { name: 'A vez' })
    const status = page.getByRole('status')
    await expect(status).toHaveText('')
    await expect(turn).toContainText('Rodada 1')
    await expect(turn).not.toContainText('Vez de')
    await expect(turn).toContainText('3 pontos de ação')

    await turn.getByRole('button', { name: 'Encerrar a vez' }).click()
    await expect(status).toHaveText('Rodada 2: vez de Lia.')
    await expect(turn).toContainText('Rodada 2')
    await expect(turn).toContainText('3 pontos de ação')
  })
})

test('REQ-150: passar o mouse ou focar uma ação mostra a descrição; Esc fecha só o tooltip', async ({
  page,
}) => {
  await page.goto('/grupo/party-os-teimosos')
  await expect(page.getByRole('status')).toHaveText('')
  const here = await openHere(page)
  // REQ-307: no popover da zona, quem explica é o "?" do botão.
  const recover = here.getByRole('button', { name: 'Ajuda: Recuperar' })
  await recover.hover()
  await expect(page.getByRole('tooltip')).toHaveText(
    'Recupera vida e Vigor e deixa escolher entre comprar cartas, devolver a mão ou o descarte ao deck, ou não mexer nas cartas.',
  )
  await page.mouse.move(0, 0)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await recover.focus()
  await expect(recover).toHaveAccessibleDescription(
    'Recupera vida e Vigor e deixa escolher entre comprar cartas, devolver a mão ou o descarte ao deck, ou não mexer nas cartas.',
  )
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await expect(here).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(here).toHaveCount(0)
  const endTurn = page.getByRole('button', { name: 'Encerrar a vez' })
  await endTurn.hover()
  await expect(page.getByRole('tooltip')).toHaveText(
    'Passa a vez para o próximo jogador.',
  )
})

test.describe('REQ-41: Recuperar (MSW)', () => {
  for (const [label, option] of [
    ['Comprar cartas', 'drawToHand'],
    ['Mão no deck', 'shuffleHand'],
    ['Descarte no deck', 'shuffleDiscard'],
    ['Só recuperar', 'none'],
  ] as const) {
    test(`REQ-41 e REQ-360: "${label}" (${option}) mostra o Party devolvido`, async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const turn = page.getByRole('region', { name: 'A vez' })
      const status = page.getByRole('status')
      await expect(status).toHaveText('')
      await openHere(page)
      await page.getByRole('button', { name: 'Recuperar', exact: true }).click()
      await expect(
        page
          .getByRole('dialog', { name: 'Recuperar' })
          .getByRole('button', { name: label, exact: true }),
      ).toBeVisible()

      await page.getByRole('button', { name: label, exact: true }).click()
      await expect(status).toHaveText('Recuperou: vida 22/22, Vigor 10.')
      await expect(turn).toContainText('2 pontos de ação')
    })
  }
})

test('REQ-360: as quatro opções de Recuperar ficam em 2×2', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/grupo/party-os-teimosos')
  await openHere(page)
  await page.getByRole('button', { name: 'Recuperar', exact: true }).click()
  const cards = page
    .getByRole('group', { name: 'Recuperar' })
    .getByRole('button')
  await expect(cards).toHaveCount(4)
  const tops = await cards.evaluateAll((items) =>
    items.map((item) => (item as HTMLElement).offsetTop),
  )
  expect(tops[0]).toBe(tops[1])
  expect(tops[2]).toBe(tops[3])
  expect(tops[2]).toBeGreaterThan(tops[0])
})

test.describe('REQ-349: cartas entre a mão e as pilhas (MSW)', () => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`REQ-349: a mão volta ao deck (movimento: ${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto('/grupo/party-os-teimosos')
      await openHere(page)
      await page.getByRole('button', { name: 'Recuperar', exact: true }).click()
      // Conta as cartas que chegaram a voar, sem depender do instante.
      await page.evaluate(() => {
        const seen = new Set<Node>()
        new MutationObserver((records) => {
          for (const { addedNodes } of records)
            for (const node of addedNodes)
              if (node instanceof Element && node.matches('.hand-flight'))
                seen.add(node)
          document.documentElement.dataset.flights = String(seen.size)
        }).observe(document.body, { childList: true, subtree: true })
      })
      await page
        .getByRole('button', { name: 'Mão no deck', exact: true })
        .click()
      await expect(
        page.getByRole('button', { name: 'Encerrar a vez' }),
      ).toBeEnabled()
      await expect(page.locator('html')).toHaveAttribute(
        'data-flights',
        reducedMotion === 'reduce' ? '0' : '7',
      )
      await expect(page.locator('.hand-flight')).toHaveCount(0)
    })
  }
})

test.describe('REQ-42: Ajustar deck (MSW)', () => {
  test('REQ-42: salvar sem mudança fecha a seção; as recusas aparecem na seção', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    await openHere(page)
    const status = page.getByRole('status')
    await expect(status).toHaveText('')
    const adjust = page.getByRole('button', {
      name: 'Ajustar deck',
      exact: true,
    })
    const section = page.getByRole('region', { name: 'Ajustar deck' })
    const strength = section.getByRole('spinbutton', {
      name: 'Cópias na build de Força',
    })

    await adjust.click()
    await expect(section.getByRole('listitem')).toHaveCount(2)
    await expect(strength).toHaveValue('30')

    // Abaixo do mínimo (cenário do contrato).
    await strength.fill('29')
    await section.getByRole('button', { name: 'Salvar build' }).click()
    await expect(section).toContainText(
      'Esta ação não é permitida agora. A build ficou abaixo do mínimo de cartas.',
    )
    await expect(strength).toHaveValue('29')

    // Cópias além da build + pasta.
    await strength.fill('31')
    await section.getByRole('button', { name: 'Salvar build' }).click()
    await expect(section).toContainText(
      'Você não tem cópias suficientes de Força.',
    )

    // Campo inválido não envia.
    await strength.fill('')
    await section.getByRole('button', { name: 'Salvar build' }).click()
    await expect(strength).toHaveAccessibleDescription(
      'Use um número inteiro a partir de 0.',
    )

    // Sem mudança: 200.
    await strength.fill('30')
    await section.getByRole('button', { name: 'Salvar build' }).click()
    await expect(status).toHaveText('Build salva: 60 cartas.')
    await expect(section).toHaveCount(0)
    await openHere(page)
    await expect(adjust).toBeEnabled()
  })

  test('REQ-42 e REQ-359: "Voltar ao mapa" fecha a seção', async ({ page }) => {
    await page.goto('/grupo/party-os-teimosos')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ajustar deck', exact: true })
      .click()
    const section = page.getByRole('region', { name: 'Ajustar deck' })
    await page.getByRole('button', { name: 'Voltar ao mapa' }).click()
    await expect(section).toHaveCount(0)
    await expect(page.getByRole('status')).toHaveText('')
  })
})

test.describe('REQ-45: Preparar (MSW)', () => {
  test('REQ-45: equipar, recusas por motivo e guardar', async ({ page }) => {
    await page.goto('/grupo/party-com-equipamento')
    const lia = await openInventory(page)
    const status = page.getByRole('status')
    await expect(status).toHaveText('')
    await expect(lia.getByRole('button', { name: /^Equipar / })).toHaveText([
      'Equipar Lâmina do Crepúsculo',
      'Equipar Escudo de Carvalho',
      'Equipar Elmo de Ferro',
      'Equipar Varinha Arcana',
    ])

    // Recusas (cenários do contrato no MSW).
    await lia.getByRole('button', { name: 'Equipar Elmo de Ferro' }).click()
    await expect(status).toHaveText(
      'Esta ação não é permitida agora. Seu Pico não alcança o requisito de Elmo de Ferro.',
    )
    await lia.getByRole('button', { name: 'Equipar Varinha Arcana' }).click()
    await expect(status).toHaveText(
      'Esta ação não é permitida agora. Nenhuma das suas classes pode usar Varinha Arcana.',
    )
    await expect(weapon(page, 'Arma: vazio')).toBeVisible()

    await lia
      .getByRole('button', { name: 'Equipar Lâmina do Crepúsculo' })
      .click()
    await expect(status).toHaveText('Equipou Lâmina do Crepúsculo.')
    await expect(weapon(page, /^Arma: Lâmina do Crepúsculo/)).toBeVisible()

    await lia
      .getByRole('button', { name: 'Equipar Escudo de Carvalho' })
      .click()
    await expect(status).toHaveText(
      'Esta ação não é permitida agora. A arma em uso não deixa usar escudo.',
    )

    // REQ-309: "Guardar" no menu da carta em uso, com o modal fechado.
    await page
      .getByRole('dialog', { name: 'Inventário' })
      .getByRole('button', { name: 'Fechar' })
      .click()
    await weapon(page, /^Arma: Lâmina do Crepúsculo/).click()
    await page
      .getByRole('button', { name: 'Guardar Lâmina do Crepúsculo' })
      .click()
    await expect(status).toHaveText('Guardou Lâmina do Crepúsculo.')
    await expect(weapon(page, 'Arma: vazio')).toBeVisible()
  })
})

test.describe('REQ-50/REQ-51: cofre e Vasculhar (MSW)', () => {
  test('REQ-149: a ficha não mostra o cofre; REQ-50: cofre vazio na tela "Cofre"; REQ-51: sem scavenge não há "Vasculhar"', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const lia = await openSheet(page, 'Lia')
    await expect(lia.getByRole('heading', { name: /^Cofre/ })).toHaveCount(0)
    await expect(lia.getByText(/Ouro no cofre/)).toHaveCount(0)
    await page.keyboard.press('Escape')
    await openHere(page)
    await expect(
      page.getByRole('button', { name: 'Ajustar deck', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Vasculhar', exact: true }),
    ).toHaveCount(0)
    await page.getByRole('button', { name: 'Usar cofre', exact: true }).click()
    const modal = page.getByRole('dialog', { name: 'Cofre' })
    await expect(
      modal.getByRole('heading', { name: 'Cofre (0 de 30 slots)' }),
    ).toBeVisible()
    await expect(modal.getByText('Cofre vazio.')).toBeVisible()
    await expect(
      modal.getByText('Ouro no cofre 0 (capacidade 2000)'),
    ).toBeVisible()
    await expect(
      modal.getByRole('heading', {
        name: 'Decks guardados (até 10 slots de deck, contando a build em uso)',
      }),
    ).toBeVisible()
    await expect(modal.getByText('Nenhum deck guardado.')).toBeVisible()
    await expect(
      modal.getByRole('region', { name: 'Usar cofre' }),
    ).toBeVisible()
    await modal.getByRole('button', { name: 'Voltar ao mapa' }).click()
    await expect(modal).toHaveCount(0)
  })

  test('REQ-51: vasculhar o Peixe Prateado com a vara de pesca', async ({
    page,
  }) => {
    await page.goto('/grupo/party-com-vara')
    await openHere(page)
    const turn = page.getByRole('region', { name: 'A vez' })
    await page.getByRole('button', { name: 'Vasculhar', exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Vasculhar' })
      .getByRole('button', { name: 'Vasculhar Peixe Prateado', exact: true })
      .click()
    // T-404: a carta aparece na mesa e some sozinha.
    const found = page.locator('.found-card')
    await expect(found).toHaveText(/Você achou Peixe Prateado\.$/)
    await expect(found).toHaveCount(0)
    await expect(turn).toContainText('2 pontos de ação')
    await openInventory(page)
    await expect(
      page
        .getByRole('dialog', { name: 'Inventário' })
        .getByRole('list', { name: /^Inventário/ })
        .getByRole('listitem'),
    ).toHaveText(['1× Vara de Pesca', '1× Peixe Prateado'])
  })

  test('T-426: no detalhe do material o fundo gira e cobre a arte; parado com movimento reduzido', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/grupo/party-com-vara')
    await openHere(page)
    await page.getByRole('button', { name: 'Vasculhar', exact: true }).click()
    await page
      .getByRole('dialog', { name: 'Vasculhar' })
      .getByRole('button', { name: 'Vasculhar Peixe Prateado', exact: true })
      .click()
    await openInventory(page)
    await page
      .getByRole('dialog', { name: 'Inventário' })
      .getByRole('listitem')
      .filter({ hasText: 'Peixe Prateado' })
      .click({ button: 'right' })
    const detail = page.getByRole('dialog', { name: 'Detalhe: Peixe Prateado' })
    const background = detail.locator('.ma-item-background')
    await expect(background).toHaveCSS('animation-duration', '60s')
    // Quadrado com lado maior que a diagonal da área: nenhum canto aparece.
    const [side, diagonal] = await background.evaluate((el: HTMLElement) => {
      const area = el.parentElement!
      return [el.offsetWidth, Math.hypot(area.offsetWidth, area.offsetHeight)]
    })
    expect(side).toBeGreaterThanOrEqual(diagonal)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(background).toHaveCSS('animation-name', 'none')
  })
})

test.describe('REQ-52: Usar cofre (MSW)', () => {
  test('REQ-52: confirmar um lote e, com o cofre devolvido, ver a recusa do take de 5', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    await openHere(page)
    const turn = page.getByRole('region', { name: 'A vez' })
    await page.getByRole('button', { name: 'Usar cofre', exact: true }).click()
    const vault = page.getByRole('region', { name: 'Usar cofre' })
    await expect(vault).toContainText('Nenhuma operação.')

    const gold = vault.getByRole('group', { name: 'Ouro' })
    await gold
      .getByRole('spinbutton', { name: 'Quantidade de ouro' })
      .fill('60')
    await gold.getByRole('button', { name: 'Guardar ouro' }).click()
    await expect(
      vault.getByRole('list', { name: 'Operações' }).getByRole('listitem'),
    ).toContainText(['1. Guardar 60 de ouro'])
    await vault
      .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
      .click()
    await expect(page.getByRole('status')).toHaveText(
      'Cofre: 1 operação feita.',
    )
    await expect(vault).toHaveCount(0)
    await expect(turn).toContainText('2 pontos de ação')

    await openHere(page)
    await page.getByRole('button', { name: 'Usar cofre', exact: true }).click()
    await gold
      .getByRole('spinbutton', { name: 'Quantidade de ouro' })
      .fill('10')
    await gold.getByRole('button', { name: 'Retirar ouro' }).click()
    const take = vault.getByRole('group', { name: 'Retirar do cofre' })
    await take
      .getByRole('combobox', { name: 'Carta' })
      .selectOption({ label: 'Poção de Cura' })
    await take.getByRole('spinbutton', { name: 'Quantidade' }).fill('5')
    await take.getByRole('button', { name: 'Acrescentar' }).click()
    await vault
      .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
      .click()
    await expect(vault).toContainText(
      'Esta ação não é permitida agora. Não há essa quantidade de Poção de Cura no cofre.',
    )
    const items = vault
      .getByRole('list', { name: 'Operações' })
      .getByRole('listitem')
    await expect(items.nth(0)).not.toContainText('Recusada')
    await expect(items.nth(1)).toContainText('2. Retirar 5× Poção de Cura')
    await expect(items.nth(1)).toContainText('Recusada')
  })
})

test.describe('REQ-73 e REQ-74: Ir ao Mercado (MSW)', () => {
  test('REQ-74: montar um lote, confirmar e ver o resultado; lote de 2 expansões do cofre é recusado', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Mercado', exact: true })
      .click()
    const market = page.getByRole('region', { name: 'Mercado' })
    await expect(market).toContainText('Fator do mercado 115%')
    await expect(market).toContainText('Nenhuma operação.')

    const operations = market.getByRole('list', { name: 'Operações' })
    await market.getByRole('tab', { name: 'Serviços' }).click()
    const service = market
      .getByRole('list', { name: 'Serviços' })
      .getByRole('button', { name: 'Comprar Expansão do cofre' })
    await service.click()
    await service.click()
    await expect(operations.getByRole('listitem')).toContainText([
      '1. Comprar Expansão do cofre',
      '2. Comprar Expansão do cofre',
    ])
    await market
      .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
      .click()
    await expect(market).toContainText('Não há ouro suficiente na bolsa.')
    await expect(operations.getByRole('listitem').nth(1)).toContainText(
      'Recusada',
    )

    await operations
      .getByRole('listitem')
      .nth(1)
      .getByRole('button', { name: 'Remover' })
      .click()
    await operations
      .getByRole('listitem')
      .first()
      .getByRole('button', { name: 'Remover' })
      .click()
    await market.getByRole('tab', { name: 'Estoque' }).click()
    const stock = market.getByRole('list', { name: 'Estoque' })
    await stock
      .getByRole('listitem')
      .filter({ hasText: 'Flechas' })
      .getByRole('button', { name: 'Acrescentar' })
      .click()
    await market
      .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
      .click()
    await expect(page.getByRole('status').first()).toHaveText(
      'Mercado: 1 operação feita.',
    )
    await expect(market).toHaveCount(0)
    await expect(
      page.getByRole('list', { name: 'Resultado do mercado' }),
    ).toHaveText('Comprou 20× Flechas por 8 de ouro')
  })
})

test.describe('REQ-75: abrir booster (MSW)', () => {
  test('REQ-75: "Abrir Booster de Teste" no Preparar mostra o status e as 8 cartas com destino', async ({
    page,
  }) => {
    await page.goto('/grupo/party-com-booster')
    await openInventory(page)
    await page.getByRole('button', { name: 'Abrir Booster de Teste' }).click()
    await expect(page.getByRole('status').first()).toHaveText(
      'Abriu Booster de Teste.',
    )
    const list = page.getByRole('list', {
      name: 'Cartas do booster Booster de Teste',
    })
    await expect(list.getByRole('listitem')).toHaveCount(8)
    // REQ-182: a face da carta de atributo segue a linha de texto no item.
    await expect(
      list.getByRole('listitem').first().locator(':scope > :first-child'),
    ).toHaveText('Força → pasta de TCG')
    await expect(
      page.getByRole('button', { name: 'Abrir Booster de Teste' }),
    ).toHaveCount(0)
  })
})

test.describe('REQ-79: estado do equipamento e venda por cópia (MSW)', () => {
  test('REQ-79: a espada guardada mostra o estado no inventário e é vendida por cópia no Mercado', async ({
    page,
  }) => {
    await page.goto('/grupo/party-ferreiro')
    await openInventory(page)
    // REQ-309: "Guardar" no menu da carta em uso, com o modal fechado.
    await page
      .getByRole('dialog', { name: 'Inventário' })
      .getByRole('button', { name: 'Fechar' })
      .click()
    await weapon(page, /^Arma: Espada Curta/).click()
    await page.getByRole('button', { name: 'Guardar Espada Curta' }).click()
    await openInventory(page)
    await expect(
      page.getByRole('list', { name: /^Inventário/ }).getByRole('listitem'),
    ).toContainText([
      '1× Projeto',
      '1× Espada Curta +3, Reparado ×1, encantamentos: Fio de Brasa',
    ])
    await page
      .getByRole('dialog', { name: 'Inventário' })
      .getByRole('button', { name: 'Fechar' })
      .click()
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Mercado', exact: true })
      .click()
    const market = page.getByRole('region', { name: 'Mercado' })
    await market.getByRole('tab', { name: 'Vender' }).click()
    const offer = market
      .getByRole('list', { name: 'Vender' })
      .getByRole('listitem')
      .filter({ hasText: 'Espada Curta +3, Reparado ×1' })
    await expect(offer.getByRole('spinbutton')).toHaveCount(0)
    await offer.getByRole('button', { name: 'Acrescentar' }).click()
    await expect(
      market.getByRole('list', { name: 'Operações' }).getByRole('listitem'),
    ).toContainText([
      '1. Vender 1× Espada Curta +3, Reparado ×1, encantamentos: Fio de Brasa',
    ])
    await expect(market).toContainText(
      'Total previsto: 0 de ouro a pagar, 3 de ouro a receber',
    )
  })
})

test.describe('REQ-80, REQ-81: Ir ao Ferreiro e Oficina (MSW)', () => {
  test('REQ-278 oferece habilidade com tooltip e custo da projeção', async ({
    page,
  }) => {
    await page.goto('/grupo/party-ferreiro')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro', exact: true })
    const add = smithy.getByRole('button', {
      name: 'Encantar Espada Curta com Corte Flamejante',
    })
    const row = smithy.getByText(/Corte Flamejante —/)
    await expect(row).toContainText('100 de ouro')
    await row.getByText('Habilidade', { exact: true }).hover()
    await expect(page.getByRole('tooltip')).toContainText('Ação especial')
    await add.click()
    await expect(smithy.getByRole('list', { name: 'Operações' })).toContainText(
      'Corte Flamejante',
    )
  })
  test('REQ-80, REQ-81 e REQ-118: mostra falha e quebra na forja com movimento reduzido', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/grupo/party-ferreiro')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro', exact: true })
    await expect(smithy).toContainText(
      'Gasta todos os pontos de ação restantes (3).',
    )
    await smithy.getByRole('button', { name: 'Refinar Espada Curta' }).click()
    await smithy.getByRole('button', { name: 'Refinar Espada Curta' }).click()
    await smithy
      .getByRole('button', { name: 'Encantar Espada Curta com Fio de Brasa' })
      .click()
    await expect(
      smithy.getByRole('list', { name: 'Operações' }).getByRole('listitem'),
    ).toContainText([
      '1. Refinar Espada Curta para +1',
      '2. Refinar Espada Curta para +2',
      '3. Encantar Espada Curta com Fio de Brasa',
    ])
    await expect(smithy).toContainText('Total previsto: 80 de ouro')
    await smithy
      .getByRole('button', { name: 'Confirmar (todos os pontos de ação)' })
      .click()
    await expect(smithy).toHaveCount(0)
    await expect(page.getByRole('status').first()).toContainText(
      'Ferreiro: 3 operações, 3 pontos de ação gastos.',
    )
    const result = page.getByRole('region', { name: 'Resultado do ferreiro' })
    await expect(result).toHaveCSS('animation-name', 'none')
    await expect(result.getByRole('list')).toContainText(
      'Falhou ao refinar Espada Curta para +4: 40 de ouro perdidos, D20 14 contra 21. Espada Curta quebrou.',
    )
  })

  test('REQ-265: Realinhar escolhe o novo principal, entra no lote e é confirmado', async ({
    page,
  }) => {
    await page.goto('/grupo/party-realinhar')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro', exact: true })
    await expect(smithy.getByLabel('Novo principal').first()).toContainText(
      'Precisão',
    )
    await smithy
      .getByRole('button', { name: 'Realinhar Lâmina do Crepúsculo' })
      .first()
      .click()
    await expect(
      smithy.getByRole('list', { name: 'Operações' }).getByRole('listitem'),
    ).toContainText([
      '1. Realinhar Lâmina do Crepúsculo: novo principal Precisão',
    ])
    await expect(smithy).toContainText('Total previsto: 50 de ouro')
    await smithy
      .getByRole('button', { name: 'Confirmar (todos os pontos de ação)' })
      .click()
    await expect(smithy).toHaveCount(0)
    await expect(
      page.getByRole('list', { name: 'Resultado do ferreiro' }),
    ).toContainText(
      'Realinhou Lâmina do Crepúsculo: novo principal Precisão por 50 de ouro, Automático.',
    )
  })

  test('REQ-266: Realinhar após quebra no refino aparece como Ignorada', async ({
    page,
  }) => {
    await page.goto('/grupo/party-realinhar-quebra')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro', exact: true })
    await smithy
      .getByRole('button', { name: 'Refinar Lâmina do Crepúsculo' })
      .first()
      .click()
    await smithy
      .getByRole('button', { name: 'Realinhar Lâmina do Crepúsculo' })
      .first()
      .click()
    await smithy
      .getByRole('button', { name: 'Confirmar (todos os pontos de ação)' })
      .click()
    await expect(
      page.getByRole('list', { name: 'Resultado do ferreiro' }),
    ).toContainText(
      'Realinhar Lâmina do Crepúsculo para Precisão: Ignorada (a operação anterior falhou), 0 de ouro.',
    )
  })

  test('REQ-81: recusa com operationIndex marca a operação na seção', async ({
    page,
  }) => {
    await page.goto('/grupo/party-ferreiro')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro' })
    await smithy.getByRole('button', { name: 'Refinar Espada Curta' }).click()
    await smithy
      .getByRole('button', { name: 'Confirmar (todos os pontos de ação)' })
      .click()
    await expect(smithy.getByText('Recusada')).toBeVisible()
    await expect(smithy).toContainText(
      'Esta ação não é permitida agora. Espada Curta está quebrado: conserte antes.',
    )
  })

  test('REQ-81/REQ-88: criar mostra onde o equipamento entrou', async ({
    page,
  }) => {
    await page.goto('/grupo/party-ferreiro')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Ir ao Ferreiro', exact: true })
      .click()
    const smithy = page.getByRole('region', { name: 'Ferreiro' })
    await smithy.getByRole('button', { name: 'Criar Espada Curta' }).click()
    await smithy
      .getByRole('button', { name: 'Confirmar (todos os pontos de ação)' })
      .click()
    await expect(
      page.getByRole('list', { name: 'Resultado do ferreiro' }),
    ).toContainText('Criou Espada Curta por 15 de ouro; foi para o inventário.')
  })

  test('REQ-80: com Artífice ativo, a Oficina gasta 1 ponto de ação', async ({
    page,
  }) => {
    await page.goto('/grupo/party-artifice')
    await openHere(page)
    await page
      .getByRole('button', { name: 'Oficina do Artífice', exact: true })
      .click()
    const workshop = page.getByRole('region', { name: 'Oficina do Artífice' })
    await expect(workshop).toContainText('Gasta 1 ponto de ação.')
    await workshop.getByRole('button', { name: 'Refinar Espada Curta' }).click()
    await workshop
      .getByRole('button', { name: 'Confirmar (1 ponto de ação)' })
      .click()
    await expect(page.getByRole('status').first()).toContainText(
      'Oficina do Artífice: 1 operação, 1 ponto de ação gasto.',
    )
  })
})

test.describe('REQ-294 e REQ-295: peças legíveis e onde estou (MSW)', () => {
  test('peça de tamanho fixo, título inteiro, selo e câmera centrada ao abrir', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const here = map.locator('[aria-current="location"]')
    await expect(here).toContainText('Você está aqui')
    await expect(map.locator('.zone-banner')).toHaveCount(1)

    // REQ-294: peças quadradas de tamanho igual, com o título visível na base.
    const pieces = map.locator('[data-piece]')
    const sizes = await pieces.evaluateAll((els) =>
      els.map((el) => [
        (el as HTMLElement).offsetWidth,
        (el as HTMLElement).offsetHeight,
      ]),
    )
    expect(sizes.length).toBeGreaterThan(1)
    for (const [w, h] of sizes) {
      expect(w).toBe(sizes[0][0])
      expect(h).toBe(w)
    }
    const rem = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    )
    expect(sizes[0][0]).toBeCloseTo(11 * rem, 0)
    await expect(here.locator('[data-zone-title]')).toBeVisible()

    // REQ-295: a câmera abre com a zona do host no centro da área livre, sem clicar em nada.
    const view = await map.locator('[data-camera-free]').boundingBox()
    const box = await here.boundingBox()
    if (view === null || box === null) throw new Error('sem caixa')
    expect(box.x + box.width / 2).toBeCloseTo(view.x + view.width / 2, -1)
    expect(box.y + box.height / 2).toBeCloseTo(view.y + view.height / 2, -1)
  })
})

test.describe('REQ-140: câmera do mapa (MSW)', () => {
  test('REQ-140: roda, arrasto sem clique, botões e teclado', async ({
    page,
  }) => {
    await page.goto('/grupo/party-os-teimosos')
    const map = page.getByRole('region', { name: 'Mapa' })
    const camera = map.getByRole('group', { name: 'Câmera do mapa' })
    const harbor = map.getByRole('button', { name: /^Porto Cinzento/ })
    await expect(map.getByText('100%', { exact: true })).toBeVisible()

    // Arrasto de mais de 5 px a partir de uma zona não a escolhe.
    const before = await harbor.boundingBox()
    if (before === null) throw new Error('zona sem caixa')
    await page.mouse.move(before.x + 10, before.y + 10)
    await page.mouse.down()
    await page.mouse.move(before.x + 40, before.y + 30, { steps: 4 })
    await page.mouse.up()
    await expect(harbor).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const after = await harbor.boundingBox()
    expect(after?.x).toBeCloseTo(before.x + 30, 0)

    // Roda: zoom em torno do ponteiro, sem rolar a página.
    const scrollBefore = await page.evaluate(() => window.scrollY)
    const box = await camera.boundingBox()
    if (box === null) throw new Error('câmera sem caixa')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, -100)
    await expect(map.getByText('110%', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)

    // Botões e limites.
    const zoomIn = map.getByRole('button', { name: 'Aproximar' })
    for (let i = 0; i < 9; i++) await zoomIn.click()
    await expect(map.getByText('200%', { exact: true })).toBeVisible()
    await expect(zoomIn).toBeDisabled()
    await map.getByRole('button', { name: 'Afastar' }).click()
    await expect(map.getByText('190%', { exact: true })).toBeVisible()

    // "Centralizar em mim" leva a zona do host ao centro da área livre.
    await map.getByRole('button', { name: 'Centralizar em mim' }).click()
    const view = await map.locator('[data-camera-free]').boundingBox()
    const here = await map.locator('[aria-current="location"]').boundingBox()
    if (view === null || here === null) throw new Error('sem caixa')
    expect(here.x + here.width / 2).toBeCloseTo(view.x + view.width / 2, -1)

    // Teclado com o foco no mapa.
    await camera.focus()
    await page.keyboard.press('-')
    await expect(map.getByText('180%', { exact: true })).toBeVisible()
    await page.keyboard.press('+')
    await expect(map.getByText('190%', { exact: true })).toBeVisible()
    const beforeKey = here.x
    await page.keyboard.press('ArrowRight')
    const moved = await map.locator('[aria-current="location"]').boundingBox()
    expect(moved?.x).toBeLessThan(beforeKey)

    // Clique simples ainda abre o popover.
    await page.getByRole('button', { name: 'Centralizar em mim' }).click()
    await map.locator('[aria-current="location"]').click()
    await expect(
      page.getByRole('dialog', { name: 'Porto Cinzento' }),
    ).toBeVisible()
  })
})

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 2560, height: 1440 },
]) {
  test.describe(`REQ-298: navegação e espaço do mapa (MSW) ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('arrastar sobre títulos e vãos move o mapa sem selecionar nada', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const map = page.getByRole('region', { name: 'Mapa' })
      const camera = map.getByRole('group', { name: 'Câmera do mapa' })
      const here = map.locator('[aria-current="location"]')
      const title = here.locator('[data-zone-title]')
      const selected = () =>
        page.evaluate(() => window.getSelection()?.toString() ?? '')
      const view = (await camera.boundingBox())!

      // Do título de uma peça e de um canto vazio até fora do mapa.
      for (const from of [
        (await title.boundingBox())!,
        { x: view.x + 5, y: view.y + 5, width: 2, height: 2 },
      ]) {
        const before = (await here.boundingBox())!
        await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
        await page.mouse.down()
        // Deslocamento fixo: o canto do mapa pode estar junto da borda da tela.
        await page.mouse.move(
          from.x + from.width / 2 + 160,
          from.y + from.height / 2 + 90,
          { steps: 8 },
        )
        await page.mouse.up()
        expect(await selected()).toBe('')
        expect((await here.boundingBox())!.x).not.toBeCloseTo(before.x, 0)
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await map.getByRole('button', { name: 'Centralizar em mim' }).click()
      }

      // Fora do mapa a seleção de texto continua valendo.
      await page.getByRole('heading', { level: 1 }).dblclick()
      expect(await selected()).toContain('Teimosos')
    })

    test('REQ-359: a ação cobre a tela e o mapa volta como estava ao fechar', async ({
      page,
    }) => {
      await page.goto('/grupo/party-os-teimosos')
      const map = page.getByRole('region', { name: 'Mapa' })
      const here = map.locator('[aria-current="location"]')
      const width = async () => (await map.boundingBox())!.width
      await expect(here).toBeVisible()
      const full = await width()

      await map.getByRole('button', { name: 'Aproximar' }).click()
      // REQ-327: o foco eleva a madeira, mas as setas ficam na grade.
      const fixed = here.locator('.zone-piece__arrows')
      const before = (await fixed.boundingBox())!

      for (const [open, panel] of [
        ['Ajustar deck', 'Ajustar deck'],
        ['Ir ao Mercado', 'Mercado'],
        ['Ir ao Ferreiro', 'Ferreiro'],
      ]) {
        await here.click()
        await page
          .getByRole('dialog')
          .getByRole('button', { name: open, exact: true })
          .click()
        const region = page.getByRole('region', { name: panel, exact: true })
        await expect(region).toBeVisible()
        const screen = page.locator('.zone-screen')
        const view = page.viewportSize()!
        await expect
          .poll(async () => (await screen.boundingBox())!.width)
          .toBeCloseTo(view.width, 0)
        expect((await screen.boundingBox())!.height).toBeCloseTo(view.height, 0)
        await page.getByRole('button', { name: 'Voltar ao mapa' }).click()
        await expect.poll(width).toBeCloseTo(full, 0)
        await expect(map.getByText('110%', { exact: true })).toBeVisible()
        const after = (await fixed.boundingBox())!
        expect(after.x).toBeCloseTo(before.x, 0)
        expect(after.y).toBeCloseTo(before.y, 0)
      }
    })
  })
}

test('REQ-318 e REQ-319: avisa o tempo com a partida aberta e o mostra na conclusão', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.endsWith('/play-time'))
      sent.push((request.postDataJSON() as { state: string }).state)
    if (path.endsWith('/dimension-completion/acknowledge'))
      sent.push('acknowledge')
  })

  await page.goto('/grupo/party-dimensao-concluida')
  const dialog = page.getByRole('dialog', { name: /^Dimensão concluída:/ })
  await expect(dialog).toContainText('Tempo na dimensão: menos de 1 min')
  expect(sent).toEqual([])
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  await expect.poll(() => [...sent].sort()).toEqual(['acknowledge', 'active'])

  sent.length = 0
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: 'Regras', exact: true }).click()
  await expect.poll(() => sent).toEqual(['paused'])
})

for (const [width, height] of [
  [360, 600],
  [1280, 720],
]) {
  test(`REQ-326: Membros e pontos de ação separados em ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/grupo/party-os-teimosos')
    const members = page.locator('.turn-drum')
    const points = page.locator('.hud-clock__points')
    await expect(points).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const m = (await members.boundingBox())!
    const p = (await points.boundingBox())!
    expect(
      m.x + m.width <= p.x || m.y + m.height <= p.y || p.y + p.height <= m.y,
    ).toBe(true)
    await expect(members).toBeInViewport({ ratio: 1 })
    await expect(points).toBeInViewport({ ratio: 1 })
    if (width === 1280) {
      expect(m.y).toBeLessThan(p.y + p.height)
    }
  })
}

test('REQ-326: painel, dicas e movimento reduzido', async ({ page }) => {
  await page.goto('/grupo/party-os-teimosos')
  for (const reduced of [false, true]) {
    await page.emulateMedia({
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    await page.setViewportSize(
      reduced ? { width: 360, height: 600 } : { width: 1280, height: 720 },
    )
    const panel = await openObjectives(page)
    await expect(panel).toHaveCSS(
      'animation-name',
      reduced ? 'none' : 'objectives-in',
    )
    await expect(panel).not.toHaveCSS('font-family', /monospace/)
    const term = panel.locator('.objectives__term').first()
    // REQ-343: a dica flutua, e o painel não muda de altura.
    const hint = page.getByRole('tooltip')
    // Sem a escala da entrada: só o tamanho do painel.
    const height = await panel.evaluate((el: HTMLElement) => el.offsetHeight)
    await term.hover()
    await expect(hint).toBeVisible()
    expect(await panel.evaluate((el: HTMLElement) => el.offsetHeight)).toBe(
      height,
    )
    await page.mouse.move(0, 0)
    await expect(hint).toHaveCount(0)
    await term.focus()
    await expect(hint).toBeVisible()
    await expect(panel).not.toContainText('Mina Velha')
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    )
    await panel.screenshot({
      path: reduced ? 'test-results/narrow.png' : 'test-results/desktop.png',
    })
    // O primeiro Esc fecha só a dica; o seguinte, o painel.
    await page.keyboard.press('Escape')
    await expect(hint).toHaveCount(0)
    await expect(panel).toBeVisible()
    const exit = await panel.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
      return new Promise<string>((resolve) =>
        queueMicrotask(() =>
          resolve(el.isConnected ? getComputedStyle(el).animationName : 'none'),
        ),
      )
    })
    expect(exit).toBe(reduced ? 'none' : 'objectives-out')
    await expect(page.locator('.objectives-panel')).toHaveCount(0)
  }
})
