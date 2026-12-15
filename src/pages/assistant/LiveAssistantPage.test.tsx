import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))
vi.mock('../../components/Charts/echartsRuntime', () => ({ init: () => ({ setOption: () => undefined, resize: () => undefined, dispose: () => undefined }) }))

import { Route, Routes } from 'react-router'
import { HISTORY_PANEL_KEY } from '../../hooks/useHistoryPanel'
import { renderWithProviders } from '../../test/render'
import EmployeeAssistant from '../employee/Assistant'
import FinanceAssistant from '../finance/Assistant'
import ManagerAssistant from '../manager/Assistant'
import TrainingAssistant from '../training/Assistant'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json', ...headers } })
}

const answer = {
  investigationId: 'i',
  mode: 'deterministic',
  answer: 'You have 3 overdue trainings.',
  evidence: [{ label: 'Obligations on the reference date', view: 'obligations', rowIds: [], sourceRefs: ['HR.csv:1'] }],
  dataAsOf: '2026-12-10T00:00:00Z',
}

const proposal = {
  type: 'REMINDER',
  dueBy: '2026-12-18',
  message: 'Please finish your courses.',
  recipients: [
    { personId: 'p1', displayName: 'Ana Costa', courses: [{ obligationId: 'o1', courseId: 'C1', title: 'Ethics', deadline: '2026-12-01', state: 'Non-Compliant', version: 1 }] },
    { personId: 'p2', displayName: 'Rui Duarte', courses: [{ obligationId: 'o2', courseId: 'C1', title: 'Ethics', deadline: '2026-12-02', state: 'Non-Compliant', version: 1 }] },
  ],
}

const emptyPage = { items: [], page: 0, size: 20, totalItems: 0, totalPages: 1 }
const conversationsPath = '/api/learning/assistant/conversations'
let conversationPage: () => Response = () => json(emptyPage)
let conversationDetails: Record<string, Response> = {}

function routedFetch(input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> {
  const path = String(input)
  if (path.startsWith(`${conversationsPath}?`)) return Promise.resolve(conversationPage())
  if (path.startsWith(`${conversationsPath}/`)) return Promise.resolve(conversationDetails[path.slice(conversationsPath.length + 1)] ?? json({ title: 'Not Found' }, 404))
  return fetchMock(input, init)
}

function streamed() {
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined
  const body = new ReadableStream<Uint8Array>({ start: (started) => (controller = started) })
  const encoder = new TextEncoder()
  return {
    response: new Response(body, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } }),
    send: (event: unknown) => controller?.enqueue(encoder.encode(`${JSON.stringify(event)}\n`)),
    end: () => controller?.close(),
  }
}

function progress(activity: string, outcome: string, elapsedMs: number) {
  return { type: 'progress', activity, outcome, elapsedMs }
}

function stepTexts(): string[] {
  return within(screen.getByRole('list', { name: 'Assistant activity' })).getAllByRole('listitem').map((item) => item.textContent ?? '')
}

function summary(id: string, title: string, updatedAt: string) {
  return { id, title, createdAt: updatedAt, updatedAt }
}

function posts(path: string) {
  return fetchMock.mock.calls.filter(([url, init]) => url === path && init?.method === 'POST')
}

const PAGES = { Employee: EmployeeAssistant, Manager: ManagerAssistant, Finance: FinanceAssistant }

async function ask(role: 'Employee' | 'Manager' | 'Finance', text: string) {
  const user = userEvent.setup()
  const Page = PAGES[role]
  await renderWithProviders(<Page />, { role })
  await user.type(await screen.findByRole('textbox'), `${text}{Enter}`)
  return user
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-20T12:00:00Z'))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', routedFetch)
  conversationPage = () => json(emptyPage)
  conversationDetails = {}
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
})

