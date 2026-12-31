import { describe, expect, it } from 'vitest'
import { combatUpdateText } from './combatUpdateText'

const names: Record<string, string> = {
  boss: 'Lich',
  m1: 'Lia',
  m2: 'Theo',
  crush: 'Esmagar',
}
const name = (id: string) => names[id] ?? id
const base = { combatId: 'c', actorId: 'boss' }

it('REQ-303: textos de fase, anúncio e uso pelo inimigo', () => {
  expect(
    combatUpdateText({ ...base, type: 'combatPhaseEntered', phase: 2 }, name),
  ).toBe('Lich entrou na fase 2')
  expect(
    combatUpdateText(
      {
        ...base,
        type: 'combatAbilityAnnounced',
        abilityId: 'crush',
        targetIds: ['m1', 'm2'],
      },
      name,
    ),
  ).toBe('Lich anunciou Esmagar em Lia, Theo')
  expect(
    combatUpdateText(
      {
        ...base,
        type: 'combatAbilityUsed',
        abilityId: 'crush',
        equipmentSlot: null,
        mountAbility: false,
        amplifiedUnits: 0,
      },
      name,
    ),
  ).toBe('Lich usou Esmagar')
})

it.each([
  ['silenced', 'silenciado'],
  ['turnSkipped', 'perdeu o turno'],
  ['noTarget', 'nenhum alvo de pé'],
  ['unavailable', 'habilidade indisponível'],
] as const)('REQ-303: motivo do cancelamento %s', (reason, text) => {
  expect(
    combatUpdateText(
      {
        ...base,
        type: 'combatAnnouncementCanceled',
        abilityId: 'crush',
        reason,
      },
      name,
    ),
  ).toBe(`Lich · anúncio de Esmagar cancelado · ${text}`)
})

describe('REQ-344: textos das transições novas', () => {
  const name = (id: string) => ({ a: 'Lia', b: 'Lobo' })[id] ?? id
  const base = { combatId: 'c', actorId: 'a' }

  it.each([
    [
      {
        ...base,
        type: 'combatEffectActivated' as const,
        effectId: 'e',
        text: 'Estudar',
        cardId: null,
        targetIds: ['b'],
      },
      'Lia ativou Estudar',
    ],
    [
      {
        ...base,
        type: 'combatHealthChanged' as const,
        targetId: 'a',
        amount: 3,
        targetHealth: 20,
      },
      'Lia recuperou 3 de vida · 20 PV',
    ],
    [
      {
        ...base,
        type: 'combatHealthChanged' as const,
        targetId: 'b',
        amount: -2,
        targetHealth: 4,
      },
      'Lobo perdeu 2 de vida · 4 PV',
    ],
    [
      {
        ...base,
        type: 'combatEnemyInfoRevealed' as const,
        targetIds: ['b'],
        info: ['modifiers' as const, 'vigor' as const],
      },
      'Revelado: Modificadores, Vigor · Lobo',
    ],
  ])('REQ-344: %o', (update, text) => {
    expect(combatUpdateText(update, name)).toBe(text)
  })
})

it.each([
  [1, 'Lia reforçou o ataque em Lich com 1 carta · +60% de Ataque'],
  [2, 'Lia reforçou o ataque em Lich com 2 cartas · +60% de Ataque'],
])('REQ-361: texto do Reforço com %i carta(s)', (count, text) => {
  expect(
    combatUpdateText(
      {
        combatId: 'c',
        type: 'combatAttackBoosted',
        actorId: 'm1',
        targetId: 'boss',
        cards: Array.from({ length: count }, (_, i) => ({
          copyId: `f${i}`,
          cardId: 'fixture.strength-basic',
        })),
        bonusPercent: 60,
      },
      name,
    ),
  ).toBe(text)
})

describe('REQ-372: ouro do Ladrão', () => {
  it.each([
    [15, 10, 'Lia rolou 15 (precisava de 15) · +10 de ouro'],
    [9, 0, 'Lia rolou 9 (precisava de 15) · nenhum ouro'],
  ])('REQ-372: dado %i', (roll, gold, text) => {
    expect(
      combatUpdateText(
        {
          type: 'combatGoldRolled',
          combatId: 'c',
          memberId: 'a',
          text: 'Ladrão',
          roll,
          minimum: 15,
          gold,
        },
        () => 'Lia',
      ),
    ).toBe(text)
  })
})
