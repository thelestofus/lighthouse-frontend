import { describe, expect, it } from 'vitest'
import { defaultReminderDueBy, personReminderDraft, reminderCourses } from './person-reminder'
import type { Obligation } from './types/manager'

function obligation(courseId: string, dueDate: string, completedOn: string | null = null): Obligation {
  return {
    id: `o-${courseId}-${dueDate}`,
    courseId,
    title: `Course ${courseId}`,
    kind: 'Mandatory',
    provider: 'IFCAM',
    durationHours: 1,
    dueDate,
    completedOn,
    daysUntilDue: null,
    deadlineOrigin: '',
    state: 'Non-Compliant',
    explanation: '',
    source: '',
  }
}

const REFERENCE = '2026-12-12'

describe('defaultReminderDueBy', () => {
  it('is the nearest open deadline that is not in the past', () => {
    const items = [obligation('A', '2026-11-01'), obligation('B', '2026-12-30'), obligation('C', '2026-12-20'), obligation('D', '2026-12-13', '2026-12-01')]
    expect(defaultReminderDueBy(items, REFERENCE)).toBe('2026-12-20')
  })

  it('is the reference date when everything is overdue or nothing is open', () => {
    expect(defaultReminderDueBy([obligation('A', '2026-11-01')], REFERENCE)).toBe(REFERENCE)
    expect(defaultReminderDueBy([], REFERENCE)).toBe(REFERENCE)
  })
})

describe('reminderCourses', () => {
  it('keeps open obligations that are overdue or due by the date, with their current deadline', () => {
    const items = [obligation('A', '2026-11-01'), obligation('B', '2026-12-20'), obligation('C', '2026-12-30'), obligation('D', '2026-11-05', '2026-11-06')]
    expect(reminderCourses(items, '2026-12-20')).toEqual([
      { courseId: 'A', title: 'Course A', deadline: '2026-11-01' },
      { courseId: 'B', title: 'Course B', deadline: '2026-12-20' },
    ])
  })

  it('lists a course once', () => {
    expect(reminderCourses([obligation('A', '2026-11-01'), obligation('A', '2026-11-09')], '2026-12-20')).toEqual([{ courseId: 'A', title: 'Course A', deadline: '2026-11-01' }])
  })

  it('is empty when nothing qualifies', () => {
    expect(reminderCourses([obligation('A', '2026-12-30')], '2026-12-20')).toEqual([])
  })
})

describe('personReminderDraft', () => {
  it('has exactly one recipient', () => {
    const courses = reminderCourses([obligation('A', '2026-11-01')], '2026-12-20')
    expect(personReminderDraft({ personId: 'p1', name: 'Ana' }, courses, '2026-12-20', 'Hi')).toEqual({
      dueBy: '2026-12-20',
      message: 'Hi',
      recipients: [{ personId: 'p1', name: 'Ana', courses }],
    })
  })
})
