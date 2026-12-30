import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import App from '../../App'
import { classesFixture } from '../../mocks/classFixtures'
import { internalErrorFixture } from '../../mocks/fixtures'
import { handlers } from '../../mocks/handlers'
import {
  dimensionInvalidFixture,
  partyCreatedFixture,
  partyInvalidFieldsFixture,
} from '../../mocks/partyFixtures'

const server = setupServer(...handlers)

beforeAll(async () => {
  // O jsdom troca `FormData`/`File` por versões que o `fetch` do Node não
  // serializa; o Node entrega as dele pelo `Response` (como em editorAssets).
  const received = await new Response(new URLSearchParams()).formData()
  vi.stubGlobal('FormData', received.constructor)
  // Sem `@types/node` no projeto: o módulo entra por nome em variável.
  const bufferModule = 'node:buffer'
  const { File: NodeFile } = (await import(
    /* @vite-ignore */ bufferModule
  )) as { File: typeof File }
  vi.stubGlobal('File', NodeFile)
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

let queryClient: QueryClient

beforeEach(() => {
  localStorage.clear()
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})

/** Sonda do destino (a tela do grupo é da T-19). */
function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname}</p>
}

function renderNewGame(): void {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/novo']}>
        <App />
        <Routes>
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const nameField = () => screen.getByRole('textbox', { name: 'Nome do grupo' })
const characterField = () =>
  screen.getByRole('textbox', { name: 'Nome do personagem' })
const createButton = () => screen.getByRole('button', { name: 'Criar grupo' })
const nextButton = () => screen.getByRole('button', { name: 'Próximo' })
const backButton = () => screen.getByRole('button', { name: 'Voltar' })
const status = () => screen.getByRole('status')
const classGroup = () => screen.getByRole('radiogroup', { name: 'Classe' })
const stepButton = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Etapas' })).getByRole(
    'button',
    { name },
  )

function fill(name: string, characterName: string): void {
  fireEvent.change(nameField(), { target: { value: name } })
  fireEvent.change(characterField(), { target: { value: characterName } })
}

function invalid(fields: { field: string | null; reason: string }[]) {
  return HttpResponse.json(
    {
      error: {
        code: 'PARTY_INVALID',
        message: 'Dados do grupo inválidos.',
        details: { fields },
      },
    },
    { status: 400 },
  )
}

async function pickClass(name: RegExp | string) {
  const radio = await within(classGroup()).findByRole('radio', { name })
  fireEvent.click(radio)
  return radio
}

/** Identidade preenchida → etapa Classe. */
async function goToClass(name = 'Os Teimosos', character = 'Lia') {
  renderNewGame()
  fill(name, character)
  fireEvent.click(nextButton())
  await screen.findByRole('radiogroup', { name: 'Classe' })
}

/** Até a etapa Build com a classe escolhida. */
async function goToBuild(
  cls: RegExp | string = /^Guerreiro/,
  name = 'Os Teimosos',
  character = 'Lia',
) {
  await goToClass(name, character)
  await pickClass(cls)
  fireEvent.click(nextButton())
  await screen.findByText(/Cartas no deck:/)
}

async function submitParty() {
  await waitFor(() => expect(createButton()).toBeEnabled())
  fireEvent.click(createButton())
}

/** Do começo ao envio, com a classe escolhida. */
async function createFlow(
  name: string,
  character: string,
  cls: RegExp | string = /^Guerreiro/,
) {
  await goToBuild(cls, name, character)
  await submitParty()
}

