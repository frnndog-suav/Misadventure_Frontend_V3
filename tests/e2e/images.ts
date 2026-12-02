import type { Page } from '@playwright/test'

/** SVG de teste (D-22) como URL pronta, no lugar da do servidor de imagens. */
export const testImageUrl =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="3"><rect width="2" height="3" fill="#888"/></svg>',
  )

/**
 * REQ-155: as fixtures do contrato chegam com `imageUrl: null`; aqui as
 * respostas recebidas pelo app ganham `imageUrl` nos objetos com os `id`
 * pedidos e, opcionalmente, o `avatarId` dos membros (como o backend mandaria).
 */
export async function withImages(
  page: Page,
  options: { ids: Record<string, string>; memberAvatarId?: string },
): Promise<void> {
  await page.addInitScript((opts) => {
    const original = window.fetch
    const patch = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(patch)
      if (value === null || typeof value !== 'object') return value
      const entries = Object.entries(value).map(([k, v]) => [k, patch(v)])
      const obj: Record<string, unknown> = Object.fromEntries(entries)
      const id = obj.id
      if (typeof id === 'string' && 'imageUrl' in obj && id in opts.ids)
        obj.imageUrl = opts.ids[id]
      if (
        opts.memberAvatarId !== undefined &&
        'avatarId' in obj &&
        'characterName' in obj
      )
        obj.avatarId = opts.memberAvatarId
      return obj
    }
    window.fetch = async (input, init) => {
      const response = await original(input, init)
      if (
        response.status === 204 ||
        !response.headers.get('content-type')?.includes('json')
      )
        return response
      const body = patch(await response.json())
      return new Response(JSON.stringify(body), {
        status: response.status,
        headers: response.headers,
      })
    }
  }, options)
}
