import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Requests from './Requests'

const request = {
  id: 'REQ-1',
  person: 'Adriana Esteves',
  courseId: 'C1',
  course: 'Course one',
  costEur: 0,
  paid: false,
  sent: '2026-12-12',
  justification: 'I need it',
  state: 'PENDING',
  stage: 'MANAGER',
  waitingSince: '2026-12-12T10:00:00Z',
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'now', actor: null, date: '2026-12-12T10:00:00Z' },
    { role: 'TRAINING', status: 'locked', actor: null, date: null },
    { role: 'FINANCE', status: 'skip', actor: null, date: null },
  ],
  decisions: [],
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  const type = status < 400 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type, ...headers } })
}

let postReply: () => Promise<Response>
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  fetchMock = vi.fn((path: string, init?: RequestInit) => {
    if (path === '/api/compliance/me/obligations') return Promise.resolve(json({ todo: [], completed: [] }))
    if (path.startsWith('/api/learning/assignments/mine?')) return Promise.resolve(json({ items: [], totalPages: 0 }))
    if (init?.method === 'POST') return postReply()
    if (path.startsWith('/api/learning/requests/mine')) return Promise.resolve(json({ items: [request], totalPages: 1 }))
    return Promise.resolve(json({ items: [{ id: 'C1', title: 'Course one', costEur: 0 }], totalPages: 1 }))
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openForm() {
  const user = userEvent.setup()
  await renderWithProviders(<Requests />, { role: 'Employee', route: '/employee/requests' })
  await user.click(await screen.findByRole('button', { name: 'New request' }))
  const dialog = await screen.findByRole('dialog', { name: 'New request' })
  return { user, dialog }
}

async function fill(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  await user.type(within(dialog).getByRole('combobox'), 'Course one')
  await user.type(within(dialog).getByLabelText('Justification'), 'I need it for my project')
}

describe('NewRequestModal against the Learning service', () => {
  it('asks only for the course and the justification, and requires a catalogue course', async () => {
    const { user, dialog } = await openForm()
    expect(within(dialog).queryByLabelText('Cost in EUR')).not.toBeInTheDocument()
    await user.type(within(dialog).getByRole('combobox'), 'Unknown course')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByText('Choose a course from the catalogue.')).toBeInTheDocument()
  })

  it('stays busy while sending and then shows the result', async () => {
    let finish: (response: Response) => void = () => undefined
    postReply = () => new Promise((resolve) => (finish = resolve))
    const { user, dialog } = await openForm()
    await fill(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByRole('button', { name: 'Send request' })).toBeDisabled()
    finish(json(request, 201))
    expect(await within(dialog).findByText('Request sent to Adriana Ramos.')).toBeInTheDocument()
  })

  it('explains a conflict and reloads the list', async () => {
    postReply = () => Promise.resolve(json({ status: 409 }, 409))
    const { user, dialog } = await openForm()
    await fill(user, dialog)
    const before = fetchMock.mock.calls.length
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The list was refreshed')
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(before + 1))
  })

  it('waits for Retry-After after a 429', async () => {
    postReply = () => Promise.resolve(json({ status: 429 }, 429, { 'Retry-After': '30' }))
    const { user, dialog } = await openForm()
    await fill(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Try again in 30 seconds.')
    expect(within(dialog).getByRole('button', { name: 'Send request' })).toBeDisabled()
  })

  it('reuses the idempotency key when the same request is retried', async () => {
    postReply = () => Promise.resolve(json({ status: 500 }, 500))
    const { user, dialog } = await openForm()
    await fill(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    await within(dialog).findByRole('alert')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST')).toHaveLength(2))
    const keys = fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === 'POST').map(([, init]) => (init as RequestInit).headers as Record<string, string>)
    expect(keys[0]['Idempotency-Key']).toBe(keys[1]['Idempotency-Key'])
  })
})
