import { describe, expect, it } from 'vitest'
import { aiSimulationKeys, fieldHelp, valueGroups } from './configHelp'

describe('REQ-162: tabela de grupos e textos de ajuda', () => {
  const grouped: string[] = [
    ...valueGroups.flatMap(({ keys }) => keys),
    ...aiSimulationKeys,
  ]

  it('REQ-162: cada chave numérica está em exatamente um grupo (ou na aba "IA")', () => {
    expect(new Set(grouped).size).toBe(grouped.length)
    expect([...grouped].sort()).toEqual(Object.keys(fieldHelp).sort())
  })

  it('REQ-162: cada chave tem texto de ajuda não vazio', () => {
    for (const [key, text] of Object.entries(fieldHelp))
      expect(text.trim(), key).not.toBe('')
  })
})
