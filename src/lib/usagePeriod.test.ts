import { describe, expect, it } from 'vitest'
import { checkUsageRange, periodRange } from './usagePeriod'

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

describe('checkUsageRange', () => {
  it('accepts a custom range of up to 92 days ending today at the latest', () => {
    expect(checkUsageRange({ from: '2026-09-12', to: '2026-12-12' }, '2026-12-12')).toBeNull()
    expect(checkUsageRange({ from: '2026-12-01', to: '2026-12-01' }, '2026-12-12')).toBeNull()
  })

  it('names what is wrong with the range', () => {
    expect(checkUsageRange({ from: '2026-12-10', to: '2026-12-01' }, '2026-12-12')).toBe('order')
    expect(checkUsageRange({ from: '2026-12-01', to: '2026-12-13' }, '2026-12-12')).toBe('future')
    expect(checkUsageRange({ from: '2026-09-11', to: '2026-12-12' }, '2026-12-12')).toBe('tooLong')
  })
})
