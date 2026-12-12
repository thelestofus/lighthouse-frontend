import { ASSISTANT_TIMEOUT_MS, apiJson } from './api'
import { dayOf } from './api-pages'
import type { ApiAssistantAnswer, AskReply, ReminderDraft } from './types/ask'

function reminderOf(proposal: ApiAssistantAnswer['proposal']): ReminderDraft | null {
  if (proposal?.type !== 'REMINDER') return null
  return {
    dueBy: proposal.dueBy,
    message: proposal.message,
    recipients: proposal.recipients.map((recipient) => ({
      personId: recipient.personId,
      name: recipient.displayName,
      courses: recipient.courses.map((course) => ({ courseId: course.courseId, title: course.title, deadline: course.deadline })),
    })),
  }
}

export function replyFromApi(answer: ApiAssistantAnswer): AskReply {
  return {
    paragraphs: answer.answer.split('\n').filter((line) => line.trim() !== ''),
    evidence: answer.evidence.map((item) => ({ label: item.label, sources: item.sourceRefs })),
    dataAsOf: dayOf(answer.dataAsOf),
    reminder: reminderOf(answer.proposal),
  }
}

export async function askAssistant(question: string): Promise<AskReply> {
  const answer = await apiJson<ApiAssistantAnswer>('/api/learning/assistant/questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    timeoutMs: ASSISTANT_TIMEOUT_MS,
  })
  return replyFromApi(answer)
}
