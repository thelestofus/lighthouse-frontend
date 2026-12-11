import { describe, expect, it } from 'vitest'
import { getCourseDetail } from './course-detail'

describe('getCourseDetail', () => {
  it('returns the representative record of the board', async () => {
    const detail = await getCourseDetail('C00175')
    expect(detail?.course).toMatchObject({ title: 'Project Management Foundations: Budgets', providerContentId: '4312094', status: 'Active', durationHours: null })
    expect(detail?.record?.obligation).toMatchObject({ assignmentId: 'A0175', dueDate: '2026-12-15', daysLeft: 5, warningDays: 15 })
    expect(detail?.record?.timeline.map((entry) => entry.kind)).toEqual(['Today', 'Due date', 'Overdue if not completed'])
    expect(detail?.similar.map((course) => course.id)).toEqual(['C00339', 'C00199', 'C00081'])
  })

  it('builds another course from the catalogue row only', async () => {
    const detail = await getCourseDetail('C00001')
    expect(detail?.course).toMatchObject({ id: 'C00001', provider: 'IFCAM', providerContentId: null })
    expect(detail?.record).toBeNull()
    expect(detail?.similar).toEqual([])
  })

  it('returns null for an unknown course', async () => {
    expect(await getCourseDetail('C99999')).toBeNull()
  })
})
