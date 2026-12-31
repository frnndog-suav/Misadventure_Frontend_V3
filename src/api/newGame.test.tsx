import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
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
import { handlers } from '../mocks/handlers'
import {
  buildCheckAcceptedFixture,
  buildCheckNotStandardBasicFixture,
  buildCheckTooSmallFixture,
  uploadedAvatarFixture,
} from '../mocks/newGameFixtures'
import {
  warriorClassFixture,
  batchTwoClassesFixture,
  batchThreeClassesFixture,
} from '../mocks/classFixtures'
import { publishedClassesFixture } from '../mocks/publishedClassesFixture'
import { mageDraftFixture, mageInput } from '../mocks/editorFixtures'
import { classDefinitionSchema, useAvatars, useClasses } from './catalog'
import type { ClassInput } from './editor'
import { ApiError } from './http'
import { useBuildCheck, useUploadAvatar } from './newGame'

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
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
})
function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const sixty = [
  { cardId: 'fixture.strength-basic', copies: 30 },
  { cardId: 'fixture.endurance-basic', copies: 30 },
]

describe('REQ-213: classes com dados de apresentação (FEAT-39)', () => {
  it('REQ-213: GET /catalog/classes traz descrição, flavor, afinidade e arte', async () => {
    const { result } = renderHook(() => useClasses(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const warrior = result.current.data?.find(
      (c) => c.playerClass === 'warrior',
    )
    expect(warrior?.attributeAffinity.strength).toBe('essential')
    expect(warrior?.attributeAffinity.endurance).toBe('essential')
    expect(typeof warrior?.description).toBe('string')
    expect(typeof warrior?.flavorText).toBe('string')
    expect(warrior?.specializations[0]).toMatchObject({
      description: expect.any(String),
      flavorText: expect.any(String),
    })
  })

  it('REQ-213: conteúdo antigo (sem os campos novos) é lido com null e sem afinidade', async () => {
    server.use(
      http.get('*/catalog/classes', () =>
        HttpResponse.json([
          {
            playerClass: 'rogue',
            collectionId: 'fixture',
            name: 'Ladino',
            essentialAttributes: ['dexterity'],
            baseModifiers: {
              attack: 1,
              defense: 1,
              accuracy: 1,
              evasion: 1,
              celerity: 1,
              piercing: 0,
              reflection: 0,
            },
            starterDeck: [{ cardId: 'fixture.dexterity-basic', copies: 60 }],
          },
        ]),
      ),
    )
    const { result } = renderHook(() => useClasses(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.[0]).toMatchObject({
      description: null,
      flavorText: null,
      attributeAffinity: {},
      imageUrl: null,
    })
  })
})

describe('REQ-285: pontos fortes e fracos da classe (aditivo FEAT-39)', () => {
  it('REQ-285: GET /catalog/classes traz strengths e weaknesses do warrior e [] nas sem texto', async () => {
    const { result } = renderHook(() => useClasses(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const warrior = result.current.data?.find(
      (c) => c.playerClass === 'warrior',
    )
    const rogue = result.current.data?.find((c) => c.playerClass === 'rogue')
    expect(warrior?.strengths).toEqual([
      'Aguenta a linha de frente.',
      'Dano alto corpo a corpo.',
    ])
    expect(warrior?.weaknesses).toEqual(['Pouca defesa contra magia.'])
    expect(rogue?.strengths).toEqual([])
    expect(rogue?.weaknesses).toEqual([])
  })

  it('REQ-285: conteúdo antigo (sem os campos) é lido com []', () => {
    const old: Record<string, unknown> = { ...warriorClassFixture }
    delete old.strengths
    delete old.weaknesses
    const parsed = classDefinitionSchema.parse(old)
    expect(parsed.strengths).toEqual([])
    expect(parsed.weaknesses).toEqual([])
  })

  it('REQ-285: ClassInput aceita os dois campos e eles são opcionais', () => {
    const withTexts: ClassInput = {
      ...mageInput,
      strengths: ['Resistente.'],
      weaknesses: [],
    }
    expect(withTexts.strengths).toEqual(['Resistente.'])
    expect(mageInput.strengths).toBeUndefined()
  })

  it('REQ-285: o rascunho do mage no Editor volta com os dois campos vazios', () => {
    expect(mageDraftFixture.classDefinition.strengths).toEqual([])
    expect(mageDraftFixture.classDefinition.weaknesses).toEqual([])
  })
})

describe('REQ-214: conferência da build (build-check)', () => {
  it('REQ-214: build de 60 → aceita, sem problemas, com as básicas padrão', async () => {
    const { result } = renderHook(() => useBuildCheck('warrior', sixty), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(buildCheckAcceptedFixture)
    expect(result.current.data?.standardBasics.strength).toBe(
      'fixture.strength-basic',
    )
  })

  it('REQ-214: build de 40 → deckTooSmall', async () => {
    const { result } = renderHook(
      () =>
        useBuildCheck('warrior', [
          { cardId: 'fixture.strength-basic', copies: 20 },
          { cardId: 'fixture.endurance-basic', copies: 20 },
        ]),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(buildCheckTooSmallFixture)
    expect(result.current.data?.issues[0].reason).toBe('deckTooSmall')
  })

  it('REQ-214: carta exclusiva → notStandardBasic', async () => {
    const { result } = renderHook(
      () =>
        useBuildCheck('warrior', [
          { cardId: 'fixture.strength-exclusive', copies: 1 },
        ]),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(buildCheckNotStandardBasicFixture)
  })

  it('REQ-214: sem classe a consulta fica parada', () => {
    const { result } = renderHook(() => useBuildCheck(null, []), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
  })

  it('REQ-214: a resposta é a de fora do contrato → erro, nunca exceção para a tela', async () => {
    server.use(
      http.post('*/catalog/classes/:playerClass/build-check', () =>
        HttpResponse.json({ buildSize: 'x' }),
      ),
    )
    const { result } = renderHook(() => useBuildCheck('warrior', sixty), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('REQ-214: BUILD_INVALID chega como ApiError com a message', async () => {
    server.use(
      http.post('*/catalog/classes/:playerClass/build-check', () =>
        HttpResponse.json(
          {
            error: {
              code: 'BUILD_INVALID',
              message: 'Build inválida.',
              details: { fields: [{ field: 'build', reason: 'notArray' }] },
            },
          },
          { status: 400 },
        ),
      ),
    )
    const { result } = renderHook(() => useBuildCheck('warrior', sixty), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiError)
    expect(result.current.error?.message).toBe('Build inválida.')
  })
})

describe('REQ-212: avatares enviados', () => {
  it('REQ-212: a galeria traz a origem e o dono de cada avatar', async () => {
    const { result } = renderHook(() => useAvatars(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.[0]).toMatchObject({
      origin: 'gallery',
      ownerId: null,
    })
  })

  it('REQ-212: enviar um arquivo manda multipart com o campo file e acrescenta o avatar à galeria', async () => {
    const seen: { name: string }[] = []
    server.use(
      http.post('*/player/avatars', async ({ request }) => {
        const form = await request.formData()
        const file = form.get('file')
        if (file instanceof File) seen.push({ name: file.name })
        return HttpResponse.json(uploadedAvatarFixture, { status: 201 })
      }),
    )
    const { result } = renderHook(
      () => ({ avatars: useAvatars(), upload: useUploadAvatar() }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.avatars.isSuccess).toBe(true))
    const before = result.current.avatars.data?.length ?? 0
    let sent: unknown
    await act(async () => {
      sent = await result.current.upload.mutateAsync(
        new File(['x'], 'rosto.png', { type: 'image/png' }),
      )
    })
    expect(seen).toEqual([{ name: 'rosto.png' }])
    expect(sent).toEqual(uploadedAvatarFixture)
    expect(result.current.avatars.data).toHaveLength(before + 1)
    expect(result.current.avatars.data?.at(-1)?.origin).toBe('uploaded')
  })

  it('REQ-212: ASSET_INVALID chega com a message do backend', async () => {
    server.use(
      http.post('*/player/avatars', () =>
        HttpResponse.json(
          {
            error: {
              code: 'ASSET_INVALID',
              message: 'Use PNG, JPEG ou WebP.',
            },
          },
          { status: 400 },
        ),
      ),
    )
    const { result } = renderHook(() => useUploadAvatar(), { wrapper })
    act(() => {
      result.current.mutate(new File(['x'], 'a.txt', { type: 'text/plain' }))
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Use PNG, JPEG ou WebP.')
  })
})

it('REQ-369: o catálogo aceita as cinco especializações com efeitos do lote 2', async () => {
  server.use(
    http.get('*/catalog/classes', () =>
      HttpResponse.json(batchTwoClassesFixture),
    ),
  )
  const { result } = renderHook(() => useClasses(), { wrapper })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  const specs = result.current
    .data!.flatMap((c) => c.specializations)
    .filter((s) => s.effects.length)
  expect(specs.map((s) => s.id).sort()).toEqual([
    'celestial',
    'elementalist',
    'exorcist',
    'necromancer',
    'shadow-master',
  ])
  expect(result.current.data).toEqual(batchTwoClassesFixture)
})

it('REQ-369: o catálogo aceita as sete especializações com efeitos do lote 3', async () => {
  server.use(
    http.get('*/catalog/classes', () =>
      HttpResponse.json(batchThreeClassesFixture),
    ),
  )
  const { result } = renderHook(() => useClasses(), { wrapper })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(result.current.data).toEqual(batchThreeClassesFixture)
  const withEffects = result.current
    .data!.flatMap((c) => c.specializations)
    .filter((s) => s.effects.length)
    .map((s) => s.id)
  expect(withEffects).toEqual(
    expect.arrayContaining([
      'minstrel',
      'hunter',
      'assassin',
      'ascetic',
      'martial-master',
      'demonologist',
      'illusionist',
    ]),
  )
})

it('REQ-369: o catálogo aceita as 48 especializações publicadas, sem perder nada', async () => {
  server.use(
    http.get('*/catalog/classes', () =>
      HttpResponse.json(publishedClassesFixture),
    ),
  )
  const { result } = renderHook(() => useClasses(), { wrapper })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  const specs = result.current.data!.flatMap((c) => c.specializations)
  expect(specs).toEqual(
    publishedClassesFixture.flatMap((c) => c.specializations),
  )
  expect(specs).toHaveLength(48)
  expect(specs.every((s) => s.description && s.effects.length)).toBe(true)
})