describe('REQ-212: novo jogo em etapas', () => {
  it('REQ-212: três etapas (Identidade, Classe, Build) num indicador; começa em Identidade', () => {
    renderNewGame()
    const steps = within(screen.getByRole('navigation', { name: 'Etapas' }))
    expect(steps.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Identidade',
      'Classe',
      'Build',
    ])
    expect(stepButton('Identidade')).toHaveAttribute('aria-current', 'step')
    expect(nameField()).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Classe' })).toBeNull()
  })

  it('REQ-212: Identidade pede o nome do grupo, o do personagem e o avatar; "Voltar" leva a /jogar/campanha', () => {
    renderNewGame()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Novo jogo' }),
    ).toBeInTheDocument()
    expect(nameField()).toBeInTheDocument()
    expect(characterField()).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Escolher avatar' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute(
      'href',
      '/jogar/campanha',
    )
  })

  it('REQ-212: Próximo e Voltar andam entre as etapas; clicar na etapa vai até ela', async () => {
    await goToClass()
    expect(stepButton('Classe')).toHaveAttribute('aria-current', 'step')
    fireEvent.click(backButton())
    expect(nameField()).toHaveValue('Os Teimosos')
    expect(stepButton('Identidade')).toHaveAttribute('aria-current', 'step')
    fireEvent.click(stepButton('Classe'))
    expect(classGroup()).toBeInTheDocument()
  })

  it('REQ-212: sem classe escolhida não se avança para a Build, nem pelo indicador', async () => {
    await goToClass()
    expect(nextButton()).toBeDisabled()
    fireEvent.click(stepButton('Build'))
    expect(classGroup()).toBeInTheDocument()
    expect(screen.queryByText(/Cartas no deck:/)).toBeNull()
    await pickClass(/^Guerreiro/)
    expect(nextButton()).toBeEnabled()
    fireEvent.click(stepButton('Build'))
    expect(await screen.findByText(/Cartas no deck:/)).toBeInTheDocument()
  })

  it('REQ-212: Próximo só avança a etapa: não envia o formulário, nem com a conferência da build já em cache', async () => {
    let posts = 0
    server.use(
      http.post('*/parties', () => {
        posts += 1
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    await goToBuild()
    await waitFor(() => expect(createButton()).toBeEnabled())
    fireEvent.click(backButton())
    await screen.findByRole('radiogroup', { name: 'Classe' })
    fireEvent.click(nextButton())
    await screen.findByText(/Cartas no deck:/)
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(posts).toBe(0)
    expect(screen.getByTestId('location')).toHaveTextContent('/novo')
  })

  it('REQ-212: com erro na etapa atual não se avança; editar o campo libera', async () => {
    server.use(
      http.post('*/parties', () =>
        HttpResponse.json(partyInvalidFieldsFixture, { status: 400 }),
      ),
    )
    await createFlow('   ', 'Um nome com mais de vinte e quatro letras')
    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription(
        'Informe o nome do grupo.',
      ),
    )
    expect(nextButton()).toBeDisabled()
    fireEvent.click(stepButton('Build'))
    expect(nameField()).toBeInTheDocument()
    fireEvent.change(nameField(), { target: { value: 'Os Teimosos' } })
    expect(nameField()).not.toHaveAccessibleDescription()
    expect(nextButton()).toBeEnabled()
  })

  it('REQ-212: o avatar é o círculo que abre a galeria (avatares do autor e os enviados) num modal', async () => {
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    const dialog = await screen.findByRole('dialog')
    const group = await within(dialog).findByRole('radiogroup', {
      name: 'Escolher um avatar',
    })
    expect(
      within(group)
        .getAllByRole('radio')
        .map((r) => r.closest('label')?.textContent),
    ).toEqual(['Avatar A', 'Avatar B'])
    expect(
      within(dialog).getByRole('button', { name: 'Escolher arquivo' }),
    ).toBeInTheDocument()
  })

  it('REQ-284: o modal "Avatar" tem as seções "Escolher um avatar" e "Enviar do computador", com os formatos aceitos', async () => {
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Avatar' })
    await within(dialog).findByRole('radiogroup')
    const headings = within(dialog)
      .getAllByRole('heading')
      .map((h) => h.textContent)
    expect(headings).toContain('Escolher um avatar')
    expect(headings).toContain('Enviar do computador')
    const upload = within(dialog)
      .getByRole('heading', { name: 'Enviar do computador' })
      .closest('section')
    expect(upload).not.toBeNull()
    expect(upload).toHaveTextContent('PNG, JPEG ou WebP')
    expect(
      within(upload as HTMLElement).getByRole('button', {
        name: 'Escolher arquivo',
      }),
    ).toBeInTheDocument()
  })

  it('REQ-284: cada retrato da grade é redondo, com o nome abaixo, e o escolhido fica marcado', async () => {
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    const group = await screen.findByRole('radiogroup', {
      name: 'Escolher um avatar',
    })
    const labels = within(group)
      .getAllByRole('radio')
      .map((r) => r.closest('label') as HTMLElement)
    expect(labels.map((l) => l.textContent)).toEqual(['Avatar A', 'Avatar B'])
    for (const label of labels) {
      expect(label.querySelector('.new-game__portrait')).not.toBeNull()
    }
    fireEvent.click(within(group).getByRole('radio', { name: 'Avatar B' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    expect(await screen.findByRole('radio', { name: 'Avatar B' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Avatar A' })).not.toBeChecked()
  })

  it('REQ-212: escolher na galeria fecha o modal e o avatar vai no pedido; sem escolha, não vai avatarId', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties', async ({ request }) => {
        bodies.push(await request.json())
        return invalid([{ field: 'name', reason: 'blank' }])
      }),
    )
    await createFlow('Os Teimosos', 'Lia')
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('avatarId')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Escolher avatar' }),
    )
    fireEvent.click(await screen.findByRole('radio', { name: 'Avatar B' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(nextButton())
    await screen.findByRole('radiogroup', { name: 'Classe' })
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toMatchObject({ avatarId: 'test-avatar-b' })
  })

  it('REQ-212: "Escolher arquivo" manda o arquivo, escolhe o avatar enviado e fecha o modal', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties', async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    const input = await screen.findByLabelText('Arquivo do avatar')
    fireEvent.change(input, {
      target: {
        files: [new File(['x'], 'rosto.png', { type: 'image/png' })],
      },
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fill('Os Teimosos', 'Lia')
    fireEvent.click(nextButton())
    await pickClass(/^Guerreiro/)
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toMatchObject({ avatarId: 'uploaded-avatar-1' })
  })

  it('REQ-212: recusa do envio mostra a message do backend no modal', async () => {
    server.use(
      http.post('*/player/avatars', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ASSET_TOO_LARGE',
              message: 'A imagem passa de 2 MB.',
            },
          },
          { status: 413 },
        ),
      ),
    )
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    fireEvent.change(await screen.findByLabelText('Arquivo do avatar'), {
      target: {
        files: [new File(['x'], 'grande.png', { type: 'image/png' })],
      },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A imagem passa de 2 MB.',
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('REQ-152: unknownAvatar mostra "Este avatar não está mais disponível." na etapa Identidade', async () => {
    server.use(
      http.post('*/parties', () =>
        invalid([{ field: 'avatarId', reason: 'unknownAvatar' }]),
      ),
    )
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    fireEvent.click(await screen.findByRole('radio', { name: 'Avatar A' }))
    fill('Os Teimosos', 'Lia')
    fireEvent.click(nextButton())
    await pickClass(/^Guerreiro/)
    fireEvent.click(nextButton())
    await submitParty()
    const message = await screen.findByText(
      'Este avatar não está mais disponível.',
    )
    // A etapa entra com um fade (REQ-284): espera o fim dele.
    await waitFor(() => expect(message).toBeVisible())
    expect(stepButton('Identidade')).toHaveAttribute('aria-current', 'step')
  })

  it('REQ-152: galeria vazia → o modal só tem o envio ("Escolher arquivo")', async () => {
    server.use(http.get('*/catalog/avatars', () => HttpResponse.json([])))
    renderNewGame()
    fireEvent.click(screen.getByRole('button', { name: 'Escolher avatar' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByRole('radiogroup')).toBeNull()
    expect(
      within(dialog).getByRole('button', { name: 'Escolher arquivo' }),
    ).toBeInTheDocument()
  })
})

describe('REQ-213: classe', () => {
  it('REQ-29: uma opção por classe (em ordem alfabética, REQ-291), nenhuma escolhida', async () => {
    await goToClass()
    const rogue = await within(classGroup()).findByRole('radio', {
      name: /^Ladino/,
    })
    const warrior = within(classGroup()).getByRole('radio', {
      name: /^Guerreiro/,
    })
    expect(within(classGroup()).getAllByRole('radio')).toEqual([warrior, rogue])
    expect(rogue).not.toBeChecked()
    expect(warrior).not.toBeChecked()
  })

  it('REQ-29: durante a consulta mostra "Carregando classes…"', () => {
    renderNewGame()
    expect(status()).toHaveTextContent('Carregando classes…')
  })

  it('REQ-29: lista vazia mostra "Nenhuma classe publicada."', async () => {
    server.use(http.get('*/catalog/classes', () => HttpResponse.json([])))
    await goToClass()
    expect(
      await screen.findByText('Nenhuma classe publicada.'),
    ).toBeInTheDocument()
  })

  it('REQ-29: erro na consulta das classes mostra a message', async () => {
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    renderNewGame()
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
  })

  it('REQ-29: falha de rede nas classes mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.get('*/catalog/classes', () => HttpResponse.error()))
    renderNewGame()
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-288: apresenta a classe na ordem prevista, sem "Introdução" nem "Outras afinidades"', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const details = screen.getByRole('region', { name: 'Detalhes da classe' })
    const heading = within(details).getByRole('heading', { level: 2 })
    expect(heading).toHaveTextContent('Guerreiro')
    expect(
      within(details)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual([
      'Atributos principais',
      'Técnica de classe',
      'Pontos fortes',
      'Pontos fracos',
      'Especializações',
    ])
    expect(within(details).queryByText('Outras afinidades')).toBeNull()
    expect(heading.nextElementSibling).toHaveTextContent(
      'Linha de frente: aguenta o dano, abre caminho e protege o grupo.',
    )
    const main = within(details).getByRole('list', {
      name: 'Atributos principais',
    })
    expect(
      within(main)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Força', 'Resistência', 'Destreza'])
    expect(
      within(main)
        .getAllByRole('img')
        .map((i) => i.getAttribute('aria-label')),
    ).toEqual(['Força', 'Resistência', 'Destreza'])
    expect(
      within(details).getByText(
        'Linha de frente: aguenta o dano, abre caminho e protege o grupo.',
      ),
    ).toBeInTheDocument()
    expect(
      within(details).getByText('Onde o escudo pisa, a linha não recua.'),
    ).toBeInTheDocument()
  })

  it('REQ-288 e REQ-290: a trava da classe e a de cada especialização vêm prontas do backend; sem o dado, não aparecem', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const details = screen.getByRole('region', { name: 'Detalhes da classe' })
    const lines = () =>
      Array.from(
        details.querySelectorAll('.new-game__lock-line'),
        (line) => line.textContent,
      )
    expect(lines()).toEqual([
      'Trava: 10 Força e 10 Resistência',
      'Trava: 10 Força, 14 Resistência e 6 Sabedoria',
      'Trava: 14 Força, 14 Resistência e 6 Espírito',
      'Trava: 14 Força, 6 Destreza e 10 Resistência',
      'Trava: 14 Força, 14 Resistência e 6 Carisma',
    ])
    expect(
      within(details).getByRole('button', { name: 'Ajuda: Trava' }),
    ).toBeInTheDocument()
  })

  it('REQ-288: o "?" ao lado de "Atributos principais" explica o termo e as builds com outros atributos', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const details = screen.getByRole('region', { name: 'Detalhes da classe' })
    fireEvent.focus(
      within(details).getByRole('button', {
        name: 'Ajuda: Atributos principais',
      }),
    )
    const tip = await screen.findByRole('tooltip')
    expect(tip).toHaveTextContent('Atributos principais são os que a classe')
    expect(tip).toHaveTextContent(
      'Você pode montar a build com outros atributos',
    )
    expect(tip).toHaveTextContent('cartas de equipamento, itens')
  })

  it('REQ-290: cada especialização tem nome, descrição e uma linha só de ícones (reforço e depois adicional), sem rótulos nem ambientação', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const list = screen.getByRole('list', { name: 'Especializações' })
    const item = within(list).getAllByRole('listitem')[0]
    expect(item).toHaveTextContent('Cavaleiro')
    expect(item).toHaveTextContent(
      'Em combate, você e seus aliados ganham +2 de Defesa.',
    )
    expect(item).not.toHaveTextContent('Juramento antes da espada.')
    expect(item).not.toHaveTextContent('Reforça')
    expect(item).not.toHaveTextContent('Adiciona')
    const groups = within(item).getAllByRole('group')
    expect(groups).toHaveLength(1)
    expect(groups[0]).toHaveAccessibleName('Atributos de Cavaleiro')
    expect(
      within(groups[0])
        .getAllByRole('img')
        .map((i) => i.getAttribute('aria-label')),
    ).toEqual(['Resistência', 'Sabedoria'])
    for (const name of ['Resistência', 'Sabedoria']) {
      expect(within(groups[0]).getByText(name)).toHaveAttribute(
        'aria-hidden',
        'true',
      )
    }
  })

  it('REQ-290: atributo nas duas listas aparece uma vez; sem atributos, a linha não aparece', async () => {
    const classes = structuredClone(classesFixture)
    const warrior = classes.find((c) => c.playerClass === 'warrior')!
    warrior.specializations[0].reinforcedAttributes = ['strength']
    warrior.specializations[0].additionalAttributes = ['strength', 'wisdom']
    warrior.specializations[1].reinforcedAttributes = []
    warrior.specializations[1].additionalAttributes = []
    server.use(http.get('*/catalog/classes', () => HttpResponse.json(classes)))
    await goToClass()
    await pickClass(/^Guerreiro/)
    const items = within(
      screen.getByRole('list', { name: 'Especializações' }),
    ).getAllByRole('listitem')
    expect(
      within(within(items[0]).getByRole('group'))
        .getAllByRole('img')
        .map((i) => i.getAttribute('aria-label')),
    ).toEqual(['Força', 'Sabedoria'])
    expect(within(items[1]).queryByRole('group')).toBeNull()
  })

  it('REQ-290: o "?" ao lado de "Especializações" explica o que é, como se ganha e a trava', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const details = screen.getByRole('region', { name: 'Detalhes da classe' })
    fireEvent.focus(
      within(details).getByRole('button', { name: 'Ajuda: Especializações' }),
    )
    const tip = await screen.findByRole('tooltip')
    expect(tip).toHaveTextContent(
      'Uma especialização aprofunda a sua classe e muda o jeito de jogar com ela. Você não escolhe agora: nesta etapa, só a classe. Mais tarde na partida, você ganha uma especialização ao concluir a missão de provação e escolhe qual das especializações da classe quer seguir. Cada classe tem uma só especialização, e não dá para trocar depois. Os ícones mostram os atributos que ela pede no deck: os benefícios só valem quando a build tiver cartas suficientes desses atributos.',
    )
  })

  it('REQ-291: as classes aparecem em ordem alfabética do nome, sem diferença de acento nem de maiúsculas, qualquer que seja a ordem recebida', async () => {
    const make = (
      playerClass: 'rogue' | 'warrior' | 'mage' | 'bard',
      name: string,
    ) => ({
      ...structuredClone(classesFixture[0]),
      playerClass,
      name,
    })
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json([
          make('warrior', 'Guerreiro'),
          make('mage', 'mago'),
          make('rogue', 'Ladino'),
          make('bard', 'Árbitro'),
        ]),
      ),
    )
    await goToClass()
    await within(classGroup()).findByRole('radio', { name: /^Guerreiro/ })
    expect(
      within(classGroup())
        .getAllByRole('radio')
        .map((r) => r.parentElement?.textContent),
    ).toEqual(['Árbitro', 'Guerreiro', 'Ladino', 'mago'])
  })

  it('REQ-291: entre especializações há um divisor decorativo; nenhum antes da primeira nem depois da última', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const list = screen.getByRole('list', { name: 'Especializações' })
    const items = within(list).getAllByRole('listitem')
    expect(items.length).toBeGreaterThan(1)
    const dividers = list.querySelectorAll('hr')
    expect(dividers).toHaveLength(items.length - 1)
    dividers.forEach((hr) => expect(hr).toHaveAttribute('aria-hidden', 'true'))
    expect(items[0].querySelector('hr')).toBeNull()
    expect(items[items.length - 1].querySelector('hr')).not.toBeNull()
  })

  it('REQ-292: o nome de cada especialização aparece no estilo dela (id desconhecido usa o da classe)', async () => {
    await goToClass()
    await pickClass(/^Guerreiro/)
    const list = screen.getByRole('list', { name: 'Especializações' })
    const knight = within(list).getByRole('heading', { name: 'Cavaleiro' })
    const barbarian = within(list).getByRole('heading', { name: 'Bárbaro' })
    expect(knight.style.fontFamily).toContain('Cinzel')
    expect(barbarian.style.fontFamily).toContain('Cinzel')
    expect(knight.getAttribute('style')).not.toBe(
      barbarian.getAttribute('style'),
    )
  })

  it('REQ-213: sem classe escolhida pede uma e não mostra detalhes', async () => {
    await goToClass()
    expect(
      screen.getByText('Escolha uma classe para ver os detalhes.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('list', { name: 'Atributos principais' }),
    ).toBeNull()
  })

  it('REQ-213: conteúdo antigo (sem textos nem afinidade) mostra só o nome', async () => {
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json([
          {
            playerClass: 'rogue',
            collectionId: 'fixture',
            name: 'Ladino',
            essentialAttributes: ['dexterity'],
            baseModifiers: {
              attack: 5,
              defense: 2,
              accuracy: 46,
              evasion: 22,
              celerity: 12,
              piercing: 0,
              reflection: 0,
            },
            starterDeck: [{ cardId: 'fixture.dexterity-basic', copies: 60 }],
          },
        ]),
      ),
    )
    await goToClass()
    await pickClass(/^Ladino/)
    const details = screen.getByRole('region', { name: 'Detalhes da classe' })
    expect(
      within(details).getByRole('heading', { level: 2 }),
    ).toHaveTextContent('Ladino')
    expect(within(details).queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('REQ-29: unknownClass mostra "Esta classe não está mais disponível." na etapa Classe', async () => {
    server.use(
      http.post('*/parties', () =>
        invalid([{ field: 'playerClass', reason: 'unknownClass' }]),
      ),
    )
    await createFlow('a', 'b', /^Ladino/)
    await waitFor(() =>
      expect(classGroup()).toHaveAccessibleDescription(
        'Esta classe não está mais disponível.',
      ),
    )
    expect(stepButton('Classe')).toHaveAttribute('aria-current', 'step')
    expect(nextButton()).toBeDisabled()
  })

  it('REQ-29: DIMENSION_INVALID mostra a message e a lista "Problemas"; o que foi digitado e escolhido continua', async () => {
    server.use(
      http.post('*/parties', () =>
        HttpResponse.json(dimensionInvalidFixture, { status: 409 }),
      ),
    )
    await createFlow('Os Teimosos', 'Lia', /^Ladino/)
    await waitFor(() =>
      expect(status()).toHaveTextContent(dimensionInvalidFixture.error.message),
    )
    const problems = screen.getByRole('list', { name: 'Problemas' })
    expect(
      within(problems)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(dimensionInvalidFixture.error.details.problems)
    fireEvent.click(stepButton('Classe'))
    expect(screen.getByRole('radio', { name: /^Ladino/ })).toBeChecked()
    fireEvent.click(stepButton('Identidade'))
    expect(nameField()).toHaveValue('Os Teimosos')
    expect(characterField()).toHaveValue('Lia')
  })
})

describe('REQ-214: build', () => {
  const counter = () => screen.getByText(/Cartas no deck:/)
  const icon = (name: RegExp | string) => screen.getByRole('button', { name })

  it('REQ-292: no topo, o nome da classe no estilo dela e os ícones principais e secundários, sem texto', async () => {
    await goToBuild()
    const title = screen.getByRole('heading', { level: 2, name: 'Guerreiro' })
    expect(title.style.fontFamily).toContain('Cinzel')
    const group = screen.getByRole('group', { name: 'Atributos de Guerreiro' })
    const names = within(group)
      .getAllByRole('img')
      .map((i) => i.getAttribute('aria-label'))
    // Principais (essential/high) na ordem canônica; depois os que só aparecem nas especializações.
    expect(names).toEqual([
      'Força',
      'Destreza',
      'Resistência',
      'Sabedoria',
      'Carisma',
      'Espírito',
    ])
    expect(
      group.querySelectorAll('.new-game__header-main [role="img"]'),
    ).toHaveLength(3)
    expect(
      group.querySelectorAll('.new-game__header-secondary [role="img"]'),
    ).toHaveLength(3)
    expect(group.textContent?.trim()).toBe('')
    fireEvent.focus(within(group).getByRole('img', { name: 'Sabedoria' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Sabedoria')
  })

  it('REQ-321: sinaliza cada mudança de atributo e ignora remoção em zero', async () => {
    await goToBuild()
    const force = () => icon(/^Força/)
    await waitFor(() => expect(force()).toBeEnabled())
    fireEvent.click(force())
    const first = screen.getByText('+1 Força')
    fireEvent.click(force())
    expect(screen.getByText('+1 Força')).not.toBe(first)
    fireEvent.contextMenu(force())
    expect(screen.getByText('−1 Força')).toBeVisible()
    for (let i = 0; i < 31; i++) fireEvent.keyDown(force(), { key: 'Delete' })
    expect(force()).toHaveAccessibleName('Força: 0')
    const last = screen.getByText('−1 Força')
    fireEvent.contextMenu(force())
    expect(screen.getByText('−1 Força')).toBe(last)
  })

  it('REQ-293: título "Como montar" e o parágrafo com o mínimo do backend, sem citar o círculo', async () => {
    await goToBuild()
    expect(
      screen.getByRole('heading', { level: 3, name: 'Como montar' }),
    ).toBeInTheDocument()
    const text = screen.getByText(/^A build é o deck de cartas de atributo/)
    await waitFor(() =>
      expect(text).toHaveTextContent('Ela precisa de pelo menos 60 cartas'),
    )
    expect(text).toHaveTextContent('Cada ícone da linha é um atributo')
    expect(text).not.toHaveTextContent(/círculo|grafo|centro/)
  })

  it('REQ-293: o quadro do essencial mostra afinidade, trava e as especializações no estilo delas', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Resistência/)).toBeEnabled())
    expect(icon(/^Resistência/)).toHaveClass('new-game__attribute--chemistry')
    fireEvent.focus(icon(/^Resistência/))
    const info = screen.getByRole('group', { name: 'Sobre Resistência' })
    expect(info).toHaveTextContent('Afinidade: Essencial')
    expect(info).toHaveTextContent('Trava: mínimo')
    expect(info).toHaveTextContent('Química com Cavaleiro, Bárbaro, Gladiador')
    expect(info).not.toHaveTextContent(/Guerreiro|botão/)
    expect(within(info).getByText('Cavaleiro').style.fontFamily).toContain(
      'Cinzel',
    )
    expect(info.querySelector('b, p strong')).toBeNull()
  })

  it('REQ-293: o atributo não essencial mostra só a afinidade', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.focus(icon(/^Destreza/))
    const info = screen.getByRole('group', { name: 'Sobre Destreza' })
    expect(info).toHaveTextContent(/^DestrezaAfinidade: Alta$/)
  })

  it('REQ-358: o quadro continua aberto com o ponteiro ou o foco num termo; Esc e sair fecham', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Força/)).toBeEnabled())
    act(() => icon(/^Força/).focus())
    const info = () => screen.queryByRole('group', { name: 'Sobre Força' })
    const term = within(info()!).getByText('Trava')
    act(() => term.focus())
    expect(info()).toHaveAttribute('data-open')
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Quantidade mínima de cartas de certos atributos',
    )
    fireEvent.blur(term)
    expect(info()).toBeNull()
    fireEvent.mouseEnter(icon(/^Força/).closest('li')!)
    expect(info()).not.toBeNull()
    fireEvent.keyDown(icon(/^Força/), { key: 'Escape' })
    expect(info()).toBeNull()
  })

  it('REQ-293: anel da trava se preenche até o mínimo e o quadro mostra o mínimo', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Força/)).toBeEnabled())
    const ring = () => icon(/^Força/).querySelector('.new-game__lock')
    await waitFor(() => expect(ring()).not.toBeNull())
    expect((ring() as HTMLElement).style.getPropertyValue('--lock')).toBe('1')
    expect(icon(/^Destreza/).querySelector('.new-game__lock')).toBeNull()
    fireEvent.focus(icon(/^Força/))
    expect(
      screen.getByRole('group', { name: 'Sobre Força' }),
    ).toHaveTextContent('Trava: mínimo 10')
    for (let i = 0; i < 25; i++) fireEvent.contextMenu(icon(/^Força/))
    expect((ring() as HTMLElement).style.getPropertyValue('--lock')).toBe('0.5')
  })

  it('REQ-214: a pilha agrupa por atributo, com a fatia de cada um e o que falta para o mínimo', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Força/)).toBeEnabled())
    const pile = () =>
      within(screen.getByRole('list', { name: 'Cartas por atributo no deck' }))
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    expect(pile()).toEqual([
      'Força: 30 cartas, 50%',
      'Resistência: 30 cartas, 50%',
    ])
    expect(document.querySelector('.deck-pile__card')).toBeNull()
    fireEvent.click(icon(/^Destreza/))
    expect(pile()).toEqual([
      'Força: 30 cartas, 49%',
      'Destreza: 1 carta, 2%',
      'Resistência: 30 cartas, 49%',
    ])
    expect(document.querySelectorAll('.deck-pile__card')).toHaveLength(1)
    for (let i = 0; i < 3; i++) fireEvent.contextMenu(icon(/^Força/))
    expect(screen.getByText('Faltam 2')).toBeInTheDocument()
    fireEvent.click(icon('Restaurar padrão'))
    expect(screen.queryByText(/^Falta/)).toBeNull()
    // Força voltou e Destreza saiu.
    expect(document.querySelectorAll('.deck-pile__card')).toHaveLength(2)
  })

  it('REQ-286: restaura as cópias iniciais sem confirmação', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Força/)).toBeEnabled())
    fireEvent.contextMenu(icon(/^Força/))
    expect(counter()).toHaveTextContent('Cartas no deck: 59')
    fireEvent.click(icon('Restaurar padrão'))
    expect(icon(/^Força/)).toHaveAccessibleName('Força: 30')
    expect(counter()).toHaveTextContent('Cartas no deck: 60')
  })

  it('REQ-214: parte do deck pré-pronto da classe; o contador soma as cópias e mostra o mínimo vindo do backend', async () => {
    await goToBuild()
    expect(counter()).toHaveTextContent('Cartas no deck: 60')
    await waitFor(() =>
      expect(screen.getByText(/pelo menos 60 cartas para/)).toBeInTheDocument(),
    )
    expect(icon(/^Força/)).toHaveAccessibleName('Força: 30')
    expect(icon(/^Resistência/)).toHaveAccessibleName('Resistência: 30')
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 0')
  })

  it('REQ-214: só atributos com básica padrão publicada têm botão', async () => {
    await goToBuild()
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: /: \d+$/ })).toHaveLength(3),
    )
  })

  it('REQ-214: botão esquerdo soma uma cópia; o direito tira, nunca abaixo de 0', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 1')
    expect(counter()).toHaveTextContent('Cartas no deck: 61')
    fireEvent.contextMenu(icon(/^Destreza/))
    fireEvent.contextMenu(icon(/^Destreza/))
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 0')
    expect(counter()).toHaveTextContent('Cartas no deck: 60')
  })

  it('REQ-214: pelo teclado, Enter soma e Delete tira', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    fireEvent.keyDown(icon(/^Destreza/), { key: 'Delete' })
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 0')
  })

  it('REQ-214: a conferência é do backend: build abaixo do mínimo mostra o problema e trava "Criar grupo"', async () => {
    await goToBuild()
    await waitFor(() => expect(createButton()).toBeEnabled())
    fireEvent.contextMenu(icon(/^Força/))
    await waitFor(() => expect(createButton()).toBeDisabled())
    const issues = await screen.findByRole('list', {
      name: 'Problemas da build',
    })
    expect(issues).toHaveTextContent('O deck precisa de pelo menos 60 cartas.')
    expect(createButton()).toHaveAccessibleDescription(
      'Corrija a build para criar o grupo.',
    )
    fireEvent.click(icon(/^Força/))
    await waitFor(() => expect(createButton()).toBeEnabled())
    expect(createButton()).not.toHaveAccessibleDescription()
  })

  it('REQ-214: sem cumprir a trava, avisa e deixa criar o grupo', async () => {
    await goToBuild()
    await waitFor(() => expect(createButton()).toBeEnabled())
    for (let i = 0; i < 30; i++) {
      fireEvent.contextMenu(icon(/^Força/))
      fireEvent.contextMenu(icon(/^Resistência/))
      fireEvent.click(icon(/^Destreza/))
      fireEvent.click(icon(/^Destreza/))
    }
    expect(
      await screen.findByText(/^A trava da classe não foi cumprida\./),
    ).toBeVisible()
    expect(createButton()).toBeEnabled()
    expect(
      screen.queryByRole('list', { name: 'Problemas da build' }),
    ).toBeNull()
  })

  it('REQ-214: erro da conferência mostra a message e trava "Criar grupo"', async () => {
    server.use(
      http.post('*/catalog/classes/:playerClass/build-check', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    await goToBuild()
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
    expect(createButton()).toBeDisabled()
  })

  it('REQ-215: o card de vidro mostra os modificadores base da classe com ícone', async () => {
    await goToBuild()
    const card = screen.getByRole('list', { name: 'Modificadores base' })
    expect(
      within(card)
        .getAllByRole('img')
        .map((i) => i.getAttribute('aria-label')),
    ).toEqual([
      'Ataque: 6',
      'Defesa: 5',
      'Precisão: 45',
      'Esquiva: 15',
      'Celeridade: 8',
      'Perfuração: 0',
      'Reflexão: 0',
    ])
  })

  it('REQ-214: o grupo é criado com a build (só entradas com cópias)', async () => {
    let body: unknown
    server.use(
      http.post('*/parties', async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    fireEvent.contextMenu(icon(/^Destreza/))
    await submitParty()
    await waitFor(() =>
      expect(body).toEqual({
        name: 'Os Teimosos',
        characterName: 'Lia',
        playerClass: 'warrior',
        aiHelperCount: 0,
        build: [
          { cardId: 'fixture.endurance-basic', copies: 30 },
          { cardId: 'fixture.strength-basic', copies: 30 },
        ],
      }),
    )
  })

  it('REQ-214: erro de build do backend leva à etapa Build com a mensagem', async () => {
    server.use(
      http.post('*/parties', () =>
        invalid([{ field: 'build', reason: 'deckLockNotMet' }]),
      ),
    )
    await createFlow('Os Teimosos', 'Lia')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dados do grupo inválidos.',
    )
    expect(stepButton('Build')).toHaveAttribute('aria-current', 'step')
  })

  it('REQ-214: trocar de classe volta ao deck pré-pronto da nova', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    fireEvent.click(stepButton('Classe'))
    await pickClass(/^Ladino/)
    fireEvent.click(nextButton())
    await screen.findByText(/Cartas no deck:/)
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 40')
    expect(icon(/^Força/)).toHaveAccessibleName('Força: 20')
  })
})