describe('Assistant activity in api mode', () => {
  it.each(['button', 'Escape', 'send'])('interrupts a pending turn with %s and keeps the previous conversation', async (method) => {
    const path = '/api/learning/assistant/questions'
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c1' }))
      .mockResolvedValueOnce(stream.response)
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json({ ...answer, answer: 'Replacement result.', conversationId: 'c1' }))
    const user = await ask('Employee', 'First question')
    expect(await screen.findByText(/You have 3 overdue trainings/)).toBeInTheDocument()
    const input = screen.getByRole('textbox')
    await user.type(input, 'Discard this{Enter}')
    await screen.findByRole('button', { name: 'Stop Rocky' })
    stream.send({ type: 'delta', text: 'Partial result' })
    expect(await screen.findByText('Partial result')).toBeInTheDocument()
    const init = posts(path)[1][1]
    const id = new Headers(init?.headers).get('X-Correlation-Id')
    await user.type(input, 'Replacement')
    if (method === 'button') await user.click(screen.getByRole('button', { name: 'Stop Rocky' }))
    if (method === 'Escape') await user.keyboard('{Escape}')
    expect(input).toHaveValue('Replacement')
    await user.keyboard('{Enter}')
    expect(await screen.findByText('Replacement result.')).toBeInTheDocument()
    expect(init?.signal?.aborted).toBe(true)
    expect(posts(`${path}/${id}/cancel`)).toHaveLength(1)
    expect(JSON.parse(String(posts(path)[2][1]?.body))).toEqual({ question: 'Replacement', conversationId: 'c1' })
    await act(async () => {
      stream.send(progress('run_sql', 'success', 4200))
      stream.send({ ...answer, type: 'answer', answer: 'Stale result.', conversationId: 'wrong' })
      stream.end()
    })
    expect(screen.queryByText('Discard this')).toBeNull()
    expect(screen.queryByText('Partial result')).toBeNull()
    expect(screen.queryByText('Stale result.')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('First question')).toBeInTheDocument()
  })

  it('renders Markdown as text arrives and replaces the draft with the final answer', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    await ask('Employee', 'What is overdue?')
    stream.send({ type: 'delta', text: 'You have **3' })
    expect(await screen.findByText('Writing the answer')).toBeInTheDocument()
    stream.send({ type: 'delta', text: '** overdue trainings.' })
    expect((await screen.findByText('3')).tagName).toBe('STRONG')
    expect(screen.queryByText('How I got this')).toBeNull()
    stream.send({ type: 'answer', ...answer, conversationId: 'c1' })
    stream.end()
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.queryByText('Writing the answer')).toBeNull()
    expect(screen.queryByText('3')).toBeNull()
  })

  it('asks for a stream and shows each real step as it arrives, grouping repeats', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    await ask('Employee', 'What is overdue?')
    expect(await screen.findByText('Question sent')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Working…'])
    const [, init] = posts('/api/learning/assistant/questions')[0] ?? []
    expect(new Headers(init?.headers).get('Accept')).toBe('application/x-ndjson, application/json')

    stream.send(progress('list_views', 'success', 400))
    expect(await screen.findByText('Sources identified')).toBeInTheDocument()
    stream.send(progress('describe_view', 'success', 900))
    stream.send(progress('describe_view', 'success', 1600))
    stream.send(progress('run_sql', 'rejected', 2100))
    stream.send(progress('run_sql', 'success', 3400))
    expect(await screen.findByText('Query finished')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Sources identified0.4 s', 'Structure checked×21.6 s', 'Query refused2.1 s', 'Query finished3.4 s', 'Working…'])
    expect(screen.getByRole('status')).toHaveTextContent('Looking through your data')
  })

  it('shows the answer and folds the activity into a summary with the real duration', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    let now = 1_000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    const user = await ask('Employee', 'What is overdue?')
    stream.send(progress('run_sql', 'success', 1200))
    await screen.findByText('Query finished')
    now = 21_400
    stream.send({ type: 'answer', ...answer, conversationId: 'c1' })
    stream.end()

    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    const toggle = screen.getByText('Answered in 20.4 s · 1 step')
    expect(toggle.closest('details')).not.toHaveAttribute('open')
    expect(toggle.compareDocumentPosition(screen.getByText('You have 3 overdue trainings.')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await user.click(toggle)
    expect(toggle.closest('details')).toHaveAttribute('open')
    expect(stepTexts()).toEqual(['Question sent', 'Query finished1.2 s'])
  })

  it('keeps the steps and the retry after a timeout in the stream', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response).mockResolvedValueOnce(json({ ...answer, conversationId: 'c1' }))
    const user = await ask('Employee', 'Slow one')
    stream.send(progress('list_views', 'success', 300))
    stream.send(progress('run_sql', 'failed', 61_000))
    stream.send({ type: 'error', status: 504 })
    stream.end()

    expect(await screen.findByText('The assistant did not answer in time. Nothing was changed. Try again.')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Sources identified0.3 s', 'Query failed61.0 s'])
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
  })

  it('names the chart steps', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    await ask('Manager', 'Chart overdue by unit')
    stream.send(progress('build_chart', 'rejected', 800))
    stream.send(progress('build_chart', 'success', 2100))
    stream.send(progress('build_chart', 'failed', 3300))
    expect(await screen.findByText('Chart failed')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Chart refused0.8 s', 'Chart built2.1 s', 'Chart failed3.3 s', 'Working…'])
  })

  it('names the report steps', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    await ask('Manager', 'Team dashboard')
    stream.send(progress('build_report', 'rejected', 700))
    stream.send(progress('build_report', 'success', 4200))
    stream.send(progress('build_report', 'failed', 5100))
    expect(await screen.findByText('Report failed')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Report refused0.7 s', 'Report built4.2 s', 'Report failed5.1 s', 'Working…'])
  })

  it('treats a stream that ends without an answer as unavailable', async () => {
    const stream = streamed()
    fetchMock.mockResolvedValueOnce(stream.response)
    await ask('Employee', 'Cut')
    stream.send(progress('list_views', 'success', 300))
    stream.end()

    expect(await screen.findByText('The assistant is not available right now. Nothing was changed. Try again in a moment.')).toBeInTheDocument()
    expect(stepTexts()).toEqual(['Question sent', 'Sources identified0.3 s'])
  })
})

