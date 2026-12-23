import { expect, it } from 'vitest'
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
