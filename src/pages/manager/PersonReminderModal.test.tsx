import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { renderWithProviders } from '../../test/render'
import type { Obligation } from '../../services/types/manager'
import { PersonReminderModal } from './PersonReminderModal'

const fetchMock = vi.fn<typeof fetch>()
const onDone = vi.fn<(toast: string) => void>()
const onClose = vi.fn<() => void>()

function obligation(courseId: string, dueDate: string, completedOn: string | null = null): Obligation {
  return {
    id: `o-${courseId}`,
    courseId,
    title: `Course ${courseId}`,
    kind: 'Mandatory',
    provider: 'IFCAM',
    durationHours: 1,
    dueDate,
    completedOn,
    daysUntilDue: null,
    deadlineOrigin: '',
    state: 'Non-Compliant',
    explanation: '',
    source: '',
  }
}

function json(body: unknown, status = 201, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json', ...headers } })
}

function posts() {
  return fetchMock.mock.calls.filter(([url, init]) => url === '/api/learning/reminders' && init?.method === 'POST')
}

async function open(obligations: Obligation[]) {
  await renderWithProviders(
    <PersonReminderModal open person={{ personId: 'p1', name: 'Ana Costa' }} obligations={obligations} referenceDate="2026-12-12" onClose={onClose} onDone={onDone} />,
  )
  return within(await screen.findByRole('dialog', { name: 'Send a reminder' }))
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
  onDone.mockReset()
  onClose.mockReset()
})

describe('PersonReminderModal', () => {
  it('sends one reminder for the courses overdue or due by the default date', async () => {
    fetchMock.mockResolvedValue(json({ id: 'r1' }))
    const dialog = await open([obligation('A', '2026-11-01'), obligation('B', '2026-12-20'), obligation('C', '2026-12-30'), obligation('D', '2026-11-02', '2026-11-03')])
    expect(dialog.getByLabelText('Due by')).toHaveValue('2026-12-20')
    expect(dialog.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Course ADue 01/11/2026', 'Course BDue 20/12/2026'])
    await userEvent.click(dialog.getByRole('button', { name: 'Send reminder' }))
    expect(onDone).toHaveBeenCalledWith('Reminder sent to Ana Costa. Recorded in the audit trail.')
    expect(posts()).toHaveLength(1)
    const [, init] = posts()[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({
      dueBy: '2026-12-20',
      message: 'You have two trainings to complete by 20/12/2026: Course A and Course B.',
      recipients: [{ personId: 'p1', courseIds: ['A', 'B'], expectedDeadlines: { A: '2026-11-01', B: '2026-12-20' } }],
    })
    expect(new Headers(init?.headers).get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('sends the edited message and the chosen date', async () => {
    fetchMock.mockResolvedValue(json({ id: 'r1' }))
    const dialog = await open([obligation('A', '2026-11-01'), obligation('B', '2026-12-20')])
    const message = dialog.getByRole('textbox', { name: 'Message' })
    await userEvent.clear(message)
    await userEvent.type(message, 'Finish today')
    fireDate(dialog.getByLabelText('Due by'), '2026-12-15')
    expect(dialog.getAllByRole('listitem')).toHaveLength(1)
    await userEvent.click(dialog.getByRole('button', { name: 'Send reminder' }))
    const [, init] = posts()[0] ?? []
    expect(JSON.parse(String(init?.body))).toMatchObject({ dueBy: '2026-12-15', message: 'Finish today', recipients: [{ courseIds: ['A'] }] })
  })

  it('rebuilds the default message when the date changes the courses, until the text is edited', async () => {
    const dialog = await open([obligation('A', '2026-11-01'), obligation('B', '2026-12-20')])
    const message = dialog.getByRole('textbox', { name: 'Message' })
    expect(message).toHaveValue('You have two trainings to complete by 20/12/2026: Course A and Course B.')
    fireDate(dialog.getByLabelText('Due by'), '2026-12-15')
    expect(message).toHaveValue('You have a training to complete by 15/12/2026: Course A.')
    await userEvent.type(message, ' Thanks')
    fireDate(dialog.getByLabelText('Due by'), '2026-12-21')
    expect(message).toHaveValue('You have a training to complete by 15/12/2026: Course A. Thanks')
  })

  it('disables the button while the request is pending and sends once', async () => {
    let finish: (response: Response) => void = () => undefined
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)))
    const dialog = await open([obligation('A', '2026-11-01')])
    const send = dialog.getByRole('button', { name: 'Send reminder' })
    await userEvent.click(send)
    expect(send).toBeDisabled()
    await userEvent.click(send)
    expect(posts()).toHaveLength(1)
    finish(json({ id: 'r1' }))
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
  })

  it('explains and disables sending when no course qualifies, and never posts', async () => {
    const dialog = await open([obligation('A', '2026-12-30'), obligation('B', '2026-11-01', '2026-11-02')])
    fireDate(dialog.getByLabelText('Due by'), '2026-12-13')
    expect(dialog.getByText('Nothing is overdue or due by this date, so there is nothing to remind about.')).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Send reminder' })).toBeDisabled()
    expect(posts()).toHaveLength(0)
  })

  it('shows the differences of a 409 and keeps the dialog open', async () => {
    const differences = [{ personId: 'p1', courseId: 'A', expectedDeadline: '2026-11-01', currentDeadline: '2026-11-15' }, { personId: 'p1', courseId: 'B', expectedDeadline: '2026-12-20', currentDeadline: null }]
    fetchMock.mockResolvedValue(json({ title: 'Conflict', differences }, 409))
    const dialog = await open([obligation('A', '2026-11-01'), obligation('B', '2026-12-20')])
    await userEvent.click(dialog.getByRole('button', { name: 'Send reminder' }))
    expect(await dialog.findByText('These deadlines changed since the reminder was prepared. Nothing was sent.')).toBeInTheDocument()
    const list = dialog.getByRole('list', { name: 'Changed deadlines' })
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Course A Was due 01/11/2026, now due 15/11/2026.', 'Course B No longer due by this date.'])
    expect(onDone).not.toHaveBeenCalled()
  })

  it('shows the wait of a 429 and the text of a 404', async () => {
    fetchMock.mockResolvedValueOnce(json({ title: 'Too Many' }, 429, { 'Retry-After': '30' })).mockResolvedValueOnce(json({ title: 'Not Found' }, 404))
    const dialog = await open([obligation('A', '2026-11-01')])
    await userEvent.click(dialog.getByRole('button', { name: 'Send reminder' }))
    expect(await dialog.findByText('You reached the limit of reminders per hour. You can try again in 30 seconds.')).toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Send reminder' }))
    expect(await dialog.findByText('One of these people is not a direct report of yours. Nothing was sent.')).toBeInTheDocument()
  })
})

function fireDate(input: HTMLElement, iso: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, iso)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
