import { describe, expect, it } from 'vitest'
import { getCatalogueAdmin } from './catalogue-admin'

describe('getCatalogueAdmin', () => {
  it('matches the catalogue admin board', async () => {
    const data = await getCatalogueAdmin()
    expect(data.total).toBe(385)
    expect(data.activeCount).toBe(385)
    expect(data.missingDurationCount).toBe(286)
    expect(data.duplicateCourseCount).toBe(2)
    expect(data.courses[0]).toMatchObject({ id: 'C00001', line: 2, provider: 'IFCAM' })
    expect(data.missingByProvider).toEqual([
      { provider: 'IFCAM', missing: 0, total: 42 },
      { provider: 'LinkedIn', missing: 286, total: 286 },
      { provider: 'Pluralsight', missing: 0, total: 57 },
    ])
    expect(data.duplicateGroup?.courses.map((course) => [course.id, course.line])).toEqual([['C00186', 187], ['C00317', 318]])
    expect(data.nextCourseId).toBe('C00386')
  })
})
