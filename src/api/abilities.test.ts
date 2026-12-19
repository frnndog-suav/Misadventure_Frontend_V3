import { expect, it } from 'vitest'
import { blacksmithEnchantmentSchema } from './catalog'
import { setupServer } from 'msw/node'
import { vi } from 'vitest'
import { abilityHandlers } from '../mocks/abilityHandlers'
import { mutateAbility, editorAbilitySchema } from './abilities'
import { contentRequest } from './editor'
it('REQ-278 aceita encantamento aplicado por id', () => {
  const value = {
    id: 'cut',
    name: 'Corte',
    kind: 'ability',
    abilityId: 'fixture.flame-cut',
    materials: [],
  }
  expect(blacksmithEnchantmentSchema.parse(value)).toEqual(value)
})
it('REQ-274 duplica, altera, publica e apaga sem modificar a original', async () => {
  const server = setupServer(...abilityHandlers())
  server.listen({ onUnhandledFrame: 'error' })
  vi.stubEnv('VITE_API_URL', 'http://abilities.test')
  try {
    const copy = await mutateAbility({
      action: 'duplicate',
      id: 'fixture.flame-cut',
    })
    expect(copy?.status).toBe('draft')
    const ability = { ...copy!.ability, name: 'Teste' }
    const id = ability.id
    await mutateAbility({ action: 'update', id, ability })
    expect(await mutateAbility({ action: 'publish', id })).toMatchObject({
      status: 'published',
      ability,
    })
    await mutateAbility({ action: 'delete', id })
    await expect(
      mutateAbility({ action: 'delete', id: 'fixture.flame-cut' }),
    ).rejects.toMatchObject({ code: 'CONTENT_IN_USE' })
    const original = await contentRequest(
      editorAbilitySchema,
      'GET',
      '/lab/content/abilities/fixture.flame-cut',
    )
    expect(original.ability.name).toBe('Corte Flamejante')
  } finally {
    server.close()
    vi.unstubAllEnvs()
  }
})
