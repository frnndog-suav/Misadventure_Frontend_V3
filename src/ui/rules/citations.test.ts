import { describe, expect, it } from 'vitest'
import { splitRuleCitations } from './citations'

describe('splitRuleCitations', () => {
  it('REQ-226: separa a citação "README 24.3" do texto em volta', () => {
    expect(splitRuleCitations('Vale para boosters (README 24.3).')).toEqual([
      'Vale para boosters (',
      { section: '24.3' },
      ').',
    ])
  })

  it('REQ-226: cada seção de uma lista vira uma citação', () => {
    expect(
      splitRuleCitations('(README 5.1, 7.3) e (README 24.3 e 24.4)'),
    ).toEqual([
      '(',
      { section: '5.1' },
      ', ',
      { section: '7.3' },
      ') e (',
      { section: '24.3' },
      ' e ',
      { section: '24.4' },
      ')',
    ])
  })

  it('REQ-226: seção inteira e citação de apêndice', () => {
    expect(splitRuleCitations('(README 27, Apêndice B T1)')).toEqual([
      '(',
      { section: '27' },
      ', Apêndice B T1)',
    ])
    expect(splitRuleCitations('(README B.Q2)')).toEqual(['(README B.Q2)'])
  })

  it('REQ-226: texto sem citação volta inteiro', () => {
    expect(splitRuleCitations('Sem citação.')).toEqual(['Sem citação.'])
  })
})
