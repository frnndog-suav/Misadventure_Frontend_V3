import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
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
import { avatarOptionSchema, cardSchema } from './catalog'
import {
  ContentInvalidError,
  assetSchema,
  collectionExportSchema,
  editorKey,
  useCreateAvatar,
  useDeleteAsset,
  useDeleteAvatar,
  useEditorAssets,
  useEditorAvatars,
  useExportCollection,
  useImportCollection,
  useSaveCard,
  useSaveAvatar,
  useUploadAsset,
  type CardInput,
} from './editor'
import { ApiError } from './http'
import { fixtureCardsFixture } from '../mocks/catalogFixtures'
import {
  assetInvalidFixture,
  assetWithOriginFixture,
  assetNotFoundFixture,
  assetReferencedFixture,
  assetsFixture,
  assetTooLargeFixture,
  contentInUseFixture,
  avatarNotFoundFixture,
  bladeOfDuskArtFixture,
  blueAssetFixture,
  corruptedAssetBase64,
  importAssetInvalidFixture,
  editorAvatarsFixture,
  fixtureExportFixture,
  importResultFixture,
  importTooLargeFixture,
  liaAvatarFixture,
  liaAvatarInput,
  redAssetFixture,
} from '../mocks/editorFixtures'
import { handlers } from '../mocks/handlers'

const server = setupServer(...handlers)