describe('Assistant in api mode', () => {
  it('shows a calm loading state while the answer is pending, then the answer, evidence and data date', async () => {
    let finish: (response: Response) => void = () => undefined
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)))
    await ask('Employee', 'What is overdue?')
    expect(await screen.findByText('Looking through your data')).toBeInTheDocument()
    expect(screen.getByText('What is overdue?')).toBeInTheDocument()
    finish(json(answer))
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.getByText('Data as of 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Obligations on the reference date · 1 records')).toBeInTheDocument()
    expect(screen.queryByText('Looking through your data')).not.toBeInTheDocument()
  })

  it('keeps earlier questions and answers when a second question is asked', async () => {
    fetchMock.mockResolvedValueOnce(json(answer)).mockResolvedValueOnce(json({ ...answer, answer: 'Two are due soon.' }))
    const user = await ask('Employee', 'What is overdue?')
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    await user.type(screen.getByRole('textbox'), 'Anything due next week?{Enter}')
    expect(await screen.findByText('Two are due soon.')).toBeInTheDocument()
    expect(screen.getByText('What is overdue?')).toBeInTheDocument()
    expect(screen.getByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.getByText('Anything due next week?')).toBeInTheDocument()
  })

  it('replaces the suggested questions with the follow-ups of the latest answer and asks one on click', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ ...answer, followUps: ['Which Java courses are free?', 'Which take under 2 hours?'] }))
      .mockResolvedValueOnce(json({ ...answer, answer: 'Four are free.' }))
    const user = await ask('Employee', 'Java courses I can enrol in?')
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    const chips = screen.getByRole('group', { name: 'Suggested questions' })
    expect(within(chips).getAllByRole('button').map((chip) => chip.textContent)).toEqual(['Which Java courses are free?', 'Which take under 2 hours?'])
    await user.click(within(chips).getByRole('button', { name: 'Which Java courses are free?' }))
    expect(await screen.findByText('Four are free.')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Suggested questions' })).getAllByRole('button').map((chip) => chip.textContent)).toEqual(['Which take under 2 hours?'])
  })

  it('retries a failed question in place without losing the earlier answer', async () => {
    fetchMock.mockResolvedValueOnce(json(answer)).mockResolvedValueOnce(json({ title: 'Service Unavailable' }, 503)).mockResolvedValueOnce(json({ ...answer, answer: 'Two are due soon.' }))
    const user = await ask('Employee', 'What is overdue?')
    await screen.findByText('You have 3 overdue trainings.')
    await user.type(screen.getByRole('textbox'), 'Anything due next week?{Enter}')
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Two are due soon.')).toBeInTheDocument()
    expect(screen.getByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.getAllByText('Anything due next week?')).toHaveLength(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the wait time of a 429', async () => {
    fetchMock.mockResolvedValue(json({ title: 'Too Many Requests' }, 429, { 'Retry-After': '12' }))
    await ask('Employee', 'Again')
    expect(await screen.findByText('The assistant is busy. You can ask again in 12 seconds.')).toBeInTheDocument()
  })

  it('shows a clear message on a 503 and lets the person try again', async () => {
    fetchMock.mockResolvedValueOnce(json({ title: 'Service Unavailable' }, 503)).mockResolvedValueOnce(json(answer))
    const user = await ask('Employee', 'Hello')
    expect(await screen.findByText('The assistant is not available right now. Nothing was changed. Try again in a moment.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
  })

  it('shows a clear message when the assistant times out with a 504', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
    fetchMock.mockRejectedValue(new DOMException('aborted', 'AbortError'))
    await ask('Employee', 'Slow one')
    expect(await screen.findByText('The assistant did not answer in time. Nothing was changed. Try again.')).toBeInTheDocument()
  })

  it('sends a manager reminder proposal after removing one person and editing the message', async () => {
    fetchMock.mockImplementation((url) => Promise.resolve(url === '/api/learning/reminders' ? json({ id: 'r1' }, 201) : json({ ...answer, proposal })))
    const user = await ask('Manager', 'Remind who has a course due by Friday')
    expect(await screen.findByText('Prepared by Rocky · nothing is sent until you confirm')).toBeInTheDocument()
    expect(posts('/api/learning/reminders')).toHaveLength(0)
    await user.click(await screen.findByRole('button', { name: 'Review and send' }))
    const dialog = await screen.findByRole('dialog', { name: 'Send a reminder' })
    await user.click(within(dialog).getByRole('button', { name: 'Remove Rui Duarte' }))
    const message = within(dialog).getByRole('textbox', { name: 'Message' })
    await user.clear(message)
    await user.type(message, 'Finish today')
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await screen.findByText('Reminder sent to 1 people. Recorded in the audit trail.')).toBeInTheDocument()
    const [, init] = posts('/api/learning/reminders')[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ dueBy: '2026-12-18', message: 'Finish today', recipients: [{ personId: 'p1', courseIds: ['C1'], expectedDeadlines: { C1: '2026-12-01' } }] })
    expect(posts('/api/learning/reminders')).toHaveLength(1)
  })

  it('shows the texts for a 409 and a 429 on a reminder and keeps the dialog open', async () => {
    fetchMock.mockImplementation((url) => Promise.resolve(url === '/api/learning/reminders' ? json({ title: 'Conflict' }, 409) : json({ ...answer, proposal })))
    const user = await ask('Manager', 'remind them')
    await user.click(await screen.findByRole('button', { name: 'Review and send' }))
    const dialog = await screen.findByRole('dialog', { name: 'Send a reminder' })
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await within(dialog).findByText('Some deadlines changed since this reminder was prepared. Ask again to get the current ones.')).toBeInTheDocument()
    fetchMock.mockImplementation((url) => Promise.resolve(url === '/api/learning/reminders' ? json({ title: 'Too Many' }, 429, { 'Retry-After': '30' }) : json(answer)))
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await within(dialog).findByText('You reached the limit of reminders per hour. You can try again in 30 seconds.')).toBeInTheDocument()
  })

  it('lists the changed deadlines of a 409 on a reminder proposal', async () => {
    const differences = [{ personId: 'p1', courseId: 'C1', expectedDeadline: '2026-12-01', currentDeadline: '2026-12-09' }, { personId: 'p2', courseId: 'C1', expectedDeadline: '2026-12-02', currentDeadline: null }]
    fetchMock.mockImplementation((url) => Promise.resolve(url === '/api/learning/reminders' ? json({ title: 'Conflict', differences }, 409) : json({ ...answer, proposal })))
    const user = await ask('Manager', 'remind them')
    await user.click(await screen.findByRole('button', { name: 'Review and send' }))
    const dialog = await screen.findByRole('dialog', { name: 'Send a reminder' })
    await user.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await within(dialog).findByText('These deadlines changed since the reminder was prepared. Nothing was sent.')).toBeInTheDocument()
    const items = within(within(dialog).getByRole('list', { name: 'Changed deadlines' })).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['Ana Costa · Ethics Was due 01/12/2026, now due 09/12/2026.', 'Rui Duarte · Ethics No longer due by this date.'])
  })

  it('sends the conversation id of the first answer with the second question', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c1' })).mockResolvedValueOnce(json({ ...answer, answer: 'Two are due soon.', conversationId: 'c1' }))
    const user = await ask('Employee', 'What is overdue?')
    await screen.findByText('You have 3 overdue trainings.')
    await user.type(screen.getByRole('textbox'), 'Anything due next week?{Enter}')
    await screen.findByText('Two are due soon.')
    const bodies = posts('/api/learning/assistant/questions').map(([, init]) => JSON.parse(String(init?.body)))
    expect(bodies).toEqual([{ question: 'What is overdue?' }, { question: 'Anything due next week?', conversationId: 'c1' }])
  })

  it('lists the previous conversations with their dates and marks the one in use', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c2', 'Overdue this week', '2026-12-09T10:00:00Z'), summary('c1', 'Next quarter', '2026-12-01T10:00:00Z')], totalItems: 2 })
    await ask('Employee', 'Hello')
    const list = await screen.findByRole('navigation', { name: 'Previous conversations' })
    expect(within(list).getByRole('heading', { name: 'Older' })).toBeInTheDocument()
    const items = within(list).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['Overdue this week09/12/2026', 'Next quarter01/12/2026'])
    expect(within(list).queryByRole('button', { current: true })).not.toBeInTheDocument()
  })

  it('refreshes the list after an answer and marks the conversation just answered', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c9' }))
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    expect(await screen.findByText('No conversations yet.')).toBeInTheDocument()
    conversationPage = () => json({ ...emptyPage, items: [summary('c9', 'What is overdue?', '2026-12-10T10:00:00Z')], totalItems: 1 })
    await user.type(await screen.findByRole('textbox'), 'What is overdue?{Enter}')
    const entry = await screen.findByRole('button', { name: /What is overdue\?10\/12\/2026/, current: true })
    expect(entry).toBeInTheDocument()
  })

  it('opens a previous conversation and shows its questions and answers', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    conversationDetails = {
      c1: json({
        ...summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z'),
        turns: [
          { sequence: 1, question: 'What is overdue?', answer, askedAt: '2026-12-09T09:00:00Z' },
          { sequence: 2, question: 'And next week?', answer: { ...answer, answer: 'Two are due soon.' }, askedAt: '2026-12-09T10:00:00Z' },
        ],
      }),
    }
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: /Overdue this week/ }))
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.getByText('And next week?')).toBeInTheDocument()
    expect(screen.getByText('Two are due soon.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Overdue this week/, current: true })).toBeInTheDocument()
  })

  it('continues an opened conversation with its id', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    conversationDetails = { c1: json({ ...summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z'), turns: [{ sequence: 1, question: 'What is overdue?', answer, askedAt: '2026-12-09T09:00:00Z' }] }) }
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c1' }))
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: /Overdue this week/ }))
    await screen.findByText('What is overdue?')
    await user.type(screen.getByRole('textbox'), 'More?{Enter}')
    await screen.findAllByText('More?')
    const [, init] = posts('/api/learning/assistant/questions')[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ question: 'More?', conversationId: 'c1' })
  })

  it('shows a message when a conversation cannot be opened', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: /Overdue this week/ }))
    expect(await screen.findByText('The conversation could not load. Try again.')).toBeInTheDocument()
  })

  it('shows an error with a retry when the list cannot load', async () => {
    conversationPage = () => json({ title: 'Service Unavailable' }, 503)
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    expect(await screen.findByText('The conversations could not load.')).toBeInTheDocument()
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: /Overdue this week/ })).toBeInTheDocument()
  })

  it('clears the conversation on New conversation and asks the next question without an id', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c1' })).mockResolvedValueOnce(json({ ...answer, answer: 'Fresh start.', conversationId: 'c2' }))
    const user = await ask('Employee', 'What is overdue?')
    await screen.findByText('You have 3 overdue trainings.')
    await user.click(screen.getByRole('button', { name: 'New conversation' }))
    expect(screen.queryByText('You have 3 overdue trainings.')).not.toBeInTheDocument()
    expect(screen.queryByText('What is overdue?')).not.toBeInTheDocument()
    await user.type(screen.getByRole('textbox'), 'Something else{Enter}')
    await screen.findByText('Fresh start.')
    const bodies = posts('/api/learning/assistant/questions').map(([, init]) => JSON.parse(String(init?.body)))
    expect(bodies[1]).toEqual({ question: 'Something else' })
  })
})

