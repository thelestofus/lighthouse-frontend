import { describe, expect, it } from 'vitest'
import { periodRange } from './usagePeriod'

describe('periodRange', () => {
  it('counts the days back from today, today included', () => {
    expect(periodRange('today', '2026-12-12')).toEqual({ from: '2026-12-12', to: '2026-12-12' })
    expect(periodRange('week', '2026-12-12')).toEqual({ from: '2026-12-06', to: '2026-12-12' })
    expect(periodRange('month', '2026-12-12')).toEqual({ from: '2026-11-13', to: '2026-12-12' })
  })

  it('crosses month and year boundaries', () => {
    expect(periodRange('week', '2027-01-03')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  })
})
