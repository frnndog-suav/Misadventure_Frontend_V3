import { describe, expect, it } from 'vitest'
import type { Ability, Card } from '../../api/catalog'
import type { Direction } from '../../api/catalog'
import type { Effect } from '../../api/effects'
import {
  healingPotionFixture,
  howlingWolvesFixture,
  plowHorseFixture,
  runeAxeFixture,
  shortSwordFixture,
  strengthBasicFixture,
  testDimensionFixture,
  whisperingGroveFixture,
  woundedTravelerFixture,
} from '../../mocks/catalogFixtures'
import { abilityBlock, cardFace } from './cardFace'

function zone(overrides: Partial<Extract<Card, { type: 'zone' }>>): Card {
  if (whisperingGroveFixture.type !== 'zone') throw new Error('fixture')
  return { ...whisperingGroveFixture, ...overrides }
}

describe('cardFace', () => {
  it('REQ-196: equipamento — categoria e etiquetas, modificadores e raridade como vieram', () => {
    const face = cardFace(shortSwordFixture)
    expect(face.title).toBe('Espada Curta')
    expect(face.subtitle).toBe('Arma · espada')
    expect(face.rarity).toBe('common')
    expect(face.peak).toBe(0)
    expect(face.modifiersLine).toBeUndefined()
    expect(face.modifierIcons).toEqual([{ modifier: 'attack', value: 2 }])
    expect(face.refinement).toEqual({
      maxLevel: 10,
      materials: [{ cardId: 'fixture.iron-ore', quantity: 1 }],
    })
    expect(face.enchantmentText).toBe(
      'Slot 1: Elemento · a partir de Refino +2',
    )
    expect(face.effectText ?? '').not.toContain('Refino')
    expect(face.flavorText).toBeUndefined()
  })

  it('REQ-220 / REQ-237: projeta os dados da habilidade e preserva o texto legado', () => {
    if (shortSwordFixture.type !== 'equipment') throw new Error('fixture')
    const face = cardFace({
      ...shortSwordFixture,
      abilities: [
        {
          id: 'a1',
          name: 'Golpe Rúnico',
          text: 'Causa dano.',
          form: 'targeted',
          element: null,
          cost: [
            { kind: 'payGold', amount: 3 },
            { kind: 'spendVigor', amount: 2 },
          ],
          power: 5,
          effects: [],
          cooldown: 2,
          timing: 'combat',
          classRestriction: [],
          usesPerTurn: 1,
          target: 'opponent',
          duration: null,
          channel: null,
        },
        { name: 'Antiga', text: 'Só texto.' },
      ],
    })
    expect(face.abilities).toEqual([
      {
        name: 'Golpe Rúnico',
        vigorCost: '2 Vigor',
        timing: 'Em combate',
        timingIcon: 'combat',
        power: 'Poder 5',
        text: 'Causa dano.',
        form: { id: 'targeted', label: 'Direcionada' },
        recharge: 2,
      },
      { name: 'Antiga', text: 'Só texto.' },
    ])
    expect(face.effectText ?? '').not.toContain('Golpe Rúnico')
    expect(face.refinement?.maxLevel).toBe(10)
  })

  it.each([
    { cost: [], vigorCost: '0 Vigor' },
    {
      cost: [
        {
          kind: 'spendVigor',
          amount: { base: 'halfVigor', multiplier: 1, minimum: 0 },
        },
      ] as const,
      vigorCost: 'Vigor variável',
    },
  ])(
    'REQ-243: exibe recarga zero, omite o ícone de momento livre e mostra $vigorCost',
    ({ cost, vigorCost }) => {
      if (shortSwordFixture.type !== 'equipment') throw new Error('fixture')
      const face = cardFace({
        ...shortSwordFixture,
        abilities: [
          {
            id: 'a1',
            name: 'Passo',
            text: 'Move.',
            form: 'passive',
            element: null,
            cost: [...cost],
            power: null,
            effects: [],
            cooldown: 0,
            timing: 'both',
            classRestriction: [],
            usesPerTurn: 1,
            target: 'self',
            duration: null,
            channel: null,
          },
        ],
      })
      expect(face.abilities?.[0]).toEqual({
        name: 'Passo',
        vigorCost,
        timing: 'A qualquer momento',
        recharge: 0,
        text: 'Move.',
        form: { id: 'passive', label: 'Passiva' },
      })
    },
  )

  it('REQ-196: equipamento com Pico exigido leva o valor ao cabeçalho', () => {
    if (shortSwordFixture.type !== 'equipment') throw new Error('fixture')
    expect(cardFace({ ...shortSwordFixture, peakRequirement: 30 }).peak).toBe(
      30,
    )
  })

  it('REQ-196: zona — "Zona {Tipo} · {Local}", ações, sem raridade e sem flavor', () => {
    const face = cardFace(whisperingGroveFixture)
    expect(face.subtitle).toBe('Florestal · Terras Selvagens')
    expect(face.zoneActions).toEqual(['Iniciar evento'])
    expect(face.rarity).toBeUndefined()
    expect(face.flavorText).toBeUndefined()
    expect(face.peak).toBe(0)
  })

  it('REQ-239: mantém as ações de zona na ordem recebida', () => {
    const face = cardFace(
      zone({ zoneActions: ['useVault', 'startEvent', 'scavenge'] }),
    )

    expect(face.zoneActions).toEqual([
      'Usar cofre',
      'Iniciar evento',
      'Vasculhar',
    ])
    expect(face.modifiersLine).toBeUndefined()
    expect(cardFace(zone({ zoneActions: [] })).zoneActions).toEqual([])
  })

  it('REQ-196: zona — efeitos com polaridade em texto e serviços da zona', () => {
    const face = cardFace(
      zone({
        effects: [
          {
            trigger: null,
            cost: [],
            activation: [],
            duration: { kind: 'immediate' },
            text: 'Esquiva +1 nesta zona.',
            polarity: 'positive',
          },
        ],
        market: { stock: [], singles: false, mounts: [] },
        blacksmith: { enchantments: [] },
      }),
    )
    expect(face.effectText).toBe(
      '[Positivo] Esquiva +1 nesta zona.\nMercado\nFerreiro',
    )
  })

  it('REQ-196 e REQ-193: setas da zona nos lados gravados (arrowSides)', () => {
    const arrows = (arrowSides: Direction[]) =>
      cardFace(zone({ connectionArrows: arrowSides.length, arrowSides }))
        .zoneArrows
    expect(arrows(['north'])).toEqual({
      top: true,
      right: false,
      bottom: false,
      left: false,
    })
    expect(arrows(['east', 'west'])).toEqual({
      top: false,
      right: true,
      bottom: false,
      left: true,
    })
    expect(arrows(['east', 'south'])).toEqual({
      top: false,
      right: true,
      bottom: true,
      left: false,
    })
    expect(arrows(['south', 'west'])).toEqual({
      top: false,
      right: false,
      bottom: true,
      left: true,
    })
    expect(arrows(['north', 'east', 'south', 'west'])).toEqual({
      top: true,
      right: true,
      bottom: true,
      left: true,
    })
  })

  it('REQ-196: só a zona tem setas', () => {
    expect(cardFace(shortSwordFixture).zoneArrows).toBeUndefined()
  })

  it('REQ-252: evento de combate — criatura e categoria; sem faixa rolante nem caixa de texto', () => {
    const face = cardFace(howlingWolvesFixture)
    expect(face.subtitle).toBe('Lobo · Comum')
    expect(face.modifiersLine).toBeUndefined()
    expect(face.effectText).toBeUndefined()
    expect(face.abilities).toBeUndefined()
    expect(face.flavorText).toBeUndefined()
    expect(face.rarity).toBeUndefined()
  })

  it('REQ-245: evento aleatório — só título e arte; sem caixa de texto', () => {
    const face = cardFace(woundedTravelerFixture)
    expect(face.title).toBe('Viajante Ferido')
    expect(face.subtitle).toBe('')
    expect(face.modifiersLine).toBeUndefined()
    expect(face.effectText).toBeUndefined()
    expect(face.flavorText).toBeUndefined()
  })

  it('REQ-221: atributo — sem caixa de texto; os atributos fornecidos viram ícones com nome', () => {
    if (strengthBasicFixture.type !== 'attribute') throw new Error('fixture')
    const face = cardFace({
      ...strengthBasicFixture,
      attributes: ['strength', 'wisdom'],
      flavorText: 'Sabor.',
    })
    expect(face.title).toBe('Força')
    expect(face.subtitle).toBe('básico')
    expect(face.modifiersLine).toBeUndefined()
    expect(face.effectText).toBeUndefined()
    expect(face.flavorText).toBeUndefined()
    expect(face.attributeIcons).toEqual([
      { id: 'strength', label: 'Força' },
      { id: 'wisdom', label: 'Sabedoria' },
    ])
    expect(face.rarity).toBe('common')
  })

  it('REQ-228: atributo sem arte usa a arte padrão com os ícones; com arte, não', () => {
    if (strengthBasicFixture.type !== 'attribute') throw new Error('fixture')
    const noArt = { ...strengthBasicFixture, imageUrl: null }
    expect(cardFace(noArt).standardArt).toEqual(['strength'])
    expect(
      cardFace({
        ...noArt,
        attributeKind: 'synergy',
        attributes: ['strength', 'wisdom'],
      }).standardArt,
    ).toEqual(['strength', 'wisdom'])
    expect(
      cardFace({ ...noArt, imageUrl: 'https://x/arte.webp' }).standardArt,
    ).toBeUndefined()
  })

  it.each([
    ['basic', 'básico'],
    ['synergy', 'sinérgico'],
    ['enhanced', 'aprimorado'],
  ] as const)(
    'REQ-235: atributo %s — a linha inferior preserva o subtipo "%s"',
    (attributeKind, subtitle) => {
      if (strengthBasicFixture.type !== 'attribute') throw new Error('fixture')
      const face = cardFace({ ...strengthBasicFixture, attributeKind })
      expect(face.title).toBe('Força')
      expect(face.subtitle).toBe(subtitle)
    },
  )

  it('REQ-196: item — categoria e etiquetas', () => {
    const face = cardFace(healingPotionFixture)
    expect(face.subtitle.startsWith('Consumíveis')).toBe(true)
    expect(face.modifiersLine).toBeUndefined()
  })

  it('REQ-242: entrega a categoria do item ao frame', () => {
    expect(cardFace(healingPotionFixture).artBackground).toBe('consumable')
  })

  it('REQ-242: entrega o fundo de montaria ao frame (D-154)', () => {
    expect(cardFace(plowHorseFixture).artBackground).toBe('mount')
  })

  it('REQ-196: dimensão — ordem no subtítulo e zona de conclusão', () => {
    const face = cardFace(testDimensionFixture)
    expect(face.subtitle).toBe('Ordem #1')
    expect(face.modifiersLine).toBe('Conclusão: Mina Velha')
  })

  describe('REQ-263: leitura do equipamento', () => {
    function equipment(
      overrides: Partial<Extract<Card, { type: 'equipment' }>>,
    ): Card {
      if (shortSwordFixture.type !== 'equipment') throw new Error('fixture')
      return { ...shortSwordFixture, ...overrides }
    }

    it('REQ-277: lista classes antes das especializações e aceita só especializações', () => {
      const specializationRestriction = [
        {
          classId: 'warrior' as const,
          specializationId: 'knight',
          name: 'Cavaleiro',
        },
      ]
      expect(
        cardFace(
          equipment({ classRestriction: ['mage'], specializationRestriction }),
        ).classText,
      ).toContain('Mago e Cavaleiro (Guerreiro)')
      expect(
        cardFace(equipment({ classRestriction: [], specializationRestriction }))
          .classText,
      ).toContain('Cavaleiro (Guerreiro)')
    })

    it('REQ-263: uma classe usa o singular', () => {
      expect(
        cardFace(equipment({ classRestriction: ['bard'] })).classText,
      ).toBe('Apenas a classe Bardo pode usar este equipamento.')
    })

    it('REQ-263: várias classes usam o plural com "e" antes da última', () => {
      expect(
        cardFace(equipment({ classRestriction: ['cleric', 'bard', 'mage'] }))
          .classText,
      ).toBe(
        'Apenas as classes Clérigo, Bardo e Mago podem usar este equipamento.',
      )
      expect(
        cardFace(equipment({ classRestriction: ['cleric', 'bard'] })).classText,
      ).toBe('Apenas as classes Clérigo e Bardo podem usar este equipamento.')
    })

    it('REQ-263: sem restrição de classe, sem texto', () => {
      expect(
        cardFace(equipment({ classRestriction: [] })).classText,
      ).toBeUndefined()
    })

    it('REQ-263: efeitos sem [Buff]/[Debuff], com o tom da marcação', () => {
      const effect: Omit<Effect, 'text' | 'mark'> = {
        trigger: null,
        cost: [],
        activation: [],
        duration: { kind: 'immediate' },
      }
      const face = cardFace(
        equipment({
          effects: [
            { ...effect, text: '+8 de Reflexão', mark: 'buff' },
            { ...effect, text: '-3 de Defesa', mark: 'debuff' },
          ],
          blocksShield: true,
        }),
      )
      expect(face.effects).toEqual([
        { text: '+8 de Reflexão', tone: 'buff' },
        { text: '-3 de Defesa', tone: 'debuff' },
      ])
      // REQ-268: o texto do escudo diz o que acontece.
      expect(face.effectText).toBe('Não pode ser usado junto com um escudo.')
    })
  })

  describe('REQ-272: descrição da habilidade', () => {
    const ability: Extract<Ability, { id: string }> = {
      id: 'a1',
      name: 'Estouro',
      text: 'Recupera 30 de vida.',
      form: 'targeted',
      element: null,
      cost: [],
      power: null,
      effects: [],
      cooldown: 1,
      timing: 'both',
      classRestriction: [],
      usesPerTurn: 1,
      target: 'self',
      duration: null,
      channel: null,
    }

    it.each(['self', 'ally', 'opponent', 'allOpponents'] as const)(
      'REQ-272: %s fica na descrição',
      (target) => {
        const face = abilityBlock({ ...ability, target })
        expect(face).not.toHaveProperty('target')
        expect(face.text).toBe(ability.text)
      },
    )

    it('REQ-276: mostra o nome da especialização na restrição de uso da habilidade', () => {
      expect(
        abilityBlock({
          ...ability,
          specializationRestriction: [
            {
              classId: 'warrior',
              specializationId: 'guardian',
              name: 'Guardião',
            },
          ],
        }),
      ).toMatchObject({
        restrictionText:
          'Apenas a especialização Guardião pode usar esta habilidade.',
      })
    })
    it('REQ-272: separa a marca da habilidade e de Amplificar e preserva ambiguidades', () => {
      const buff: Effect = {
        trigger: null,
        cost: [],
        activation: [],
        duration: { kind: 'immediate' },
        text: '15% menos Vigor',
        mark: 'buff',
      }
      const debuff: Effect = { ...buff, mark: 'debuff', text: '-3 de Defesa' }
      const amplify = {
        unitCost: [],
        maxUnits: 1,
        powerPerUnit: 0,
        effectsPerUnit: [debuff],
        text: debuff.text,
      }
      expect(
        abilityBlock({ ...ability, text: buff.text, effects: [buff], amplify }),
      ).toMatchObject({ tone: 'buff', amplifyTone: 'debuff' })
      expect(
        abilityBlock({ ...ability, effects: [buff, debuff] }).tone,
      ).toBeUndefined()
      expect(
        abilityBlock({ ...ability, effects: [buff, { ...buff, mark: null }] })
          .tone,
      ).toBeUndefined()
    })
  })
})

describe('abilityBlock (REQ-269)', () => {
  if (runeAxeFixture.type !== 'equipment') throw new Error('fixture')
  const withAmplify = runeAxeFixture.abilities[0]
  if (!withAmplify || !('id' in withAmplify)) throw new Error('fixture')

  it('REQ-269: copia amplify.text do backend em amplifyText', () => {
    expect(abilityBlock(withAmplify).amplifyText).toBe(
      withAmplify.amplify?.text,
    )
  })

  it.each([{ amplify: null }, { amplify: undefined }])(
    'REQ-269: sem amplify (%o) nada aparece',
    (override) => {
      expect(
        'amplifyText' in abilityBlock({ ...withAmplify, ...override }),
      ).toBe(false)
    },
  )

  it('REQ-269: habilidade legada (só texto) não tem amplifyText', () => {
    expect('amplifyText' in abilityBlock({ name: 'Antiga', text: 'x' })).toBe(
      false,
    )
  })
})
