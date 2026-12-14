import { chartsOf } from '../lib/answerCharts'
import { ApiError, ASSISTANT_TIMEOUT_MS, apiFetch, statusError, timedOut } from './api'
import { dayOf } from './api-pages'
import type { ApiAskedAnswer, ApiAssistantAnswer, AskActivity, AskedReply, AskOutcome, AskProgress, AskReply, DecisionRequest, ReminderDraft } from './types/ask'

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

function decisionsOf(proposal: ApiAssistantAnswer['proposal']): DecisionRequest[] {
  if (proposal?.type !== 'REQUEST_DECISIONS') return []
  return proposal.requests.map((request) => ({
    requestId: request.requestId,
    personName: request.personName,
    courseTitle: request.courseTitle,
    costEur: request.costEur,
    target: { stage: request.stage, version: request.version },
  }))
}

const MAX_FOLLOW_UPS = 3

function followUpsOf(items: unknown): string[] {
  if (!Array.isArray(items)) return []
  return items.filter((item): item is string => typeof item === 'string' && item.trim() !== '').map((item) => item.trim()).slice(0, MAX_FOLLOW_UPS)
}

export function replyFromApi(answer: ApiAssistantAnswer): AskReply {
  return {
    paragraphs: answer.answer.split('\n').filter((line) => line.trim() !== ''),
    ...(typeof answer.speech === 'string' && answer.speech.trim() ? { speech: answer.speech.trim() } : {}),
    evidence: answer.evidence.map((item) => ({ label: item.label, sources: item.sourceRefs })),
    dataAsOf: dayOf(answer.dataAsOf),
    reminder: reminderOf(answer.proposal),
    decisions: decisionsOf(answer.proposal),
    followUps: followUpsOf(answer.followUps),
    charts: chartsOf(answer.charts),
    ...(answer.ifcamSync ? { ifcamSync: answer.ifcamSync } : {}),
  }
}

const QUESTIONS_PATH = '/api/learning/assistant/questions'
const NDJSON = 'application/x-ndjson'
const ACTIVITIES: readonly AskActivity[] = ['list_views', 'describe_view', 'run_sql', 'build_chart', 'build_report', 'review_certification_files', 'get_ifcam_sync', 'run_ifcam_sync']
const OUTCOMES: readonly AskOutcome[] = ['success', 'rejected', 'failed']

function progressOf(event: Record<string, unknown>): AskProgress {
  const activity = ACTIVITIES.find((candidate) => candidate === event.activity) ?? 'other'
  const outcome = OUTCOMES.find((candidate) => candidate === event.outcome) ?? 'failed'
  const elapsedMs = typeof event.elapsedMs === 'number' ? event.elapsedMs : 0
  return { activity, outcome, elapsedMs }
}

function askedOf(answer: ApiAskedAnswer): AskedReply {
  return { reply: replyFromApi(answer), conversationId: answer.conversationId, turnId: answer.turnId ?? null }
}

async function* lines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n')
    buffer = parts.pop() ?? ''
    yield* parts.filter((line) => line.trim() !== '')
  }
  if (buffer.trim() !== '') yield buffer
}

export type AskDraft = Pick<AskReply, 'paragraphs' | 'charts'>

interface AskRequest {
  id: string
  signal: AbortSignal
  onDraft?: (draft: AskDraft) => void
  onSpeech?: (speech: string) => void
}

async function readStream(response: Response, onProgress: (progress: AskProgress) => void, correlationId: string, request?: AskRequest): Promise<AskedReply> {
  const fail = (status: number) => statusError(status, 'The assistant could not answer', QUESTIONS_PATH, correlationId)
  if (!response.body) throw fail(503)
  let text = ''
  let speech = ''
  let charts: AskDraft['charts'] = []
  try {
    for await (const line of lines(response.body)) {
      request?.signal.throwIfAborted()
      const event = JSON.parse(line) as Record<string, unknown>
      if (event.type === 'progress') onProgress(progressOf(event))
      if (event.type === 'speech' && typeof event.text === 'string' && request?.onSpeech) {
        speech += event.text
        request.onSpeech(speech)
      }
      if (event.type === 'delta' && typeof event.text === 'string' && request?.onDraft) {
        if (!text && speech) request.onSpeech?.(speech + ' ')
        text += event.text
        if (event.charts) charts = chartsOf(event.charts)
        request.onDraft({ paragraphs: text.split('\n'), charts })
      }
      if (event.type === 'answer') return askedOf(event as unknown as ApiAskedAnswer)
      if (event.type === 'error') throw fail(typeof event.status === 'number' ? event.status : 503)
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'TimeoutError') throw timedOut(QUESTIONS_PATH, correlationId)
    throw fail(503)
  }
  throw fail(503)
}

function questionBody(question: string, conversationId: string | null, scenarioId: string | null, spoken: boolean): string {
  return JSON.stringify({ question, ...(conversationId === null ? {} : { conversationId }), ...(scenarioId === null ? {} : { scenarioId }), ...(spoken ? { spoken } : {}) })
}

export async function cancelQuestion(id: string): Promise<void> {
  await apiFetch(`${QUESTIONS_PATH}/${id}/cancel`, { method: 'POST', timeoutMs: 2000 })
}

export async function askAssistant(
  question: string,
  conversationId: string | null,
  onProgress: (progress: AskProgress) => void = () => undefined,
  scenarioId: string | null = null,
  request?: AskRequest,
): Promise<AskedReply> {
  const correlationId = request?.id ?? crypto.randomUUID()
  const response = await apiFetch(QUESTIONS_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: `${NDJSON}, application/json` },
    body: questionBody(question, conversationId, scenarioId, !!request?.onSpeech),
    timeoutMs: ASSISTANT_TIMEOUT_MS,
    signal: request?.signal,
    correlationId,
  })
  if (!response.headers.get('Content-Type')?.includes(NDJSON)) return askedOf((await response.json()) as ApiAskedAnswer)
  return readStream(response, onProgress, correlationId, request)
}
