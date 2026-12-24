import { describe, expect, it } from 'vitest'
import { zoneActionExamples, zoneActionHelp } from './zoneActionHelp'

describe('textos das ações de zona', () => {
  it('REQ-307: nenhum texto tem acento quebrado ("?" no meio ou no lugar de palavra)', () => {
    for (const text of [
      ...Object.values(zoneActionHelp),
      ...Object.values(zoneActionExamples),
    ])
      expect(text).not.toMatch(/\?\p{L}|\p{L}\?|\s\?\s/u)
  })
})
