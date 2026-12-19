import { expect, it, vi } from 'vitest'
import {
  abilityPageSchema,
  abilityPath,
  editorAbilitySchema,
  mutateAbility,
  type AbilityQuery,
} from './abilities'
import { contentRequest, editorCardSchema } from './editor'
it.runIf(import.meta.env.VITE_FEAT43_FIXTURE)(
  'REQ-273 a REQ-278 contrato da fixture real',
  async () => {
    vi.stubEnv('VITE_API_URL', import.meta.env.VITE_FEAT43_FIXTURE)
    try {
      const list = (q: AbilityQuery) =>
        contentRequest(abilityPageSchema, 'GET', abilityPath(q))
      const ids = async (q: AbilityQuery) =>
        (await list(q)).items.map((a) => a.id)
      const h = 'fixture.flame-cut',
        r = 'fixture.sword-only',
        e = 'fixture.shatter'
      const page = await list({ pageSize: 25 })
      expect(page.page).toBe(1)
      expect(page.total).toBeGreaterThanOrEqual(3)
      const names = page.items.map((i) => i.name)
      expect(names).toEqual(
        [...names].sort((a, b) => a.localeCompare(b, 'pt-BR')),
      )
      await expect(
        contentRequest(
          abilityPageSchema,
          'GET',
          '/lab/content/abilities?pageSize=30',
        ),
      ).rejects.toMatchObject({
        code: 'CONTENT_INVALID',
        fields: [{ path: 'pageSize' }],
      })
      expect(await ids({ holder: 'enemy' })).toEqual([e])
      expect(await ids({ q: 'flame' })).toEqual([h])
      expect(await ids({ inUse: false })).toEqual(
        page.items.filter((i) => !i.usedByCount).map((i) => i.id),
      )
      const sword = await ids({
        fitHolder: 'player',
        fitSlot: 'weapon',
        fitTag: ['Espada'],
      })
      expect(sword).toEqual(expect.arrayContaining([h, r]))
      expect(sword).not.toContain(e)
      const torso = await ids({ fitHolder: 'player', fitSlot: 'torso' })
      expect(torso).toContain(h)
      expect(torso).not.toContain(r)
      expect(torso).not.toContain(e)
      for (const id of [h, r, e])
        await contentRequest(
          editorAbilitySchema,
          'GET',
          '/lab/content/abilities/' + id,
        )
      for (const id of ['fixture.blade-of-dusk', 'fixture.gray-harbor'])
        await contentRequest(
          editorCardSchema,
          'GET',
          '/lab/content/cards/' + id,
        )
      const restricted = await contentRequest(
        editorAbilitySchema,
        'GET',
        '/lab/content/abilities/' + r,
      )
      await expect(
        mutateAbility({
          action: 'update',
          id: r,
          ability: {
            ...restricted.ability,
            equipmentRestriction: {
              ...restricted.ability.equipmentRestriction,
              slots: ['torso'],
            },
          },
        }),
      ).rejects.toMatchObject({
        code: 'CONTENT_INVALID',
        details: {
          usedBy: expect.arrayContaining([
            expect.objectContaining({ kind: 'card' }),
          ]),
        },
      })
      const copy = await mutateAbility({ action: 'duplicate', id: h })
      if (!copy) throw Error('Sem cópia')
      const id = copy.ability.id
      try {
        expect(copy.status).toBe('draft')
        const ability = { ...copy.ability, power: 7 }
        expect(
          await mutateAbility({ action: 'update', id, ability }),
        ).toMatchObject({ ability: { power: 7 } })
        expect(await mutateAbility({ action: 'publish', id })).toMatchObject({
          status: 'published',
        })
      } finally {
        await mutateAbility({ action: 'delete', id })
      }
    } finally {
      vi.unstubAllEnvs()
    }
  },
)