describe('Conversation history panel', () => {
  const twoConversations = () => json({ ...emptyPage, items: [summary('c2', 'Overdue this week', '2026-12-20T09:15:00Z'), summary('c1', 'Next quarter', '2026-12-19T08:00:00Z')], totalItems: 2 })

  it('groups the conversations by day and shows the time for recent ones', async () => {
    conversationPage = twoConversations
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    const list = await screen.findByRole('navigation', { name: 'Previous conversations' })
    expect(within(list).getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Today', 'Yesterday'])
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date('2026-12-20T09:15:00Z'))
    expect(within(list).getByRole('button', { name: `Overdue this week${time}` })).toBeInTheDocument()
  })

  it('filters the conversations by title and says when nothing matches', async () => {
    conversationPage = twoConversations
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    await screen.findByRole('button', { name: /Next quarter/ })
    const search = screen.getByRole('searchbox', { name: 'Search conversations' })
    await user.type(search, 'QUARTER')
    expect(screen.getByRole('button', { name: /Next quarter/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Overdue this week/ })).not.toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'budget')
    expect(screen.getByText('No conversation matches “budget”.')).toBeInTheDocument()
  })

  it('hides the history, remembers the choice and shows it again', async () => {
    conversationPage = twoConversations
    const user = userEvent.setup()
    await renderWithProviders(<EmployeeAssistant />, { role: 'Employee' })
    await screen.findByRole('button', { name: /Next quarter/ })
    await user.click(screen.getByRole('button', { name: 'Hide conversations' }))
    expect(screen.queryByRole('navigation', { name: 'Previous conversations' })).not.toBeInTheDocument()
    expect(window.localStorage.getItem(HISTORY_PANEL_KEY)).toBe('hidden')
    const reopen = screen.getByRole('button', { name: 'Conversations', expanded: false })
    expect(screen.getByRole('button', { name: 'New conversation' })).toBeInTheDocument()
    await user.click(reopen)
    expect(await screen.findByRole('navigation', { name: 'Previous conversations' })).toBeInTheDocument()
    expect(window.localStorage.getItem(HISTORY_PANEL_KEY)).toBe('shown')
  })

  it('starts with the history hidden when the person hid it before', async () => {
    window.localStorage.setItem(HISTORY_PANEL_KEY, 'hidden')
    conversationPage = twoConversations
    await renderWithProviders(<ManagerAssistant />, { role: 'Manager' })
    expect(await screen.findByRole('button', { name: 'Conversations', expanded: false })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox', { name: 'Search conversations' })).not.toBeInTheDocument()
  })

  it('titles an opened conversation with its name, update time and number of questions', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    conversationDetails = {
      c1: json({
        ...summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z'),
        turns: [
          { sequence: 1, question: 'What is overdue?', answer, askedAt: '2026-12-09T09:00:00Z' },
          { sequence: 2, question: 'And next week?', answer: { ...answer, answer: 'Two are due soon.' }, askedAt: '2026-12-09T10:00:00Z' },
        ],
      }),
    }
    const user = userEvent.setup()
    await renderWithProviders(<FinanceAssistant />, { role: 'Finance' })
    await user.click(await screen.findByRole('button', { name: /Overdue this week/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Overdue this week' })).toBeInTheDocument()
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date('2026-12-09T10:00:00Z'))
    expect(screen.getByText(`Updated 09/12/2026 at ${time} · 2 questions`)).toBeInTheDocument()
  })
})

describe('Formatted answers', () => {
  const tableAnswer = {
    ...answer,
    conversationId: 'c1',
    answer: ['**2 requests** wait for Finance.', '| Request | Person | State |', '| --- | --- | --- |', '| R010 | Ana Costa | PENDING |', '| R011 | Rui Duarte | APPROVED |', 'Course C00055 is free.'].join('\n'),
  }

  async function renderFinance() {
    fetchMock.mockResolvedValue(json(tableAnswer))
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/" element={<FinanceAssistant />} />
        <Route path="/finance/approvals/:requestId" element={<p>Finance request detail</p>} />
      </Routes>,
      { role: 'Finance' },
    )
    await user.type(await screen.findByRole('textbox'), 'What waits for Finance?{Enter}')
    await screen.findByRole('table')
    return user
  }

  it('links request ids to the detail screen of the role and shows states as badges', async () => {
    await renderFinance()
    expect(screen.getByRole('link', { name: 'Open request R010' })).toHaveAttribute('href', '/finance/approvals/R010')
    expect(screen.getByRole('link', { name: 'Open request R011' })).toHaveAttribute('href', '/finance/approvals/R011')
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual(['R010Ana CostaPending', 'R011Rui DuarteApproved'])
    expect(screen.getByText('C00055')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open course C00055' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open in Approvals' })).toHaveAttribute('href', '/finance/approvals')
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument()
  })

  it('shows a single row of counts as stat tiles and a ranking as bars', async () => {
    fetchMock.mockResolvedValue(json({ ...answer, answer: '**40 requests** wait.\n\n| Waiting for the manager | Waiting for Training |\n|---|---|\n| 20 | 20 |\n\n| Business unit | Requests |\n|---|---|\n| CACEIS | 29 |\n| LCL | 16 |' }))
    await ask('Manager', 'How many are pending?')
    expect((await screen.findByText('Waiting for the manager')).closest('div')).toHaveTextContent('Waiting for the manager20')
    const bars = screen.getByRole('list', { name: 'Business unit · Requests' })
    expect(within(bars).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['CACEIS29', 'LCL16'])
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('opens the request when the person clicks anywhere on its row', async () => {
    const user = await renderFinance()
    await user.click(screen.getByText('Rui Duarte'))
    expect(await screen.findByText('Finance request detail')).toBeInTheDocument()
  })

  it('links course ids for roles that have a course screen', async () => {
    fetchMock.mockResolvedValue(json({ ...answer, answer: 'Start with C00055 before 2026-12-31.' }))
    await ask('Employee', 'Where do I start?')
    expect(await screen.findByRole('link', { name: 'Open course C00055' })).toHaveAttribute('href', '/employee/catalogue/C00055')
    expect(screen.getByText(/before 31\/12\/2026/)).toBeInTheDocument()
  })
})

