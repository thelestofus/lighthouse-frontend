import { describe, expect, it } from 'vitest'
import { getFinanceApprovals } from './finance-approvals'

describe('getFinanceApprovals', () => {
  it('reproduces the heading and the empty inbox of the board', async () => {
    const data = await getFinanceApprovals()
    expect(data.rows).toHaveLength(20)
    expect(data.rows[0]).toMatchObject({ id: 'R002', person: 'Pedro Almeida Luar', businessUnit: 'Corporate Services' })
    expect(data.decidedApproved).toBe(20)
    expect(data.decidedTotal).toEqual({ amount: 3000, currency: 'EUR' })
    expect(data.decidedDates).toEqual(['2026-11-23'])
    expect(data.inbox).toEqual({ waitingForFinance: 0, paidWithTraining: 10, paidWithManagers: 10 })
  })
})
