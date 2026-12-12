import { describe, expect, it } from 'vitest'
import type { Formatter } from '../../lib/format'
import type { ReminderCourse } from '../../services/types/ask'
import { reminderMessage } from './reminderMessage'

const t = (key: string, ...values: (string | number)[]) => key.replace(/\{(\d+)\}/g, (_, index: string) => String(values[Number(index)]))
const fmt = { date: (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` } as Formatter

function courses(count: number): ReminderCourse[] {
  return Array.from({ length: count }, (_, index) => ({ courseId: `C${index}`, title: `Course ${index + 1}`, deadline: '2026-11-01' }))
}

describe('reminderMessage', () => {
  it('names the only course', () => {
    expect(reminderMessage(courses(1), '2026-12-20', t, fmt)).toBe('You have a training to complete by 20/12/2026: Course 1.')
  })

  it('joins two courses with and', () => {
    expect(reminderMessage(courses(2), '2026-12-20', t, fmt)).toBe('You have two trainings to complete by 20/12/2026: Course 1 and Course 2.')
  })

  it('counts four courses and starts with the first three', () => {
    expect(reminderMessage(courses(4), '2026-12-20', t, fmt)).toBe('You have 4 trainings to complete by 20/12/2026. Start with Course 1, Course 2 and Course 3.')
  })

  it('is empty without courses', () => {
    expect(reminderMessage([], '2026-12-20', t, fmt)).toBe('')
  })
})