const decisionProposal = {
  type: 'REQUEST_DECISIONS',
  stage: 'FINANCE',
  requests: [
    { requestId: 'R010', personName: 'Ana Costa', courseTitle: 'Ethics', costEur: 1200, stage: 'FINANCE', version: 3 },
    { requestId: 'R011', personName: 'Rui Duarte', courseTitle: 'Security', costEur: 300, stage: 'FINANCE', version: 1 },
  ],
}

const decisionsPath = '/api/learning/requests/R010/decisions'

function answerWithDecisions() {
  return json({ ...answer, conversationId: 'c1', proposal: decisionProposal })
}

const overdueChart = { id: 'c1', type: 'bar', title: 'Overdue by unit', unit: 'count', x: 'unit', y: ['overdue'], rows: [{ unit: 'Sales', overdue: '4' }, { unit: 'IT', overdue: 2 }] }

describe('Charts and reports in the assistant', () => {
  it('draws the chart where the answer places it and offers the report of the turn', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...answer, answer: 'Sales has the most overdue trainings.\n[[chart:c1]]\nIT follows.', charts: [overdueChart], conversationId: 'c7', turnId: 't3' }))
    await ask('Manager', 'Chart overdue by unit')
    const figure = await screen.findByRole('figure', { name: 'Overdue by unit' })
    const intro = screen.getByText('Sales has the most overdue trainings.')
    const outro = screen.getByText('IT follows.')
    expect(intro.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(figure.compareDocumentPosition(outro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open as report' })).toHaveAttribute('href', '/manager/assistant/report/c7/t3')
    expect(screen.getByRole('button', { name: 'Right answer' })).toBeInTheDocument()
  })

  it('shows no report link for a plain answer', async () => {
    fetchMock.mockResolvedValueOnce(json({ ...answer, conversationId: 'c7', turnId: 't3' }))
    await ask('Manager', 'What is overdue?')
    expect(await screen.findByText('You have 3 overdue trainings.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open as report' })).toBeNull()
  })

  it('keeps the charts and the report link of a reopened conversation without asking for a new rating', async () => {
    conversationPage = () => json({ ...emptyPage, items: [summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z')], totalItems: 1 })
    conversationDetails = { c1: json({ ...summary('c1', 'Overdue this week', '2026-12-09T10:00:00Z'), turns: [{ id: 't1', sequence: 1, question: 'Chart overdue by unit', answer: { ...answer, answer: 'Here it is.', charts: [overdueChart] }, askedAt: '2026-12-09T09:00:00Z' }] }) }
    const user = userEvent.setup()
    await renderWithProviders(<ManagerAssistant />, { role: 'Manager' })
    await user.click(await screen.findByRole('button', { name: /Overdue this week/ }))
    expect(await screen.findByRole('figure', { name: 'Overdue by unit' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open as report' })).toHaveAttribute('href', '/manager/assistant/report/c1/t1')
    expect(screen.queryByRole('button', { name: 'Right answer' })).toBeNull()
  })
})

describe('Request decisions in the assistant', () => {
  it('shows the requests in a table with person, course and cost', async () => {
    fetchMock.mockResolvedValue(answerWithDecisions())
    await ask('Finance', 'What can I approve?')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map((row) => [...row.children].slice(0, 3).map((cell) => cell.textContent))).toEqual([
      ['Ana Costa', 'Ethics', '1,200 EUR'],
      ['Rui Duarte', 'Security', '300 EUR'],
    ])
    expect(screen.getByRole('button', { name: 'Approve Ana Costa · Ethics' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reject Rui Duarte · Security' })).toBeInTheDocument()
  })

  it('approves a request, posts the exact decision and shows Approved in the row', async () => {
    fetchMock.mockImplementation((url) => Promise.resolve(url === decisionsPath ? json({}) : answerWithDecisions()))
    const user = await ask('Finance', 'What can I approve?')
    await user.click(await screen.findByRole('button', { name: 'Approve Ana Costa · Ethics' }))
    expect(await screen.findByText('Approved')).toBeInTheDocument()
    const [, init] = posts(decisionsPath)[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'APPROVE', comment: '', expectedStage: 'FINANCE', expectedVersion: 3 })
    expect(init?.headers).toMatchObject({ 'Idempotency-Key': expect.any(String) })
    expect(screen.queryByRole('button', { name: 'Approve Ana Costa · Ethics' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve Rui Duarte · Security' })).toBeEnabled()
  })

  it('shows the request changed text on a 409 and stops offering the decision', async () => {
    fetchMock.mockImplementation((url) => Promise.resolve(url === decisionsPath ? json({ title: 'Conflict' }, 409) : answerWithDecisions()))
    const user = await ask('Finance', 'What can I approve?')
    await user.click(await screen.findByRole('button', { name: 'Approve Ana Costa · Ethics' }))
    expect(await screen.findByText('This request changed since the answer. Ask again to get the current list.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve Ana Costa · Ethics' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reject Ana Costa · Ethics' })).toBeDisabled()
  })

  it('sends a single request on a double click', async () => {
    let finish: (response: Response) => void = () => undefined
    fetchMock.mockImplementation((url) => (url === decisionsPath ? new Promise<Response>((resolve) => (finish = resolve)) : Promise.resolve(answerWithDecisions())))
    const user = await ask('Finance', 'What can I approve?')
    await user.dblClick(await screen.findByRole('button', { name: 'Approve Ana Costa · Ethics' }))
    expect(posts(decisionsPath)).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Approve Ana Costa · Ethics' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reject Ana Costa · Ethics' })).toBeDisabled()
    finish(json({}))
    expect(await screen.findByText('Approved')).toBeInTheDocument()
    expect(posts(decisionsPath)).toHaveLength(1)
  })

  it('reuses the idempotency key when a failed decision is retried', async () => {
    let attempts = 0
    fetchMock.mockImplementation((url) => {
      if (url !== decisionsPath) return Promise.resolve(answerWithDecisions())
      attempts += 1
      return Promise.resolve(attempts === 1 ? json({ title: 'Server Error' }, 500) : json({}))
    })
    const user = await ask('Finance', 'What can I approve?')
    await user.click(await screen.findByRole('button', { name: 'Approve Ana Costa · Ethics' }))
    expect(await screen.findByText('The decision was not saved. Try again.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Approve Ana Costa · Ethics' }))
    expect(await screen.findByText('Approved')).toBeInTheDocument()
    const keys = posts(decisionsPath).map(([, init]) => (init?.headers as Record<string, string>)['Idempotency-Key'])
    expect(keys).toHaveLength(2)
    expect(keys[0]).toBe(keys[1])
  })

  it('asks for a reason before rejecting and shows Rejected after confirming', async () => {
    fetchMock.mockImplementation((url) => Promise.resolve(url === decisionsPath ? json({}) : answerWithDecisions()))
    const user = await ask('Finance', 'What can I approve?')
    await user.click(await screen.findByRole('button', { name: 'Reject Ana Costa · Ethics' }))
    const dialog = await screen.findByRole('dialog', { name: 'Reject R010?' })
    await user.click(within(dialog).getByRole('button', { name: 'Reject request' }))
    expect(within(dialog).getByText('Write a reason. Ana Costa sees it.')).toBeInTheDocument()
    expect(posts(decisionsPath)).toHaveLength(0)
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Over budget')
    await user.click(within(dialog).getByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('Rejected')).toBeInTheDocument()
    const [, init] = posts(decisionsPath)[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'REJECT', comment: 'Over budget', expectedStage: 'FINANCE', expectedVersion: 3 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the request open when the reject dialog is cancelled', async () => {
    fetchMock.mockResolvedValue(answerWithDecisions())
    const user = await ask('Finance', 'What can I approve?')
    await user.click(await screen.findByRole('button', { name: 'Reject Ana Costa · Ethics' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(posts(decisionsPath)).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Reject Ana Costa · Ethics' })).toBeEnabled()
  })
})

describe('Training slide shortcuts', () => {
  it.each([
    ['Quarterly compliance', 'last completed quarter'],
    ['CACIB managers', 'five slides'],
    ['Certifications in 60 days', 'next 60 days'],
    ['30-day plan', 'all business units'],
  ])('submits the %s brief and opens slides without another question', async (label, phrase) => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(json({
      ...answer, mode: 'model', answer: '# Training review\n## Evidence\nThree courses.\n## Risk\nOne deadline.\n## Priorities\nReview dates.\n## Plan\nFollow up.',
      conversationId: 'c1', turnId: 't1',
    }))
    await renderWithProviders(<TrainingAssistant />, { role: 'Training' })
    await user.click(await screen.findByRole('button', { name: label }))
    await user.click(await screen.findByRole('button', { name: 'View slides' }))
    const viewer = within(screen.getByRole('dialog', { name: 'Presentation' }))
    expect(viewer.getByText('Slide 1 of 5')).toBeVisible()
    const calls = posts('/api/learning/assistant/questions')
    expect(calls).toHaveLength(1)
    expect(JSON.parse(String(calls[0][1]?.body)).question).toContain(phrase)
  })
})