describe('REQ-214: builds salvas neste navegador', () => {
  const saveName = () => screen.getByRole('textbox', { name: 'Nome da build' })
  const saveButton = () => screen.getByRole('button', { name: 'Salvar build' })
  const saved = () => screen.getByRole('radiogroup', { name: 'Builds salvas' })
  const icon = (name: RegExp | string) => screen.getByRole('button', { name })
  const savedNames = () =>
    within(saved())
      .queryAllByRole('radio')
      .map((r) => r.closest('label')?.textContent)

  function saveAs(name: string) {
    fireEvent.change(saveName(), { target: { value: name } })
    fireEvent.click(saveButton())
  }

  it('REQ-214: salva a build atual com um nome e ela aparece na lista e no navegador', async () => {
    await goToBuild()
    saveAs('Tanque')
    expect(savedNames()).toEqual(['Tanque'])
    expect(
      JSON.parse(
        localStorage.getItem('misadventures.newGame.builds') ?? 'null',
      ),
    ).toEqual([
      {
        name: 'Tanque',
        playerClass: 'warrior',
        build: [
          { cardId: 'fixture.endurance-basic', copies: 30 },
          { cardId: 'fixture.strength-basic', copies: 30 },
        ],
      },
    ])
    expect(saveName()).toHaveValue('')
  })

  it('REQ-214: nome repetido mostra "Já existe uma build com este nome." e não salva', async () => {
    await goToBuild()
    saveAs('Tanque')
    saveAs('tanque')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Já existe uma build com este nome.',
    )
    expect(savedNames()).toEqual(['Tanque'])
  })

  it('REQ-214: selecionar uma build salva a carrega', async () => {
    await goToBuild()
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    saveAs('Com destreza')
    fireEvent.contextMenu(icon(/^Destreza/))
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 0')
    fireEvent.click(
      within(saved()).getByRole('radio', { name: 'Com destreza' }),
    )
    expect(icon(/^Destreza/)).toHaveAccessibleName('Destreza: 1')
  })

  it('REQ-214: só as builds da classe escolhida aparecem', async () => {
    localStorage.setItem(
      'misadventures.newGame.builds',
      JSON.stringify([
        { name: 'Do ladino', playerClass: 'rogue', build: [] },
        { name: 'Do guerreiro', playerClass: 'warrior', build: [] },
      ]),
    )
    await goToBuild()
    expect(savedNames()).toEqual(['Do guerreiro'])
  })

  it('REQ-214: com uma selecionada, duplicar cria "X (cópia)"', async () => {
    await goToBuild()
    saveAs('Tanque')
    expect(screen.getByRole('button', { name: 'Duplicar' })).toBeDisabled()
    fireEvent.click(within(saved()).getByRole('radio', { name: 'Tanque' }))
    fireEvent.click(screen.getByRole('button', { name: 'Duplicar' }))
    expect(savedNames()).toEqual(['Tanque', 'Tanque (cópia)'])
  })

  it('REQ-214: atualizar troca a build guardada pela atual', async () => {
    await goToBuild()
    saveAs('Tanque')
    fireEvent.click(within(saved()).getByRole('radio', { name: 'Tanque' }))
    await waitFor(() => expect(icon(/^Destreza/)).toBeEnabled())
    fireEvent.click(icon(/^Destreza/))
    fireEvent.click(
      screen.getByRole('button', { name: 'Atualizar com a build atual' }),
    )
    const stored: { build: unknown[] }[] = JSON.parse(
      localStorage.getItem('misadventures.newGame.builds') ?? '[]',
    )
    expect(stored).toHaveLength(1)
    expect(stored[0].build).toContainEqual({
      cardId: 'fixture.dexterity-basic',
      copies: 1,
    })
  })

  it('REQ-214: apagar pede confirmação num modal; cancelar mantém, confirmar apaga', async () => {
    await goToBuild()
    saveAs('Tanque')
    fireEvent.click(within(saved()).getByRole('radio', { name: 'Tanque' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Apagar a build “Tanque”?')
    // REQ-309: confirmação em modal estreito.
    expect(dialog).toHaveClass('overlay-modal--narrow')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(savedNames()).toEqual(['Tanque'])
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Apagar',
      }),
    )
    await waitFor(() => expect(savedNames()).toEqual([]))
    expect(localStorage.getItem('misadventures.newGame.builds')).toBe('[]')
  })
})

