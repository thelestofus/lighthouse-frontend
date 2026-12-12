import { apiFetch } from './api'
import type { ReminderDraft } from './types/ask'

export interface ReminderCommand {
  draft: ReminderDraft
  idempotencyKey: string
}

function bodyOf({ draft }: ReminderCommand): string {
  return JSON.stringify({
    dueBy: draft.dueBy,
    message: draft.message,
    recipients: draft.recipients.map((recipient) => ({
      personId: recipient.personId,
      courseIds: recipient.courses.map((course) => course.courseId),
      expectedDeadlines: Object.fromEntries(recipient.courses.map((course) => [course.courseId, course.deadline])),
    })),
  })
}

export async function sendReminder(command: ReminderCommand): Promise<void> {
  await apiFetch('/api/learning/reminders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': command.idempotencyKey },
    body: bodyOf(command),
  })
}
