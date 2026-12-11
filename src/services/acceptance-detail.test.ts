import { describe, expect, it } from 'vitest'
import { getAcceptanceDetail } from './acceptance-detail'

describe('getAcceptanceDetail', () => {
  it('returns the representative case AT03 with its evidence', async () => {
    const view = await getAcceptanceDetail('AT03')
    expect(view?.summary).toMatchObject({ area: 'IFCAM directory', result: 'Failed' })
    expect(view?.detail?.failure.emptyManagerPeople).toBe(487)
    expect(view?.detail?.then).toHaveLength(9)
    expect(view?.detail?.previews.changes.rows).toHaveLength(6)
    expect(view?.detail?.history.map((item) => item.date)).toEqual(['2026-12-11', '2026-12-10'])
  })

  it('builds other cases from the list row without a detail record', async () => {
    const view = await getAcceptanceDetail('AT01')
    expect(view).toMatchObject({ detail: null, summary: { area: 'Training assignment', result: 'Passed' } })
  })

  it('returns null for an unknown case', async () => {
    expect(await getAcceptanceDetail('AT99')).toBeNull()
  })
})