describe('REQ-15: novo jogo', () => {
  it('REQ-15: envia os textos como digitados; durante o pedido o botão fica desabilitado com "Criando grupo…"', async () => {
    let body: unknown
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties', async ({ request }) => {
        body = await request.json()
        await gate
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    await createFlow('  Os Teimosos ', ' Lia', /^Ladino/)
    await waitFor(() => expect(status()).toHaveTextContent('Criando grupo…'))
    expect(createButton()).toBeDisabled()
    await waitFor(() =>
      expect(body).toMatchObject({
        name: '  Os Teimosos ',
        characterName: ' Lia',
        playerClass: 'rogue',
        aiHelperCount: 0,
      }),
    )
    release()
  })

  it('REQ-15: com 201 vai para /grupo/:partyId do grupo criado', async () => {
    await createFlow('Os Teimosos', 'Lia')
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        `/grupo/${partyCreatedFixture.id}`,
      ),
    )
  })

  it('REQ-15: PARTY_INVALID liga cada erro ao seu campo, leva à Identidade e mantém o que foi digitado', async () => {
    server.use(
      http.post('*/parties', () =>
        HttpResponse.json(partyInvalidFieldsFixture, { status: 400 }),
      ),
    )
    await createFlow('   ', 'Um nome com mais de vinte e quatro letras')
    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription(
        'Informe o nome do grupo.',
      ),
    )
    expect(characterField()).toHaveAccessibleDescription(
      'Use até 24 caracteres.',
    )
    expect(nameField()).toHaveValue('   ')
    expect(characterField()).toHaveValue(
      'Um nome com mais de vinte e quatro letras',
    )
  })

  it.each([
    ['required', 'Informe o nome do grupo.', 'Informe o nome do personagem.'],
    ['notString', 'Informe o nome do grupo.', 'Informe o nome do personagem.'],
    ['blank', 'Informe o nome do grupo.', 'Informe o nome do personagem.'],
    ['tooLong', 'Use até 40 caracteres.', 'Use até 24 caracteres.'],
  ])(
    'REQ-15: reason %s mostra o texto de cada campo',
    async (reason, nameText, characterText) => {
      server.use(
        http.post('*/parties', () =>
          invalid([
            { field: 'name', reason },
            { field: 'characterName', reason },
          ]),
        ),
      )
      await createFlow('a', 'b')
      await waitFor(() =>
        expect(nameField()).toHaveAccessibleDescription(nameText),
      )
      expect(characterField()).toHaveAccessibleDescription(characterText)
    },
  )

  it('REQ-15: members belowMinPlayers mostra o aviso na área de status', async () => {
    await createFlow('Solo', 'Lia')
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'A configuração atual não permite jogar com um grupo de 1.',
      ),
    )
  })

  it('REQ-15: invalidBody mostra a message na área de status', async () => {
    server.use(
      http.post('*/parties', () =>
        invalid([{ field: null, reason: 'invalidBody' }]),
      ),
    )
    await createFlow('a', 'b')
    await waitFor(() =>
      expect(status()).toHaveTextContent('Dados do grupo inválidos.'),
    )
  })

  it('REQ-15: os erros valem até a próxima edição ou o próximo envio', async () => {
    let calls = 0
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    server.use(
      http.post('*/parties', async () => {
        calls += 1
        if (calls === 1)
          return HttpResponse.json(partyInvalidFieldsFixture, { status: 400 })
        await gate
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    await createFlow('   ', 'x')
    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription(
        'Informe o nome do grupo.',
      ),
    )
    fireEvent.change(nameField(), { target: { value: 'Ok' } })
    expect(nameField()).not.toHaveAccessibleDescription()
    fireEvent.click(nextButton())
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() => expect(status()).toHaveTextContent('Criando grupo…'))
    release()
  })

  it('REQ-15: outro erro §1.4 mostra a message', async () => {
    server.use(
      http.post('*/parties', () =>
        HttpResponse.json(internalErrorFixture, { status: 500 }),
      ),
    )
    await createFlow('a', 'b')
    await waitFor(() =>
      expect(status()).toHaveTextContent(internalErrorFixture.error.message),
    )
  })

  it('REQ-15: falha de rede mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(http.post('*/parties', () => HttpResponse.error()))
    await createFlow('a', 'b')
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })

  it('REQ-15: resposta fora do contrato mostra "Servidor indisponível. Tente novamente."', async () => {
    server.use(
      http.post('*/parties', () =>
        HttpResponse.json({ id: 1 }, { status: 201 }),
      ),
    )
    await createFlow('a', 'b')
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        'Servidor indisponível. Tente novamente.',
      ),
    )
  })
})

