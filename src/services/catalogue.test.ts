import { describe, expect, it } from 'vitest'
import { durationMinutes, getCatalogue } from './catalogue'

describe('getCatalogue', () => {
  it('matches the catalogue board', async () => {
    const catalogue = await getCatalogue()
    expect(catalogue.courses).toHaveLength(385)
    expect(catalogue.pageSize).toBe(12)
    expect(catalogue.providers).toEqual(['IFCAM', 'LinkedIn', 'Pluralsight'])
    expect(catalogue.categories).toEqual(['Compliance', 'Strategic'])
    expect(catalogue.courses[0]).toMatchObject({ id: 'C00001', title: 'Data classification Microsoft 365', provider: 'IFCAM', costEur: 0 })
    expect(catalogue.suggestions.map((item) => item.courseId)).toEqual(['C00007', 'C00003', 'C00008', 'C00294', 'C00083'])
  })

  it('keeps missing durations as null and rounds minutes', async () => {
    const { courses } = await getCatalogue()
    expect(courses.filter((course) => course.durationHours === null)).toHaveLength(286)
    const missing = courses.find((course) => course.id === 'C00175')
    const known = courses.find((course) => course.id === 'C00339')
    expect(missing && durationMinutes(missing)).toBeNull()
    expect(known && durationMinutes(known)).toBe(122)
  })
})
