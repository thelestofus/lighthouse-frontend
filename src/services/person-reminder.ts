import type { Obligation } from './types/manager'
import type { ReminderCourse, ReminderDraft } from './types/ask'

export interface ReminderPerson {
  personId: string
  name: string
}

function isOpen(obligation: Obligation): boolean {
  return obligation.completedOn === null
}

export function defaultReminderDueBy(obligations: readonly Obligation[], referenceDate: string): string {
  const upcoming = obligations.filter((obligation) => isOpen(obligation) && obligation.dueDate >= referenceDate).map((obligation) => obligation.dueDate)
  return upcoming.length > 0 ? upcoming.reduce((nearest, date) => (date < nearest ? date : nearest)) : referenceDate
}

export function reminderCourses(obligations: readonly Obligation[], dueBy: string): ReminderCourse[] {
  const due = obligations.filter((obligation) => isOpen(obligation) && obligation.dueDate <= dueBy)
  const unique = due.filter((obligation, index) => due.findIndex((other) => other.courseId === obligation.courseId) === index)
  return unique.map((obligation) => ({ courseId: obligation.courseId, title: obligation.title, deadline: obligation.dueDate }))
}

export function personReminderDraft(person: ReminderPerson, courses: ReminderCourse[], dueBy: string, message: string): ReminderDraft {
  return { dueBy, message, recipients: [{ personId: person.personId, name: person.name, courses }] }
}
