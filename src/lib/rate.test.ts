import { describe, expect, it } from 'vitest'
import { unitTotals } from './businessUnits'
import { createFormatter } from './format'
import { rateText, unitsReference } from './rate'

const fmt = createFormatter('en')
const unit = { id: 'u', name: 'U', activePeople: 3, compliantRate: null, compliant: 0, determinable: 0, hoursToClear: null, hoursPerNonCompliant: null }

describe('rates with a zero denominator', () => {
  it('has no total rate when no business unit has a determinable person', () => {
    expect(unitTotals([unit, unit]).rate).toBeNull()
    expect(unitTotals([{ ...unit, compliant: 1, determinable: 4 }]).rate).toBe(25)
  })

  it('renders N/A instead of a number for a null rate', () => {
    expect(rateText(null, fmt, 'N/A')).toBe('N/A')
    expect(rateText(25, fmt, 'N/A')).toBe('25.00%')
  })

  it('draws no reference line without a rate', () => {
    const t = (key: string, ...values: string[]) => key.replace('{0}', values[0] ?? '')
    expect(unitsReference(null, fmt, t)).toBeUndefined()
    expect(unitsReference(25, fmt, t)).toEqual({ value: 25, label: 'All business units: 25.00%' })
  })
})
