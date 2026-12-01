import { describe, expect, it } from 'vitest'
import { formatComponent } from './modifierBreakdown'

describe('formatComponent', () => {
  it('REQ-151: add → "+3", "+3,15", "−2", "+0"; multiply → "×1,10"', () => {
    expect(formatComponent({ label: 'x', operation: 'add', amount: 3 })).toBe(
      '+3',
    )
    expect(
      formatComponent({ label: 'x', operation: 'add', amount: 3.15 }),
    ).toBe('+3,15')
    expect(formatComponent({ label: 'x', operation: 'add', amount: -2 })).toBe(
      '−2',
    )
    expect(formatComponent({ label: 'x', operation: 'add', amount: 0 })).toBe(
      '+0',
    )
    expect(
      formatComponent({ label: 'x', operation: 'multiply', amount: 1.1 }),
    ).toBe('×1,10')
    expect(
      formatComponent({ label: 'x', operation: 'multiply', amount: 1.2 }),
    ).toBe('×1,20')
  })
})
