import { describe, expect, it } from 'vitest'
import { partyBlacksmithFixture } from '../../mocks/blacksmithFixtures'
import { bladeOfDuskFixture } from '../../mocks/catalogFixtures'
import { equipmentStateSuffix } from './equipmentState'

const ember =
  partyBlacksmithFixture.members[0]!.player.blacksmith!.enchantments[0]!
    .enchantment
const applied = (active: boolean) => ({
  enchantment: ember,
  zoneId: 'fixture.gray-harbor',
  slotIndex: 0,
  active,
})
const standard = {
  refinement: 0,
  enchantments: [],
  primaryModifierIndex: 0,
  realigned: false,
  repairMarks: 0,
  broken: false,
}

it('REQ-264: duas cópias preservam a ordem da carta e têm principais independentes', () => {
  expect(
    equipmentStateSuffix(
      { ...standard, primaryModifierIndex: 1, realigned: true },
      bladeOfDuskFixture,
    ),
  ).toBe(', Principal: Precisão, Realinhado')
  expect(equipmentStateSuffix(standard, bladeOfDuskFixture)).toBe(
    ', Principal: Ataque',
  )
})

describe('REQ-79: sufixo do estado do equipamento', () => {
  it('REQ-79: estado padrão ou ausente não acrescenta nada', () => {
    expect(equipmentStateSuffix(standard)).toBe('')
    expect(equipmentStateSuffix(null)).toBe('')
    expect(equipmentStateSuffix(undefined)).toBe('')
  })

  it('REQ-79: ordem "+{refinement}", "quebrado", "Reparado ×{n}", "encantamentos: …"; "(desligado)" só com active false', () => {
    expect(
      equipmentStateSuffix({
        ...standard,
        refinement: 3,
        broken: true,
        repairMarks: 1,
        enchantments: [applied(false), applied(true)],
      }),
    ).toBe(
      ' +3, quebrado, Reparado ×1, encantamentos: Fio de Brasa (desligado), Fio de Brasa',
    )
  })

  it('REQ-79: sem refino, o primeiro item vem depois de vírgula', () => {
    expect(equipmentStateSuffix({ ...standard, repairMarks: 2 })).toBe(
      ', Reparado ×2',
    )
  })
})
