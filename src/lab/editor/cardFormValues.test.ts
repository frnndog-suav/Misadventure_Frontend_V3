import { attributeArtOf, cardSchema } from '../../api/catalog'
import { executableCombatCardFixture } from '../../mocks/combatFixtures'
import { partyEncounterFixture } from '../../mocks/randomEventFixtures'
import { describe, expect, it } from 'vitest'
import {
  fixtureCardsFixture,
  howlingWolvesFixture,
  pickaxeFixture,
  shortSwordFixture,
  testDimensionFixture,
  woundedTravelerFixture,
} from '../../mocks/catalogFixtures'
import { formFromCard, inputToCard, toInput } from './cardFormValues'

/** FEAT-32 (T-49): o formulário carrega os campos novos de ida e volta. */

describe('REQ-49: campos da FEAT-32 no CardInput do editor', () => {
  it('REQ-49: carta recebida → formulário → CardInput mantém ferramenta, coleta e decks de recompensas', () => {
    for (const card of fixtureCardsFixture) {
      const input = toInput(formFromCard(card))
      expect(input).not.toBeNull()
      if (input !== null)
        expect(cardSchema.parse(inputToCard(input, 'fixture'))).toEqual(
          card.type === 'attribute'
            ? { ...card, attributeArt: attributeArtOf(card) }
            : card.type === 'zone' && card.zoneType === 'urban'
              ? {
                  ...card,
                  zoneActions: [
                    ...card.zoneActions.filter(
                      (action) => action !== 'saveRespawnPoint',
                    ),
                    'trainWithMentor',
                    'saveRespawnPoint',
                  ],
                }
              : card.type === 'mount'
                ? {
                    ...card,
                    abilityIds: card.abilities.flatMap((a) =>
                      'id' in a ? [a.id] : [],
                    ),
                  }
                : card.type === 'equipment'
                  ? {
                      specializationRestriction: [],
                      abilityIds: card.abilities.flatMap((a) =>
                        'id' in a ? [a.id] : [],
                      ),
                      ...card,
                    }
                  : card.type === 'combatEvent'
                    ? {
                        ...card,
                        enemies: card.enemies.map((e) => ({
                          ...e,
                          abilityIds: e.abilities.flatMap((a) =>
                            'id' in a ? [a.id] : [],
                          ),
                        })),
                      }
                    : card,
        )
    }
    expect(toInput(formFromCard(pickaxeFixture))).toMatchObject({
      toolKind: 'pickaxe',
      scavengeZoneTypes: ['underground', 'mountainous'],
      scavengeTool: null,
    })
    expect(toInput(formFromCard(testDimensionFixture))).toMatchObject({
      rewardDecks: [{ zoneType: 'urban' }],
    })
  })

  it('REQ-49: deck de recompensas sem tipo de zona ou com cópias fora do formato não forma CardInput', () => {
    const form = formFromCard(testDimensionFixture)
    if (form.type !== 'dimension') throw new Error('esperava dimensão')
    const [deck] = form.rewardDecks
    expect(
      toInput({ ...form, rewardDecks: [{ ...deck, zoneType: '' }] }),
    ).toBeNull()
    expect(
      toInput({
        ...form,
        rewardDecks: [{ ...deck, cards: [{ cardId: 'x', copies: 'duas' }] }],
      }),
    ).toBeNull()
  })
})

it('REQ-56: preserves executable rules and ordered zone decks when editing', () => {
  const fixture = partyEncounterFixture.randomEventEncounter!.card!
  const card = {
    ...fixture,
    escapeThreshold: 12,
    noEscape: true,
    goodOutcome: {
      text: fixture.goodOutcome.text,
      steps: [
        { type: 'drawRewards' as const, count: 2 },
        {
          type: 'grantReward' as const,
          cardId: 'fixture.healing-potion',
          copies: 1,
        },
      ],
    },
    badOutcome: { text: fixture.badOutcome.text, steps: [] },
  }
  expect(toInput(formFromCard(card))).toMatchObject({
    requirements: card.requirements,
    goodOutcome: card.goodOutcome,
    badOutcome: card.badOutcome,
    escapeThreshold: card.escapeThreshold,
    noEscape: true,
  })
  const eventDecks = [
    { zoneType: 'urban' as const, cards: [{ cardId: card.id, copies: 2 }] },
  ]
  if (testDimensionFixture.type !== 'dimension')
    throw new Error('esperava dimensão')
  expect(
    toInput(formFromCard({ ...testDimensionFixture, eventDecks })),
  ).toMatchObject({ eventDecks })
})
it('REQ-60: preserves executable combat content and absent legacy fields', () => {
  const card = {
    ...executableCombatCardFixture,
    enemies: executableCombatCardFixture.enemies.map((enemy) => ({
      ...enemy,
      combatRules: {
        abilityUsesPerTurn: 2,
        abilityPriority: ['selfBuff' as const, 'highestPower' as const],
        preferredAbilityIds: ['bite'],
      },
    })),
    goodOutcome: {
      text: executableCombatCardFixture.goodOutcome.text,
      steps: [{ type: 'drawRewards' as const, count: 2 }],
    },
  }
  expect(toInput(formFromCard(card))).toMatchObject({
    escapeThreshold: 0,
    enemies: card.enemies,
    goodOutcome: card.goodOutcome,
    badOutcome: card.badOutcome,
  })
  expect(
    toInput(formFromCard({ ...card, escapeThreshold: null })),
  ).toHaveProperty('escapeThreshold', null)
  expect(toInput(formFromCard(howlingWolvesFixture))).not.toHaveProperty(
    'escapeThreshold',
  )
})

