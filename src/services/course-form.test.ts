import { describe, expect, it } from 'vitest'
import { getCourseForm } from './course-form'

describe('getCourseForm', () => {
  it('returns the empty add form', async () => {
    const form = await getCourseForm(null)
    expect(form?.mode).toBe('add')
    expect(form?.initial).toMatchObject({ title: '', cost: '0', active: true })
    expect(form?.providers).toEqual(['IFCAM', 'LinkedIn', 'Pluralsight'])
    expect(form?.categories).toEqual(['Compliance', 'Strategic'])
    expect(form?.nextCourseId).toBe('C00386')
    expect(form?.candidates).toHaveLength(385)
  })

  it('prefills the edit form with course C00006', async () => {
    const form = await getCourseForm('C00006')
    expect(form?.mode).toBe('edit')
    expect(form?.initial).toMatchObject({ title: 'SI MOOC SECURITY - PASS', durationHours: '1', durationMinutes: '8', descriptionOrigin: 'generated' })
    expect(form?.pifor?.obligations).toBe(1244)
    expect(await getCourseForm('C99999')).toBeNull()
  })
})
