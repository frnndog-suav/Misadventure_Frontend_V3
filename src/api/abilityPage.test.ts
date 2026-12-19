import { it, expect } from 'vitest'
import { abilityPath, abilityPageSchema } from './abilities'
it('REQ-273 e REQ-275 preserva false e critérios repetidos', () => {
  expect(
    abilityPath({ inUse: false, fitTag: ['A', 'B'], fitSlot: 'torso' }),
  ).toBe('/lab/content/abilities?inUse=false&fitTag=A&fitTag=B&fitSlot=torso')
  expect(
    abilityPageSchema.safeParse({ items: [], page: 1, total: 0, pageSize: 30 })
      .success,
  ).toBe(false)
})
