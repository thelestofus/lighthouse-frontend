import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { askAssistant } from './ask'
import { sendReminder } from './reminders'
import { ApiError } from './api'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json', ...headers } })
}

const base = {
  investigationId: 'i1',
  mode: 'deterministic',
  answer: 'First line.\n\nSecond line.',
  evidence: [{ label: 'Obligations', view: 'obligations', rowIds: ['1'], sourceRefs: ['HR.csv:3', 'HR.csv:4'] }],
  dataAsOf: '2026-12-10T00:00:00Z',
  conversationId: 'c1',
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('askAssistant', () => {
  it('streams a short narration independently of the visible draft only in spoken mode', async () => {
    const speech = 'Two exceptions. One needs review.'
    const events = [
      { type: 'speech', text: 'Two exceptions. ' },
      { type: 'speech', text: 'One needs review.' },
      { type: 'delta', text: base.answer },
      { type: 'answer', ...base, speech },
    ]
    fetchMock.mockResolvedValueOnce(new Response(events.map((event) => JSON.stringify(event)).join('\n'), {
      headers: { 'Content-Type': 'application/x-ndjson' },
    }))
    const onDraft = vi.fn()
    const onSpeech = vi.fn()
    const result = await askAssistant('Summarize', null, vi.fn(), null, { id: 'r', signal: new AbortController().signal, onDraft, onSpeech })
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ question: 'Summarize', spoken: true })
    expect(onSpeech.mock.calls.map(([text]) => text)).toEqual(['Two exceptions. ', speech, speech + ' '])
    expect(onDraft).toHaveBeenCalledExactlyOnceWith({ paragraphs: base.answer.split('\n'), charts: [] })
    expect(result.reply).toMatchObject({ speech, paragraphs: ['First line.', 'Second line.'] })
  })

  it('sends the scenario id only when one is given', async () => {
    fetchMock.mockImplementation(async () => json(base))
    await askAssistant('How many?', null, () => undefined, 'copy-2')
    await askAssistant('How many?', 'c1', () => undefined, null)
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ question: 'How many?', scenarioId: 'copy-2' })
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ question: 'How many?', conversationId: 'c1' })
  })

  it('keeps the turn id of the answer so it can be rated, and null when the server sends none', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...base, turnId: 't9' }))
    expect((await askAssistant('How many?', null)).turnId).toBe('t9')
    fetchMock.mockResolvedValueOnce(json(base))
    expect((await askAssistant('How many?', null)).turnId).toBeNull()
  })

  it('posts the question and maps answer, evidence and data date', async () => {
    fetchMock.mockResolvedValue(json(base))
    const { reply, conversationId } = await askAssistant('How many?', null)
    expect(conversationId).toBe('c1')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/assistant/questions')
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ question: 'How many?' })
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal)
    expect(reply).toEqual({ paragraphs: ['First line.', 'Second line.'], evidence: [{ label: 'Obligations', sources: ['HR.csv:3', 'HR.csv:4'] }], dataAsOf: '2026-12-10', reminder: null, decisions: [], followUps: [], charts: [] })
  })

  it('keeps a missing data date empty and ignores proposals other than reminders', async () => {
    fetchMock.mockResolvedValue(json({ ...base, dataAsOf: null, proposal: { type: 'CERTIFICATION_REVIEW' } }))
    expect((await askAssistant('q', null)).reply).toMatchObject({ dataAsOf: null, reminder: null, decisions: [] })
  })

  it('keeps up to three non-empty follow-up questions', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...base, followUps: [' Which are free? ', '', 3, 'Who is late?', 'When?', 'Extra'] }))
    expect((await askAssistant('q', null)).reply.followUps).toEqual(['Which are free?', 'Who is late?', 'When?'])
  })

  it('keeps valid charts with rows as objects or arrays and drops malformed ones', async () => {
    const charts = [
      { id: 'c1', type: 'bar', title: ' Overdue by unit ', unit: 'count', x: 'unit', y: ['overdue'], rows: [{ unit: 'Sales', overdue: '12' }, { unit: 'IT', overdue: 3 }], truncated: true },
      { id: 'c2', type: 'line', title: 'Hours', unit: 'weird', x: 'month', y: ['hours'], columns: ['month', 'hours'], rows: [['2026-11', 4.5], ['2026-12', null]] },
      { id: 'c1', type: 'bar', title: 'Duplicate', unit: 'count', x: 'unit', y: ['overdue'], rows: [{ unit: 'HR', overdue: 1 }] },
      { id: 'bad id', type: 'bar', title: 'Bad id', unit: 'count', x: 'a', y: ['b'], rows: [{ a: 'x', b: 1 }] },
      { id: 'c3', type: 'pie', title: 'Unknown type', unit: 'count', x: 'a', y: ['b'], rows: [{ a: 'x', b: 1 }] },
      { id: 'c4', type: 'bar', title: 'Missing column', unit: 'count', x: 'a', y: ['b'], columns: ['a'], rows: [['x']] },
      { id: 'c5', type: 'bar', title: 'No rows', unit: 'count', x: 'a', y: ['b'], rows: [] },
    ]
    fetchMock.mockResolvedValueOnce(json({ ...base, charts }))
    expect((await askAssistant('q', null)).reply.charts).toEqual([
      { id: 'c1', type: 'bar', title: 'Overdue by unit', unit: 'count', x: 'unit', y: ['overdue'], series: null, columns: ['unit', 'overdue'], rows: [['Sales', '12'], ['IT', 3]], truncated: true },
      { id: 'c2', type: 'line', title: 'Hours', unit: 'none', x: 'month', y: ['hours'], series: null, columns: ['month', 'hours'], rows: [['2026-11', 4.5], ['2026-12', null]], truncated: false },
    ])
  })

  it('maps a reminder proposal to a draft with courses and deadlines', async () => {
    const proposal = {
      type: 'REMINDER',
      dueBy: '2026-12-18',
      message: 'Hello',
      recipients: [{ personId: 'p1', displayName: 'Ana', courses: [{ obligationId: 'o', courseId: 'C1', title: 'Course', deadline: '2026-12-01', state: 'Non-Compliant', version: 1 }] }],
    }
    fetchMock.mockResolvedValue(json({ ...base, proposal }))
    expect((await askAssistant('remind', null)).reply.reminder).toEqual({
      dueBy: '2026-12-18',
      message: 'Hello',
      recipients: [{ personId: 'p1', name: 'Ana', courses: [{ courseId: 'C1', title: 'Course', deadline: '2026-12-01' }] }],
    })
  })

  it('sends the conversation id of an ongoing conversation', async () => {
    fetchMock.mockResolvedValue(json(base))
    await askAssistant('Next?', 'c1')
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ question: 'Next?', conversationId: 'c1' })
  })

  it('maps a request decisions proposal to rows with their stage and version', async () => {
    const proposal = { type: 'REQUEST_DECISIONS', stage: 'TRAINING', requests: [{ requestId: 'R1', personName: 'Ana', courseTitle: 'Ethics', costEur: 120, stage: 'TRAINING', version: 4 }] }
    fetchMock.mockResolvedValue(json({ ...base, proposal }))
    expect((await askAssistant('approve', null)).reply.decisions).toEqual([{ requestId: 'R1', personName: 'Ana', courseTitle: 'Ethics', costEur: 120, target: { stage: 'TRAINING', version: 4 } }])
  })

  it('rejects with the status of a 429 and a 503', async () => {
    fetchMock.mockResolvedValueOnce(json({ title: 'Too Many Requests' }, 429, { 'Retry-After': '7' }))
    await expect(askAssistant('q', null)).rejects.toMatchObject({ status: 429, retryAfterSeconds: 7 })
    fetchMock.mockResolvedValueOnce(json({ title: 'Service Unavailable' }, 503))
    await expect(askAssistant('q', null)).rejects.toBeInstanceOf(ApiError)
  })
})

describe('sendReminder', () => {
  it('posts the draft with the idempotency key and the expected deadlines', async () => {
    fetchMock.mockResolvedValue(json({}, 200))
    await sendReminder({
      idempotencyKey: 'key-12345',
      draft: { dueBy: '2026-12-18', message: 'Hello', recipients: [{ personId: 'p1', name: 'Ana', courses: [{ courseId: 'C1', title: 'T', deadline: '2026-12-01' }] }] },
    })
    const [path, init] = fetchMock.mock.calls[0] ?? []
    expect(path).toBe('/api/learning/reminders')
    expect(init?.method).toBe('POST')
    expect(init?.headers).toMatchObject({ 'Idempotency-Key': 'key-12345' })
    expect(JSON.parse(String(init?.body))).toEqual({ dueBy: '2026-12-18', message: 'Hello', recipients: [{ personId: 'p1', courseIds: ['C1'], expectedDeadlines: { C1: '2026-12-01' } }] })
  })
})
