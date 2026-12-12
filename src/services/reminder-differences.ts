import { ApiError } from './api-error'

export interface ReminderDifference {
  personId: string
  courseId: string
  expectedDeadline: string | null
  currentDeadline: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function deadline(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function differenceOf(value: unknown): ReminderDifference[] {
  if (!isRecord(value) || typeof value.personId !== 'string' || typeof value.courseId !== 'string') return []
  return [{ personId: value.personId, courseId: value.courseId, expectedDeadline: deadline(value.expectedDeadline), currentDeadline: deadline(value.currentDeadline) }]
}

export function reminderDifferencesOf(error: unknown): ReminderDifference[] {
  if (!(error instanceof ApiError)) return []
  return (error.extension('differences', Array.isArray) ?? []).flatMap(differenceOf)
}
