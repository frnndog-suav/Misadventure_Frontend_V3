import { describe, expect, it } from 'vitest'
import { playerClassSchema } from '../api/catalog'
import { classStyle, specializationStyle } from './classTypography'

const fonts = {
  warrior: 'Cinzel',
  mage: 'Almendra Display',
  rogue: 'IM Fell English SC',
  cleric: 'Uncial Antiqua',
  ranger: 'MedievalSharp',
  druid: 'Macondo',
  monk: 'Marcellus SC',
  bard: 'Berkshire Swash',
  alchemist: 'Fondamento',
  artificer: 'Germania One',
  warlock: 'Pirata One',
  sorcerer: 'Eagle Lake',
} as const

describe('REQ-292: tipografia por classe', () => {
  it('REQ-292: cada uma das 12 classes tem a sua fonte', () => {
    for (const c of playerClassSchema.options) {
      expect(classStyle(c).fontFamily).toContain(`'${fonts[c]}'`)
    }
  })

  it('REQ-292: a especialização usa a fonte da classe com uma variação própria', () => {
    const knight = specializationStyle('warrior', 'knight')
    expect(knight.fontFamily).toBe(classStyle('warrior').fontFamily)
    expect(knight).not.toEqual(classStyle('warrior'))
    expect(specializationStyle('warrior', 'barbarian')).not.toEqual(knight)
  })

  it('REQ-292: especialização com id desconhecido usa o estilo da classe', () => {
    expect(specializationStyle('mage', 'nao-existe')).toEqual(
      classStyle('mage'),
    )
  })
})
