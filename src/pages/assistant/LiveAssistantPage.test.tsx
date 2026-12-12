import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { renderWithProviders } from '../../test/render'
import EmployeeAssistant from '../employee/Assistant'
import ManagerAssistant from '../manager/Assistant'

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

function posts(path: string) {
  return fetchMock.mock.calls.filter(([url, init]) => url === path && init?.method === 'POST')
}

async function ask(role: 'Employee' | 'Manager', text: string) {
  const user = userEvent.setup()
  const Page = role === 'Employee' ? EmployeeAssistant : ManagerAssistant
  await renderWithProviders(<Page />, { role })
  await user.type(await screen.findByRole('textbox'), `${text}{Enter}`)
  return user
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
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
})
