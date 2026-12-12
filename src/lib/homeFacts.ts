import type { EmployeeHome } from '../services/home'
import { startHours } from '../services/home'
import type { ExplanationFacts } from '../services/types/insights'
import type { Formatter } from './format'

export const DEADLINE_QUESTION = 'Why is one deadline from 2024?'

export function deadlineFacts(home: EmployeeHome, fmt: Formatter): ExplanationFacts {
  const { deadline } = home
  return {
    question: DEADLINE_QUESTION,
    facts: [
      { label: 'Entry date', value: fmt.date(deadline.entryDate) },
      { label: 'Initial deadline rule', value: `Entry date + ${deadline.initialDays} days, because no IFCAM registration end exists for these courses` },
      { label: 'Due date', value: fmt.date(deadline.due) },
      { label: 'Reference date', value: fmt.date(home.referenceDate) },
      { label: 'Overdue trainings', value: String(home.overdueCount) },
      ...home.start.map((course) => ({ label: 'Course to start', value: `${course.title} (${fmt.duration(course.durationHours)})` })),
      { label: 'Time for the courses to start', value: fmt.duration(startHours(home)) },
    ],
  }
}
