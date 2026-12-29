import { describe, expect, it } from 'vitest'
import { resourceCatalog } from './resourceIcons'
import { actionCatalog, termCatalog } from './terms'

describe('T-384: textos de ajuda de acordo com as regras de 28/12/2026', () => {
  it('REQ-360: a ajuda de "Recuperar" cita as quatro opções', () => {
    for (const part of [
      'comprar cartas',
      'devolver a mão',
      'o descarte ao deck',
      'não mexer nas cartas',
    ])
      expect(actionCatalog.recover).toContain(part)
  })

  it('REQ-361: o deck de atributos diz que as cartas da mão reforçam ataques', () => {
    expect(termCatalog.attributeDeck.description).toContain('reforçam ataques')
    expect(resourceCatalog.attributeDeck.help.whatItDoes).toContain(
      'reforça ataques',
    )
  })

  it('REQ-362: os textos do Vigor citam a Técnica de classe entre os gastos', () => {
    for (const text of [
      termCatalog.vigor.description,
      resourceCatalog.vigor.help.whatItDoes,
    ])
      expect(text).toContain('Técnica de classe')
  })
})