beforeAll(async () => {
  // O jsdom troca `FormData`/`File` por versões que o `fetch` do Node não
  // serializa; o Node entrega as dele pelo `Response`.
  const received = await new Response(new URLSearchParams()).formData()
  vi.stubGlobal('FormData', received.constructor)
  // Sem `@types/node` no projeto: o módulo entra por nome em variável.
  const bufferModule = 'node:buffer'
  const { File: NodeFile } = (await import(
    /* @vite-ignore */ bufferModule
  )) as {
    File: typeof File
  }
  vi.stubGlobal('File', NodeFile)
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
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

function seedCaches() {
  queryClient.setQueryData([...editorKey, 'collections'], [])
  queryClient.setQueryData(['catalog', 'avatars'], [])
}

function invalidated(key: readonly unknown[]): boolean | undefined {
  return queryClient.getQueryState(key)?.isInvalidated
}

/** Resultado de uma mutação que deve falhar: o erro, sem depender do cache. */
let lastError: Error = new Error('nenhum erro ainda')

async function failure(call: Promise<unknown>): Promise<Error> {
  try {
    await call
  } catch (error) {
    if (error instanceof Error) return error
  }
  throw new Error('a mutação deveria falhar')
}

function pngFile(name = 'red-4x2.png'): File {
  return new File([new Uint8Array([137, 80, 78, 71])], name, {
    type: 'image/png',
  })
}

describe('REQ-155: schemas de imagem em cartas e avatares (CONTRATO §3 FEAT-35)', () => {
  const card = fixtureCardsFixture[0]

  it('REQ-155: carta recebida sem artAssetId/imageUrl (conteúdo legado) é lida com null', () => {
    const parsed = cardSchema.safeParse(card)
    expect(parsed.success).toBe(true)
    expect(parsed.success && parsed.data.artAssetId).toBeNull()
    expect(parsed.success && parsed.data.imageUrl).toBeNull()
  })

  it('REQ-155: carta com artAssetId e imageUrl mantém os dois campos', () => {
    const withArt = {
      ...card,
      artAssetId: redAssetFixture.id,
      imageUrl: redAssetFixture.url,
    }
    const parsed = cardSchema.safeParse(withArt)
    expect(parsed.success && parsed.data.artAssetId).toBe(redAssetFixture.id)
    expect(parsed.success && parsed.data.imageUrl).toBe(redAssetFixture.url)
  })

  it('REQ-155: avatar legado vira assetId/imageUrl null; com imagem mantém', () => {
    const legacy = avatarOptionSchema.parse({ id: 'a', name: 'A' })
    expect(legacy).toEqual({
      id: 'a',
      name: 'A',
      assetId: null,
      imageUrl: null,
      origin: 'gallery',
      ownerId: null,
    })
    expect(avatarOptionSchema.parse(liaAvatarFixture)).toEqual(liaAvatarFixture)
  })

  it('REQ-157: CardInput aceita artAssetId (ou ausente) e não leva imageUrl', () => {
    const input: CardInput = {
      slug: 'forca',
      type: 'attribute',
      name: 'Força',
      flavorText: null,
      rarity: 'common',
      attributeKind: 'basic',
      attributes: ['strength'],
      effects: [],
      artAssetId: redAssetFixture.id,
    }
    expect(input.artAssetId).toBe(redAssetFixture.id)
    // @ts-expect-error imageUrl só existe na resposta
    const invalid: CardInput = { ...input, imageUrl: 'x' }
    expect(invalid).toBeDefined()
  })
})

describe('REQ-156: imagens do editor', () => {
  it('REQ-156: o schema de Asset aceita a fixture e recusa contentType fora do contrato', () => {
    for (const asset of assetsFixture) {
      expect(assetSchema.safeParse(asset).success).toBe(true)
    }
    expect(
      assetSchema.safeParse({
        ...redAssetFixture,
        contentType: 'image/svg+xml',
      }).success,
    ).toBe(false)
    expect(
      assetSchema.safeParse({ ...redAssetFixture, bytes: -1 }).success,
    ).toBe(false)
  })

  it('REQ-156: useEditorAssets entrega a lista na ordem recebida', async () => {
    const { result } = renderHook(() => useEditorAssets(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(assetsFixture)
  })

  it('REQ-156: useEditorAssets com corpo fora do contrato falha na validação', async () => {
    server.use(
      http.get('*/lab/content/assets', () =>
        HttpResponse.json([{ id: 'x.png' }]),
      ),
    )
    const { result } = renderHook(() => useEditorAssets(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('REQ-156: useUploadAsset envia multipart com o campo `file`, devolve o Asset e invalida o editor', async () => {
    let sent: FormData | undefined
    let contentType: string | null = null
    server.use(
      http.post('*/lab/content/assets', async ({ request }) => {
        contentType = request.headers.get('Content-Type')
        sent = await request.formData()
        return HttpResponse.json(redAssetFixture, { status: 201 })
      }),
    )
    seedCaches()
    const { result } = renderHook(() => useUploadAsset(), { wrapper })
    const asset = await result.current.mutateAsync(pngFile())
    expect(asset).toEqual(redAssetFixture)
    expect(contentType).toMatch(/^multipart\/form-data; boundary=/)
    const file = sent?.get('file')
    expect(file).toBeInstanceOf(File)
    expect((file as File).name).toBe('red-4x2.png')
    expect(invalidated([...editorKey, 'collections'])).toBe(true)
  })

  it('REQ-241: envia o par de origem e usa a origem persistida devolvida pelo MSW', async () => {
    const persisted = {
      ...redAssetFixture,
      originAlias: 'Arte original',
      originId: 'fixture.original',
    }
    const requests: FormData[] = []
    server.use(
      http.post('*/lab/content/assets', async ({ request }) => {
        requests.push(await request.formData())
        return HttpResponse.json(persisted, { status: 201 })
      }),
    )
    const { result } = renderHook(() => useUploadAsset(), { wrapper })
    const uploads = await Promise.all([
      result.current.mutateAsync({
        file: pngFile(),
        origin: { alias: ' Carta A ', id: 'fixture.a' },
      }),
      result.current.mutateAsync({
        file: pngFile(),
        origin: { alias: 'Carta B', id: 'fixture.b' },
      }),
    ])
    expect(uploads).toEqual([persisted, persisted])
    expect(requests.map((form) => form.get('originAlias')).sort()).toEqual([
      'Carta A',
      'Carta B',
    ])
    expect(requests.map((form) => form.get('originId')).sort()).toEqual([
      'fixture.a',
      'fixture.b',
    ])
    await result.current.mutateAsync({
      file: pngFile(),
      origin: { alias: 'Sem identificador', id: ' ' },
    })
    expect(requests[2]?.has('originAlias')).toBe(false)
    expect(requests[2]?.has('originId')).toBe(false)
  })

  it('REQ-156: o handler padrão responde 201 com a fixture do upload', async () => {
    const { result } = renderHook(() => useUploadAsset(), { wrapper })
    expect(await result.current.mutateAsync(pngFile())).toEqual(redAssetFixture)
  })

  it('REQ-241: o MSW reproduz a origem persistida na lista, no PATCH e no reenvio', async () => {
    const { id } = assetWithOriginFixture
    const { result } = renderHook(() => useUploadAsset(), { wrapper })
    const file = pngFile('arte-com-origem.png')
    const first = await result.current.mutateAsync(file)
    const reused = await result.current.mutateAsync({
      file,
      origin: { alias: 'Outra origem', id: 'fixture.outra' },
    })
    expect(first).toEqual(assetWithOriginFixture)
    expect(reused).toEqual(first)

    const list = await fetch(
      'http://localhost/lab/content/assets?include=linkedCards',
    )
    expect(await list.json()).toContainEqual({ ...first, linkedCards: [] })
    const patched = await fetch(`http://localhost/lab/content/assets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'Novo apelido' }),
    })
    expect(await patched.json()).toEqual({ ...first, nickname: 'Novo apelido' })

    const invalid = new FormData()
    invalid.append('file', file)
    invalid.append('originAlias', ' ')
    const rejected = await fetch('http://localhost/lab/content/assets', {
      method: 'POST',
      body: invalid,
    })
    expect(rejected.status).toBe(400)
    expect(await rejected.json()).toMatchObject({
      error: {
        code: 'CONTENT_INVALID',
        details: { fields: [{ path: 'originAlias' }, { path: 'originId' }] },
      },
    })
  })

  it('REQ-156: upload de `fake.png` → ASSET_INVALID; `big.png` → ASSET_TOO_LARGE; nada é invalidado', async () => {
    seedCaches()
    const { result } = renderHook(() => useUploadAsset(), { wrapper })
    lastError = await failure(result.current.mutateAsync(pngFile('fake.png')))
    expect(lastError).toBeInstanceOf(ApiError)
    expect((lastError as ApiError).code).toBe('ASSET_INVALID')
    expect(lastError.message).toBe(assetInvalidFixture.error.message)
    lastError = await failure(result.current.mutateAsync(pngFile('big.png')))
    expect((lastError as ApiError).code).toBe('ASSET_TOO_LARGE')
    expect(lastError.message).toBe(assetTooLargeFixture.error.message)
    expect(invalidated([...editorKey, 'collections'])).toBe(false)
  })

  it('REQ-156: excluir aceita 204 e invalida o editor', async () => {
    seedCaches()
    const { result } = renderHook(() => useDeleteAsset(), { wrapper })
    await result.current.mutateAsync(blueAssetFixture.id)
    expect(invalidated([...editorKey, 'collections'])).toBe(true)
  })

  it('REQ-156: excluir em uso → CONTENT_REFERENCED; inexistente → ASSET_NOT_FOUND; CONTENT_IN_USE chega com a message', async () => {
    const { result } = renderHook(() => useDeleteAsset(), { wrapper })
    lastError = await failure(result.current.mutateAsync(redAssetFixture.id))
    expect((lastError as ApiError).code).toBe('CONTENT_REFERENCED')
    expect(lastError.message).toBe(assetReferencedFixture.error.message)
    lastError = await failure(result.current.mutateAsync('nope.png'))
    expect((lastError as ApiError).code).toBe('ASSET_NOT_FOUND')
    expect(lastError.message).toBe(assetNotFoundFixture.error.message)
    server.use(
      http.delete('*/lab/content/assets/:assetId', () =>
        HttpResponse.json(contentInUseFixture, { status: 409 }),
      ),
    )
    lastError = await failure(result.current.mutateAsync(redAssetFixture.id))
    expect((lastError as ApiError).code).toBe('CONTENT_IN_USE')
  })
})

describe('REQ-158: avatares do editor', () => {
  it('REQ-158: useEditorAvatars entrega a galeria na ordem recebida', async () => {
    const { result } = renderHook(() => useEditorAvatars(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(editorAvatarsFixture)
  })

  it('REQ-158: criar envia o AvatarInput, devolve o avatar e invalida o editor e a galeria do catálogo', async () => {
    let sent: unknown
    server.use(
      http.post('*/lab/content/avatars', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(liaAvatarFixture, { status: 201 })
      }),
    )
    seedCaches()
    const { result } = renderHook(() => useCreateAvatar(), { wrapper })
    const avatar = await result.current.mutateAsync(liaAvatarInput)
    expect(sent).toEqual(liaAvatarInput)
    expect(avatar).toEqual(liaAvatarFixture)
    expect(invalidated([...editorKey, 'collections'])).toBe(true)
    expect(invalidated(['catalog', 'avatars'])).toBe(true)
  })

  it('REQ-158: criar com id repetido → ContentInvalidError CONTENT_ID_TAKEN com o texto do campo', async () => {
    const { result } = renderHook(() => useCreateAvatar(), { wrapper })
    const error = await failure(
      result.current.mutateAsync({ ...liaAvatarInput, id: 'test-avatar-a' }),
    )
    expect(error).toBeInstanceOf(ContentInvalidError)
    expect((error as ContentInvalidError).code).toBe('CONTENT_ID_TAKEN')
    expect((error as ContentInvalidError).fields).toEqual([
      { path: 'id', message: 'Já existe um avatar com este identificador.' },
    ])
  })

  it('REQ-158: criar com nome vazio e imagem inexistente → CONTENT_INVALID com os dois campos', async () => {
    const { result } = renderHook(() => useCreateAvatar(), { wrapper })
    const error = await failure(
      result.current.mutateAsync({
        id: 'lia-2',
        name: ' ',
        assetId: 'nope.png',
      }),
    )
    expect((error as ContentInvalidError).code).toBe('CONTENT_INVALID')
    expect((error as ContentInvalidError).fields).toEqual([
      { path: 'name', message: 'Informe o nome.' },
      { path: 'assetId', message: 'Imagem não encontrada.' },
    ])
  })

  it('REQ-158: salvar usa PUT na rota do avatar atual e invalida o editor e a galeria', async () => {
    let url = ''
    let sent: unknown
    server.use(
      http.put('*/lab/content/avatars/:avatarId', async ({ request }) => {
        url = new URL(request.url).pathname
        sent = await request.json()
        return HttpResponse.json(liaAvatarFixture)
      }),
    )
    seedCaches()
    const { result } = renderHook(() => useSaveAvatar(), { wrapper })
    await result.current.mutateAsync({
      avatarId: 'lia',
      input: { ...liaAvatarInput, name: 'Lia Nova' },
    })
    expect(url).toBe('/lab/content/avatars/lia')
    expect(sent).toEqual({ ...liaAvatarInput, name: 'Lia Nova' })
    expect(invalidated([...editorKey, 'collections'])).toBe(true)
    expect(invalidated(['catalog', 'avatars'])).toBe(true)
  })

  it('REQ-158: salvar avatar inexistente → AVATAR_NOT_FOUND; em uso → CONTENT_IN_USE', async () => {
    const { result } = renderHook(() => useSaveAvatar(), { wrapper })
    lastError = await failure(
      result.current.mutateAsync({ avatarId: 'nope', input: liaAvatarInput }),
    )
    expect((lastError as ApiError).code).toBe('AVATAR_NOT_FOUND')
    expect(lastError.message).toBe(avatarNotFoundFixture.error.message)
    lastError = await failure(
      result.current.mutateAsync({
        avatarId: 'test-avatar-a',
        input: { ...liaAvatarInput, id: 'lia-nova' },
      }),
    )
    expect((lastError as ApiError).code).toBe('CONTENT_IN_USE')
    expect(lastError.message).toBe(contentInUseFixture.error.message)
    const renamedName = await result.current.mutateAsync({
      avatarId: 'lia',
      input: { ...liaAvatarInput, name: 'Lia Nova' },
    })
    expect(renamedName).toEqual(liaAvatarFixture)
  })

  it('REQ-158: excluir aceita 204 e invalida o editor e a galeria; inexistente → AVATAR_NOT_FOUND; em uso → CONTENT_IN_USE', async () => {
    seedCaches()
    const { result } = renderHook(() => useDeleteAvatar(), { wrapper })
    await result.current.mutateAsync('test-avatar-b')
    expect(invalidated([...editorKey, 'collections'])).toBe(true)
    expect(invalidated(['catalog', 'avatars'])).toBe(true)
    lastError = await failure(result.current.mutateAsync('nope'))
    expect((lastError as ApiError).code).toBe('AVATAR_NOT_FOUND')
    lastError = await failure(result.current.mutateAsync('test-avatar-a'))
    expect((lastError as ApiError).code).toBe('CONTENT_IN_USE')
    expect(lastError.message).toBe(contentInUseFixture.error.message)
  })
})

describe('REQ-159: exportar e importar com imagens', () => {
  it('REQ-159: o export v2 mantém formatVersion e assets como recebidos', () => {
    const parsed = collectionExportSchema.parse(fixtureExportFixture)
    expect(parsed.formatVersion).toBe(2)
    expect(parsed.assets).toEqual(fixtureExportFixture.assets)
  })

  it('REQ-159: o export v1 continua válido, sem inventar `assets`', () => {
    const v1: Record<string, unknown> = {
      ...fixtureExportFixture,
      formatVersion: 1,
    }
    delete v1.assets
    const parsed = collectionExportSchema.parse(v1)
    expect(parsed.formatVersion).toBe(1)
    expect(parsed.assets).toBeUndefined()
  })

  it('REQ-159: versão fora de 1 e 2 e asset sem base64 são recusados', () => {
    expect(
      collectionExportSchema.safeParse({
        ...fixtureExportFixture,
        formatVersion: 3,
      }).success,
    ).toBe(false)
    expect(
      collectionExportSchema.safeParse({
        ...fixtureExportFixture,
        assets: [{ id: redAssetFixture.id, contentType: 'image/png' }],
      }).success,
    ).toBe(false)
  })

  it('REQ-159: importar com 413 IMPORT_TOO_LARGE vira ApiError com a message e não invalida o editor', async () => {
    server.use(
      http.post('*/lab/content/import', () =>
        HttpResponse.json(importTooLargeFixture, { status: 413 }),
      ),
    )
    seedCaches()
    const { result } = renderHook(() => useImportCollection(), { wrapper })
    const error = await failure(
      result.current.mutateAsync({
        content: fixtureExportFixture,
        replace: false,
      }),
    )
    expect((error as ApiError).code).toBe('IMPORT_TOO_LARGE')
    expect((error as ApiError).status).toBe(413)
    expect(error.message).toBe('O arquivo de importação passa de 50 MB.')
    expect(invalidated([...editorKey, 'collections'])).toBe(false)
  })

  it('REQ-159: importar com sucesso invalida o editor (inclui as imagens)', async () => {
    seedCaches()
    queryClient.setQueryData([...editorKey, 'assets'], assetsFixture)
    const { result } = renderHook(() => useImportCollection(), { wrapper })
    const imported = await result.current.mutateAsync({
      content: fixtureExportFixture,
      replace: true,
    })
    expect(imported).toEqual(importResultFixture)
    expect(invalidated([...editorKey, 'assets'])).toBe(true)
  })

  it('REQ-159: o handler padrão exporta a fixture na versão 2 com a imagem da carta', async () => {
    const { result } = renderHook(() => useExportCollection(), { wrapper })
    const file = await result.current.mutateAsync('fixture')
    expect(file).toEqual(fixtureExportFixture)
    expect(file.formatVersion).toBe(2)
    expect(file.assets?.[0].id).toBe(redAssetFixture.id)
  })

  it('REQ-159: import com assets.0.base64 alterado → ContentInvalidError com o path assets.0', async () => {
    const { result } = renderHook(() => useImportCollection(), { wrapper })
    const error = await failure(
      result.current.mutateAsync({
        content: {
          ...fixtureExportFixture,
          assets: [
            {
              ...fixtureExportFixture.assets?.[0],
              base64: corruptedAssetBase64,
            },
          ],
        },
        replace: true,
      }),
    )
    expect((error as ContentInvalidError).fields).toEqual(
      (importAssetInvalidFixture.error.details as { fields: unknown }).fields,
    )
  })
})

describe('REQ-157: arte da carta no PUT (cenários do contrato)', () => {
  const blade = bladeOfDuskArtFixture.card
  const input = { slug: 'blade-of-dusk' } as unknown as CardInput

  it('REQ-157: PUT com artAssetId <red> devolve a carta com artAssetId e imageUrl', async () => {
    const { result } = renderHook(() => useSaveCard(), { wrapper })
    const saved = await result.current.mutateAsync({
      cardId: blade.id,
      input: { ...input, artAssetId: redAssetFixture.id },
    })
    expect(saved.card.artAssetId).toBe(redAssetFixture.id)
    expect(saved.card.imageUrl).toBe(redAssetFixture.url)
  })

  it('REQ-157: PUT com artAssetId inexistente → CONTENT_INVALID com path artAssetId', async () => {
    const { result } = renderHook(() => useSaveCard(), { wrapper })
    const error = await failure(
      result.current.mutateAsync({
        cardId: blade.id,
        input: { ...input, artAssetId: 'nope.png' },
      }),
    )
    expect((error as ContentInvalidError).fields).toEqual([
      { path: 'artAssetId', message: 'Imagem não encontrada.' },
    ])
  })
})
