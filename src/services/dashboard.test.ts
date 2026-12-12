import { describe, expect, it } from 'vitest'
import { getDashboard, scopeFromText } from './dashboard'

describe('getDashboard', () => {
  it('holds the company headline and the KPI evidence of the board', async () => {
    const { scope } = await getDashboard('all')
    expect(scope.headline).toMatchObject({ rate: 4.18, people: 52, population: 1244, hoursToClear: 5299, nonCompliant: 1192 })
    const rate = scope.kpis.find((kpi) => kpi.key === 'rate')
    expect(rate).toMatchObject({ value: 50, unit: 'percent' })
    expect(rate?.rows).toEqual([
      { label: 'Numerator', value: 20, digits: 0 },
      { label: 'Denominator', value: 40, digits: 0 },
    ])
    expect((await getDashboard('cacib')).scope.status?.missingHours).toBe(89)
  })

  it('keeps the business unit rows in board order with N/A as null', async () => {
    const { businessUnits } = await getDashboard()
    expect(businessUnits).toHaveLength(16)
    expect(businessUnits[0]).toMatchObject({ name: 'CACIB', compliantRate: 7.1, compliant: 13, determinable: 183, hoursPerNonCompliant: 3.43 })
    expect(businessUnits[15]).toMatchObject({ name: 'Unknown', compliantRate: null, hoursToClear: null })
  })
})

describe('scopeFromText', () => {
  it('turns a text that names CACIB into the CACIB scope', () => {
    expect(scopeFromText('CACIB people this year')).toBe('cacib')
    expect(scopeFromText('everyone in Paris')).toBeNull()
  })
})
