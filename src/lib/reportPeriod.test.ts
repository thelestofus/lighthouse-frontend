import { describe, expect, it } from 'vitest'
import { reportRange } from './reportPeriod'

describe('reportRange', () => {
  it('sends no dates for all time', () => {
    expect(reportRange('all', '2026-12-12')).toBeNull()
  })

  it('covers the last 12 months up to today, today included', () => {
    expect(reportRange('year', '2026-12-12')).toEqual({ from: '2025-12-13', to: '2026-12-12' })
    expect(reportRange('year', '2027-01-01')).toEqual({ from: '2026-01-02', to: '2027-01-01' })
  })

  it('covers the last 90 days up to today, today included', () => {
    expect(reportRange('quarter', '2026-12-12')).toEqual({ from: '2026-09-14', to: '2026-12-12' })
  })
})
