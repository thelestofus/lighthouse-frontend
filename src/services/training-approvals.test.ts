import { describe, expect, it } from 'vitest'
import { getTrainingApprovals } from './training-approvals'

describe('getTrainingApprovals', () => {
  it('matches the approvals board', async () => {
    const data = await getTrainingApprovals()
    expect(data.rows).toHaveLength(100)
    expect(data.waitingCount).toBe(20)
    expect(data.waitingPaidCount).toBe(10)
    expect(data.oldestWaitingSince).toBe('2026-11-21')
    expect(data.allSameWaitingSince).toBe(true)
    expect(data.waiting.map((row) => row.id).slice(0, 3)).toEqual(['R005', 'R010', 'R015'])
    expect(data.statuses).toEqual(['Waiting for Manager', 'Waiting for Training', 'Approved', 'Rejected by Training'])
    expect(data.businessUnits.waiting).toHaveLength(9)
  })

  it('derives the next step and waiting days', async () => {
    const { rows } = await getTrainingApprovals()
    const r010 = rows.find((row) => row.id === 'R010')
    const r001 = rows.find((row) => row.id === 'R001')
    expect(r010).toMatchObject({ kind: 'Paid', waitingDays: 19, next: { key: 'Then Finance' }, stateKey: 'Pending' })
    expect(r001?.next).toEqual({ key: 'Closed', closedOn: '2026-11-22' })
  })
})
