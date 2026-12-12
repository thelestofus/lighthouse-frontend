import { describe, expect, it } from 'vitest'
import { getCourseAdminDetail } from './course-admin-detail'

describe('getCourseAdminDetail', () => {
  it('holds the representative course C00006', async () => {
    const detail = await getCourseAdminDetail('C00006')
    expect(detail?.course).toMatchObject({ title: 'SI MOOC SECURITY - PASS', line: 7 })
    expect(detail?.warningWindow).toEqual({ days: 15, kind: 'short' })
    expect(detail?.obligations?.countedAsCompliant).toBe(116)
    expect(detail?.obligations?.ratePercent?.toFixed(2)).toBe('9.32')
    expect(detail?.history.map((entry) => entry.kind)).toEqual(['descriptionGenerated', 'piforLinked', 'catalogueAdded'])
  })

  it('builds other courses from the list row only', async () => {
    const detail = await getCourseAdminDetail('C00001')
    expect(detail?.obligations).toBeNull()
    expect(detail?.description).toBeNull()
    expect(detail?.history).toHaveLength(1)
    expect(await getCourseAdminDetail('C99999')).toBeNull()
  })
})
