import { openDeadlinesOf } from './manager.ts'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const MIN_KEY = 8
const MAX_KEY = 64
const MAX_MESSAGE = 1000
const MAX_RECIPIENTS = 50
const MAX_PER_HOUR = 5
const HOUR_MS = 3_600_000
const MAX_SIZE = 100

export const REMINDER_DUE_BY = '2026-12-18'

const COURSES = [
  { courseId: 'C00012', title: "L'Ethique & Vous – Ethics & You", deadline: '2021-03-17' },
  { courseId: 'C00007', title: 'Tous acteurs de notre sécurité - Everyone is responsible for our security', deadline: '2021-03-17' },
]

export const DIRECT_REPORTS = [
  { personId: 'ab45c3cd-d775-4202-878d-f8f8b913b1e8', displayName: 'Goncalo Gomes' },
  { personId: 'b257281f-f5bf-489e-bef8-833f3da545c2', displayName: 'Raquel Esteves' },
  { personId: 'bab8e1b5-ec2b-4f2f-bb83-9520e281befd', displayName: 'Leonor Iglesias' },
]

export function reminderProposal() {
  return {
    type: 'REMINDER',
    dueBy: REMINDER_DUE_BY,
    message: `Hello, this is a reminder that you have training courses due by ${REMINDER_DUE_BY}. Please complete them before the deadline.`,
    recipients: DIRECT_REPORTS.map((person) => ({
      ...person,
      courses: COURSES.map((course, index) => ({ obligationId: `${person.personId}-${course.courseId}`, ...course, state: 'Non-Compliant', version: index + 1 })),
    })),
  }
}

interface RecipientCommand {
  personId: string
  courseIds: string[]
  expectedDeadlines: Record<string, string>
}

interface ReminderCommand {
  dueBy: string
  message: string
  recipients: RecipientCommand[]
}

interface StoredReminder {
  id: string
  dueBy: string
  message: string
  createdAt: string
  recipients: { personId: string; courseIds: string[] }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function recipientOf(value: unknown): RecipientCommand | null {
  if (!isRecord(value) || typeof value.personId !== 'string') return null
  const { courseIds, expectedDeadlines } = value
  if (!Array.isArray(courseIds) || courseIds.length === 0 || !courseIds.every((id) => typeof id === 'string')) return null
  return { personId: value.personId, courseIds, expectedDeadlines: isRecord(expectedDeadlines) ? (expectedDeadlines as Record<string, string>) : {} }
}

function parse(body: Buffer): ReminderCommand | null {
  try {
    const value: unknown = JSON.parse(body.toString('utf8'))
    if (!isRecord(value) || typeof value.dueBy !== 'string' || typeof value.message !== 'string' || !Array.isArray(value.recipients)) return null
    const message = value.message.trim()
    const recipients = value.recipients.map(recipientOf)
    const valid = message.length > 0 && message.length <= MAX_MESSAGE && recipients.length > 0 && recipients.length <= MAX_RECIPIENTS
    return valid && recipients.every((recipient) => recipient !== null) ? { dueBy: value.dueBy, message, recipients } : null
  } catch {
    return null
  }
}

function currentDeadlineOf(personId: string, courseId: string, dueBy: string): string | null {
  const deadline = DIRECT_REPORTS.some((person) => person.personId === personId)
    ? COURSES.find((candidate) => candidate.courseId === courseId)?.deadline
    : openDeadlinesOf(personId)?.get(courseId)
  return deadline !== undefined && deadline <= dueBy ? deadline : null
}

function isDirectReport(personId: string): boolean {
  return DIRECT_REPORTS.some((person) => person.personId === personId) || openDeadlinesOf(personId) !== null
}

interface DeadlineDifference {
  personId: string
  courseId: string
  expectedDeadline: string | null
  currentDeadline: string | null
}

function differencesOf(command: ReminderCommand): DeadlineDifference[] {
  return command.recipients.flatMap((recipient) =>
    recipient.courseIds.flatMap((courseId) => {
      const currentDeadline = currentDeadlineOf(recipient.personId, courseId, command.dueBy)
      const expectedDeadline = recipient.expectedDeadlines[courseId] ?? null
      const changed = currentDeadline === null || (expectedDeadline !== null && expectedDeadline !== currentDeadline)
      return changed ? [{ personId: recipient.personId, courseId, expectedDeadline, currentDeadline }] : []
    }),
  )
}

export function createReminderRoutes(): MockRoute[] {
  const sent: StoredReminder[] = []
  const replies = new Map<string, MockReply>()

  const retryAfterOf = (now: number): number => {
    const oldest = sent.at(-MAX_PER_HOUR)
    return oldest ? Math.max(1, Math.ceil((Date.parse(oldest.createdAt) + HOUR_MS - now) / 1000)) : 1
  }

  const send = (request: MockRequest): MockReply => {
    const key = request.headers['idempotency-key']
    if (typeof key !== 'string' || key.length < MIN_KEY || key.length > MAX_KEY) return { status: 400, body: 'The Idempotency-Key header must have 8 to 64 characters.' }
    const replay = replies.get(key)
    if (replay) return replay
    const command = parse(request.body)
    if (!command) return { status: 400, body: 'The reminder is invalid.' }
    if (command.recipients.some((recipient) => !isDirectReport(recipient.personId))) return { status: 404, body: 'Person not found.' }
    const differences = differencesOf(command)
    if (differences.length > 0) return { status: 409, body: 'The deadlines changed since the reminder was prepared.', extensions: { differences } }
    const now = Date.now()
    if (sent.filter((item) => Date.parse(item.createdAt) > now - HOUR_MS).length >= MAX_PER_HOUR) return { status: 429, body: 'You sent too many reminders. Try again later.', headers: { 'Retry-After': String(retryAfterOf(now)) } }
    const reminder: StoredReminder = {
      id: crypto.randomUUID(),
      dueBy: command.dueBy,
      message: command.message,
      createdAt: new Date(now).toISOString(),
      recipients: command.recipients.map((recipient) => ({ personId: recipient.personId, courseIds: recipient.courseIds })),
    }
    sent.push(reminder)
    const reply: MockReply = { status: 201, body: reminder }
    replies.set(key, reply)
    return reply
  }

  const list = (request: MockRequest): MockReply => {
    const size = Math.min(Math.max(Number(request.url.searchParams.get('size') ?? 20), 1), MAX_SIZE)
    const index = Math.max(Number(request.url.searchParams.get('page') ?? 0), 0)
    const items = [...sent].reverse()
    return { status: 200, body: { items: items.slice(index * size, (index + 1) * size), page: index, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) } }
  }

  return [
    { method: 'POST', pattern: '/api/learning/reminders', roles: ['manager'], handle: send },
    { method: 'GET', pattern: '/api/learning/reminders/sent', roles: ['manager'], handle: list },
  ]
}

export const reminderRoutes: MockRoute[] = createReminderRoutes()
