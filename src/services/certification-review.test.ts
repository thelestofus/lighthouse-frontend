import { describe, expect, it } from 'vitest'
import { getCertificationReview } from './certification-review'

describe('getCertificationReview', () => {
  it('holds the representative certificate CERT010', async () => {
    const review = await getCertificationReview('CERT010')
    expect(review?.checks?.every((check) => check.matches)).toBe(true)
    expect(review?.phases.map((phase) => [phase.state, phase.from, phase.to])).toEqual([
      ['Compliant', '2026-01-10', '2026-10-01'],
      ['At Risk', '2026-10-02', '2026-12-01'],
      ['Non-Compliant', '2026-12-02', null],
    ])
    expect(review?.impact?.obligationsTotalAfter).toBe(8761)
    expect(review?.impact?.obligationRatePercent.toFixed(2)).toBe('9.77')
    expect(review?.initial.roleRelevant).toBe(true)
  })

  it('builds other certificates from the list row only', async () => {
    const review = await getCertificationReview('CERT001')
    expect(review?.checks).toBeNull()
    expect(review?.impact).toBeNull()
    expect(await getCertificationReview('CERT999')).toBeNull()
  })
})
