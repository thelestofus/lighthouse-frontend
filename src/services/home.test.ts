import { describe, expect, it } from 'vitest'
import { nextCards, startCards } from './home'
import type { EmployeeHome } from './home'

const home: EmployeeHome = {
  referenceDate: '2026-12-10',
  status: 'Non-Compliant',
  overdueCount: 2,
  start: [
    { courseId: 'C1', title: 'Ethics', durationHours: 0.25, catalogueRow: 1 },
    { courseId: 'C2', title: 'Security', durationHours: 0.5, catalogueRow: 2 },
  ],
  next: [
    { courseId: 'C2', title: 'Security', progress: 0, trainingStatus: 'Not Completed', due: '2024-10-31', overdue: true, state: 'Non-Compliant' },
    { courseId: 'C3', title: 'SQL', progress: 0, trainingStatus: 'Not Started', due: '2027-02-01', overdue: false, state: 'Compliant' },
    { courseId: 'C1', title: 'Ethics', progress: 0, trainingStatus: 'Not Completed', due: '2024-10-31', overdue: true, state: 'Non-Compliant' },
  ],
  deadline: { entryDate: '2024-09-01', due: '2024-10-31', initialDays: 60, hrRow: 1, mappingFile: 'mapping.csv' },
  catalogueFile: 'catalogue.csv',
}

describe('home cards', () => {
  it('shows the deadline state of a course to start once, at the top', () => {
    expect(startCards(home).map((card) => [card.courseId, card.state, card.due, card.overdue, card.durationHours])).toEqual([
      ['C1', 'Non-Compliant', '2024-10-31', true, 0.25],
      ['C2', 'Non-Compliant', '2024-10-31', true, 0.5],
    ])
    expect(nextCards(home).map((card) => card.courseId)).toEqual(['C3'])
  })
})
