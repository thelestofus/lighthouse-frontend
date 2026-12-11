import { describe, expect, it } from 'vitest'
import { getAudit } from './audit'

describe('getAudit', () => {
  it('keeps the 30 entries newest first as in the board', async () => {
    const { entries, initial } = await getAudit()
    expect(entries).toHaveLength(30)
    expect(entries[0]).toMatchObject({ id: initial.entryId, date: '2026-12-11', time: '10:42', actor: 'Adriana Ramos', role: 'Manager', period: 'Last 7 days' })
    expect(entries[3]).toMatchObject({ date: '2026-12-02', time: null, actor: 'System', actorNote: 'Applied once per MovementID', sourceRow: 'M000' })
    expect(entries[29]).toMatchObject({ event: 'Request R055 created', after: '0 EUR' })
  })
})