describe('REQ-102: ajudantes de IA na Identidade', () => {
  it('REQ-131: os limites de ajudantes ficam na descrição do campo', async () => {
    renderNewGame()
    const helpers = await screen.findByRole('combobox', {
      name: 'Ajudantes de IA',
    })
    await waitFor(() => expect(helpers).toBeEnabled())
    expect(helpers).toHaveAccessibleDescription('De 0 a 5 ajudantes de IA.')
  })

  it('REQ-102: atualiza os limites após recusa e preserva os dados para corrigir a quantidade', async () => {
    let maxPlayers = 4
    const bodies: unknown[] = []
    server.use(
      http.get('*/parties/creation-options', () =>
        HttpResponse.json({ minPlayers: 2, maxPlayers }),
      ),
      http.post('*/parties', async ({ request }) => {
        bodies.push(await request.json())
        if (bodies.length === 1) {
          maxPlayers = 3
          return invalid([
            { field: 'aiHelperCount', reason: 'aboveMaxPlayers' },
          ])
        }
        return HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    renderNewGame()
    fill('Os Teimosos', 'Lia')
    const helpers = await screen.findByRole('combobox', {
      name: 'Ajudantes de IA',
    })
    await waitFor(() => expect(helpers).toBeEnabled())
    expect(
      within(helpers)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['1', '2', '3'])
    fireEvent.change(helpers, { target: { value: '3' } })
    fireEvent.click(nextButton())
    await pickClass(/^Ladino/)
    fireEvent.click(nextButton())
    await submitParty()
    const again = await screen.findByRole('combobox', {
      name: 'Ajudantes de IA',
    })
    await waitFor(() =>
      expect(within(again).getByRole('option', { name: '3' })).toBeDisabled(),
    )
    expect(again).toHaveAccessibleDescription(
      'A quantidade ultrapassa o máximo atual de participantes.',
    )
    expect(again).toHaveValue('3')
    expect(nameField()).toHaveValue('Os Teimosos')
    fireEvent.change(again, { target: { value: '2' } })
    fireEvent.click(nextButton())
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/grupo/'),
    )
    expect(bodies).toMatchObject([
      { aiHelperCount: 3, playerClass: 'rogue' },
      { aiHelperCount: 2, playerClass: 'rogue' },
    ])
  })
})

describe('REQ-362: Técnica de classe na etapa Classe', () => {
  const details = () =>
    screen.getByRole('region', { name: 'Detalhes da classe' })
  const picker = () =>
    within(details()).getByRole('combobox', { name: 'Técnica escolhida' })

  /** Guarda os corpos enviados; recusa com `fields` ou cria o grupo. */
  function captureBodies(fields?: { field: string; reason: string }[]) {
    const bodies: unknown[] = []
    server.use(
      http.post('*/parties', async ({ request }) => {
        bodies.push(await request.json())
        return fields
          ? invalid(fields)
          : HttpResponse.json(partyCreatedFixture, { status: 201 })
      }),
    )
    return bodies
  }

  it('REQ-362: classe com uma Técnica mostra nome, texto e custo, sem lista', async () => {
    await goToClass()
    await pickClass(/^Ladino/)
    expect(details()).toHaveTextContent('Técnica de Destreza')
    expect(details()).toHaveTextContent(/busque 1 carta básica de Destreza/)
    expect(details()).toHaveTextContent(
      'Custo: 2 cartas da mão e 10% do Pico em Vigor · 1 uso por vez',
    )
    expect(within(details()).queryByRole('combobox')).toBeNull()
    fireEvent.focus(
      within(details()).getByRole('button', {
        name: 'Ajuda: Técnica de classe',
      }),
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'O custo aparece abaixo.',
    )
  })

  it('REQ-362: com mais de uma, a lista escolhe qual, e a escolha vai no pedido', async () => {
    const bodies = captureBodies()
    await goToClass()
    await pickClass(/^Guerreiro/)
    expect(
      within(picker())
        .getAllByRole('option')
        .map(({ textContent }) => textContent),
    ).toEqual(['Técnica de Força', 'Técnica de Resistência'])
    fireEvent.change(picker(), { target: { value: 'endurance' } })
    expect(details()).toHaveTextContent(/busque 1 carta básica de Resistência/)
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toMatchObject({ techniqueAttribute: 'endurance' })
  })

  it('REQ-362: sem escolher, o pedido vai sem o campo; trocar de classe desfaz a escolha', async () => {
    const bodies = captureBodies()
    await goToClass()
    await pickClass(/^Guerreiro/)
    fireEvent.change(picker(), { target: { value: 'endurance' } })
    await pickClass(/^Ladino/)
    fireEvent.click(nextButton())
    await submitParty()
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('techniqueAttribute')
  })

  it('REQ-362: notEssential volta à etapa Classe com o erro na lista', async () => {
    captureBodies([{ field: 'techniqueAttribute', reason: 'notEssential' }])
    await goToBuild()
    await submitParty()
    await screen.findByRole('radiogroup', { name: 'Classe' })
    expect(picker()).toHaveAccessibleDescription(
      'Esta Técnica não está disponível para a classe. Escolha outra.',
    )
    expect(nextButton()).toBeDisabled()
    fireEvent.change(picker(), { target: { value: 'endurance' } })
    expect(nextButton()).toBeEnabled()
  })
})
