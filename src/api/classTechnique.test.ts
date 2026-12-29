import { setupServer } from 'msw/node'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { classesFixture } from '../mocks/classFixtures'
import { labConfigDefaultsFixture } from '../mocks/fixtures'
import { handlers } from '../mocks/handlers'
import { classDefinitionSchema } from './catalog'
import { requestJson } from './http'
import { labConfigSchema } from './labConfig'
import {
  actionNotAllowedDetailsSchema,
  partyActionResponseSchema,
  partyInvalidDetailsSchema,
  partySchema,
  playerStateSchema,
} from './parties'

const server = setupServer(...handlers)
beforeAll(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:3000')
  server.listen({ onUnhandledFrame: 'error' })
})
afterAll(() => {
  server.close()
  vi.unstubAllEnvs()
})

const path = '/parties/party-technique'
const get = async () => partySchema.parse(await requestJson('GET', path))
const send = async (...discardCopyIds: string[]) =>
  partyActionResponseSchema.parse(
    await requestJson('POST', `${path}/actions`, {
      type: 'prepare',
      operation: 'useClassTechnique',
      playerClass: 'warrior',
      discardCopyIds,
    }),
  )

describe('REQ-362: Técnica de classe no contrato (FEAT-53, v1.173)', () => {
  it('REQ-362: cada classe traz uma técnica por atributo essencial, na ordem dele', async () => {
    const classes = classDefinitionSchema
      .array()
      .parse(await requestJson('GET', '/catalog/classes'))
    expect(
      Object.fromEntries(
        classes.map(({ playerClass, techniques }) => [
          playerClass,
          techniques.map(({ name }) => name),
        ]),
      ),
    ).toEqual({
      warrior: ['Técnica de Força', 'Técnica de Resistência'],
      rogue: ['Técnica de Destreza'],
    })
  })

  it('REQ-362: classe e jogador de um backend anterior, sem os campos, valem lista vazia', async () => {
    expect(
      classDefinitionSchema.parse({
        ...classesFixture[0],
        techniques: undefined,
      }).techniques,
    ).toEqual([])
    const { player } = (await get()).members[0]!
    expect(
      playerStateSchema.parse({ ...player, classTechniques: undefined })
        .classTechniques,
    ).toEqual([])
  })

  it('REQ-362: aceita a técnica sem usesPerTurn (FEAT-56)', () => {
    const [definition] = classesFixture
    const techniques = classDefinitionSchema
      .parse(definition)
      .techniques.map((technique) => ({ ...technique, usesPerTurn: undefined }))
    expect(
      classDefinitionSchema.parse({ ...definition, techniques }).techniques,
    ).toHaveLength(techniques.length)
  })

  it('REQ-362: usar com 2 cartas devolve a mão com 6, descarte +2, deck −1, Vigor 9 e a Técnica já usada', async () => {
    const before = await get()
    const after = await send('h2', 'h5')
    const [was, now] = [before.members[0]!.player, after.members[0]!.player]
    expect(was.handCopies).toHaveLength(7)
    expect(now.handCopies).toHaveLength(6)
    expect(now.handCopies.map(({ copyId }) => copyId)).not.toContain('h2')
    expect(now.attributeDiscardPileCount).toBe(
      was.attributeDiscardPileCount + 2,
    )
    expect(now.attributeDeckCount).toBe(was.attributeDeckCount - 1)
    expect([was.vigor, now.vigor]).toEqual([10, 9])
    expect(after.turn.actionPoints).toBe(before.turn.actionPoints)
    expect(now.classTechniques[0]).toMatchObject({
      available: false,
      unavailableReason: 'Já usada nesta vez.',
    })
  })

  it.each([
    [['h1', 'h1'], { field: 'discardCopyIds.1', reason: 'duplicateCard' }],
    [['h1'], { field: 'discardCopyIds', reason: 'wrongCardCount' }],
  ])('REQ-362: pedido %j → 400 ACTION_INVALID', async (ids, field) => {
    await expect(send(...ids)).rejects.toMatchObject({
      code: 'ACTION_INVALID',
      details: { fields: [field] },
    })
  })

  it('REQ-362: carta fora da mão → 409 notInHand', async () => {
    await expect(send('h1', 'x')).rejects.toMatchObject({
      code: 'ACTION_NOT_ALLOWED',
      details: { reason: 'notInHand' },
    })
  })

  it('REQ-362: as recusas novas são motivos conhecidos', () => {
    for (const reason of ['techniqueUnavailable', 'notInHand'])
      expect(actionNotAllowedDetailsSchema.safeParse({ reason }).success).toBe(
        true,
      )
    expect(
      partyInvalidDetailsSchema.safeParse({
        fields: [{ field: 'techniqueAttribute', reason: 'notEssential' }],
      }).success,
    ).toBe(true)
  })

  it('REQ-362: POST /parties com atributo não essencial → 400 notEssential', async () => {
    const create = (techniqueAttribute: string) =>
      requestJson('POST', '/parties', {
        name: 'Os Teimosos',
        characterName: 'Lia',
        playerClass: 'warrior',
        techniqueAttribute,
      })
    await expect(create('luck')).rejects.toMatchObject({
      code: 'PARTY_INVALID',
      details: {
        fields: [{ field: 'techniqueAttribute', reason: 'notEssential' }],
      },
    })
    const party = partySchema.parse(await create('endurance'))
    expect(party.members[0]!.player.classTechniques[0]).toMatchObject({
      attribute: 'endurance',
      name: 'Técnica de Resistência',
    })
  })

  it('REQ-362: o laboratório recebe os 3 valores com os padrões e limites do contrato', () => {
    const { defaults, limits } = labConfigSchema.parse(labConfigDefaultsFixture)
    expect(defaults).toMatchObject({
      techniqueDiscardCount: 2,
      techniqueVigorPercent: 10,
      techniqueUsesPerTurn: 1,
    })
    expect(limits).toMatchObject({
      techniqueDiscardCount: { min: 1, max: 10 },
      techniqueVigorPercent: { min: 0, max: 100 },
      techniqueUsesPerTurn: { min: 0, max: 10 },
    })
  })
})
