import { describe, expect, it } from 'vitest'
import { getTrainingRequestDetail } from './training-request-detail'

describe('getTrainingRequestDetail', () => {
  it('holds the representative request R010', async () => {
    const detail = await getTrainingRequestDetail('R010')
    expect(detail?.request.person).toBe('Joao Barros')
    expect(detail?.catalogueCostEur).toBe(0)
    expect(detail?.catalogueRow).toBe(11)
    expect(detail?.requestRow).toBe(11)
    expect(detail?.otherRequests).toEqual([])
    expect(detail?.justification).toBe('Synthetic professional development request')
    expect(detail?.brief?.completedOn).toBe('2021-08-03')
    expect(detail?.steps.map((step) => [step.role, step.status, step.date])).toEqual([
      ['Manager', 'done', '2026-11-21'],
      ['Training', 'now', '2026-11-21'],
      ['Finance', 'locked', null],
    ])
  })

  it('builds other requests from the list row without brief or evidence', async () => {
    const detail = await getTrainingRequestDetail('R005')
    expect(detail?.brief).toBeNull()
    expect(detail?.completion).toBeNull()
    expect(detail?.justification).toBeNull()
    expect(detail?.hasRecord).toBe(false)
    expect(detail?.steps.map((step) => step.role)).toEqual(['Manager', 'Training'])
    expect(await getTrainingRequestDetail('R999')).toBeNull()
  })
})
