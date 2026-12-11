import { describe, expect, it } from 'vitest'
import { getApprovals } from './approvals'

describe('getApprovals', () => {
  it('counts the requests that wait for the manager like the heading', async () => {
    const approvals = await getApprovals()
    expect(approvals.rows).toHaveLength(9)
    expect(approvals.rows.map((row) => row.id)).toEqual(['R088', 'R101', 'R005', 'R054', 'R055', 'R074', 'R086', 'R096', 'R100'])
    expect(approvals.waiting).toBe(2)
    expect(approvals.decided).toBe(7)
    expect(approvals.oldestWaitingSince).toBe('2026-11-20')
  })

  it('keeps raw values for the rows and their evidence', async () => {
    const { rows } = await getApprovals()
    expect(rows[0]).toMatchObject({ person: 'Vasco Henriques', provider: 'LinkedIn', durationHours: null, cost: { amount: 150, currency: 'EUR' }, waitingDays: 20 })
    expect(rows[0].document).toMatchObject({ kind: 'quote', fileName: 'quote-R088.pdf' })
    expect(rows[1]).toMatchObject({ type: 'Certification', renews: 'CERT005', waitingDays: 2 })
    expect(rows[2]).toMatchObject({ durationHours: 0.75, lastDecision: { by: 'Manager', outcome: 'approved', date: '2026-11-21' }, document: null })
  })
})