describe('REQ-255: desfechos opcionais do evento de combate', () => {
  const wolves = formFromCard(howlingWolvesFixture)
  if (wolves.type !== 'combatEvent') throw new Error('fixture')
  const blank = { ...wolves, goodOutcome: '', badOutcome: '' }

  it('REQ-255: texto em branco e sem passos vira { text: "", steps: [] }', () => {
    expect(toInput(blank)).toMatchObject({
      goodOutcome: { text: '', steps: [] },
      badOutcome: { text: '', steps: [] },
    })
  })

  it('REQ-255: texto só com espaços também vira desfecho vazio', () => {
    expect(toInput({ ...blank, badOutcome: '   ' })).toMatchObject({
      badOutcome: { text: '', steps: [] },
    })
  })

  it('REQ-255: texto em branco com passos segue para o backend responder', () => {
    const steps = [{ type: 'drawRewards' as const, count: 2 }]
    expect(toInput({ ...blank, goodSteps: steps })).toMatchObject({
      goodOutcome: { text: '', steps },
    })
  })

  it('REQ-255: texto preenchido sem passos definidos mantém só o texto', () => {
    expect(toInput({ ...blank, goodOutcome: 'Vitória.' })).toMatchObject({
      goodOutcome: { text: 'Vitória.' },
    })
  })

  it('REQ-255: o evento aleatório continua exigindo os dois desfechos', () => {
    const random = formFromCard(woundedTravelerFixture)
    if (random.type !== 'randomEvent') throw new Error('fixture')
    expect(toInput({ ...random, goodOutcome: '' })).toBeNull()
    expect(toInput({ ...random, badOutcome: '' })).toBeNull()
  })
})

it('REQ-277: ao carregar e salvar equipamento, mantém classes e especializações distintas', () => {
  if (shortSwordFixture.type !== 'equipment')
    throw new Error('Equipamento esperado')
  const restrictions = {
    classRestriction: ['mage' as const],
    specializationRestriction: [
      {
        classId: 'warrior' as const,
        specializationId: 'knight',
        name: 'Cavaleiro',
      },
    ],
  }
  const form = formFromCard({ ...shortSwordFixture, ...restrictions })
  expect(form).toMatchObject(restrictions)
  expect(toInput(form)).toMatchObject(restrictions)
})

it('REQ-60: preserva os critérios da FEAT-46 da leitura ao envio', () => {
  const combatRules = {
    targetPriority: ['healer', 'lowestHealth'],
    abilityPriority: ['finisher', 'area', 'highestPower'],
  }
  const read = (rules: object) =>
    cardSchema.parse({
      ...executableCombatCardFixture,
      enemies: executableCombatCardFixture.enemies.map((enemy) => ({
        ...enemy,
        combatRules: rules,
      })),
    })
  const sent = toInput(formFromCard(read(combatRules)))
  expect(sent).toHaveProperty('enemies.0.combatRules', combatRules)
  const { abilityPriority } = combatRules
  expect(toInput(formFromCard(read({ abilityPriority })))).toHaveProperty(
    'enemies.0.combatRules',
    { abilityPriority },
  )
})

it('REQ-302: preserva phases da leitura ao envio, no combate e no chefe final', () => {
  const phases = [
    { healthBelowPercent: 70, modifiers: { attack: 2, defense: -1 } },
    { healthBelowPercent: 30, abilityIds: ['bite'] },
  ]
  const enemies = executableCombatCardFixture.enemies.map((enemy) => ({
    ...enemy,
    phases,
  }))
  const combat = cardSchema.parse({ ...executableCombatCardFixture, enemies })
  expect(toInput(formFromCard(combat))).toHaveProperty(
    'enemies.0.phases',
    phases,
  )
  if (testDimensionFixture.type !== 'dimension') throw new Error('fixture')
  const dimension = cardSchema.parse({
    ...testDimensionFixture,
    completion: {
      ...testDimensionFixture.completion!,
      finalBoss: { title: 'Lich', flavorText: null, noEscape: true, enemies },
    },
  })
  expect(toInput(formFromCard(dimension))).toHaveProperty(
    'completion.finalBoss.enemies.0.phases',
    phases,
  )
  expect(
    toInput(formFromCard(cardSchema.parse(executableCombatCardFixture))),
  ).not.toHaveProperty('enemies.0.phases')
})

it('REQ-302: phases que não é lista JSON não forma CardInput; lista vazia vai à API', () => {
  const form = formFromCard(executableCombatCardFixture)
  if (form.type !== 'combatEvent') throw new Error('fixture')
  const withPhases = (phases: string) =>
    toInput({ ...form, enemies: form.enemies.map((e) => ({ ...e, phases })) })
  expect(withPhases('{}')).toBeNull()
  expect(withPhases('[')).toBeNull()
  expect(withPhases('[]')).toHaveProperty('enemies.0.phases', [])
  expect(withPhases('')).not.toHaveProperty('enemies.0.phases')
})
