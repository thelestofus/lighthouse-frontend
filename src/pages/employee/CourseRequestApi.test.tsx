import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'

const course = { id: 'DEMO-PAID-01', title: 'Advanced Risk Management Certification', provider: 'External Academy', providerContentId: 'EXT-RISK-01', category: 'KLx_Ext', durationHours: 16, costEur: 1200, active: true, url: 'https://x.invalid/risk', version: 0 }

function json(body: unknown, status = 200): Response {
  const type = status < 400 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

let postReply: () => Promise<Response>
let active = true

beforeEach(() => {
  active = true
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    if (init?.method === 'POST') return postReply()
    return Promise.resolve(path.endsWith(course.id) ? json({ ...course, active }) : json({ status: 404 }, 404))
  }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function open(courseId = course.id) {
  const user = userEvent.setup()
  await renderWithProviders(
    <Routes>
      <Route path="/employee/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/catalogue/${courseId}` },
  )
  return user
}

async function openRequest() {
  const user = await open()
  await user.click(await screen.findByRole('button', { name: 'Request this course' }))
  return { user, dialog: await screen.findByRole('dialog', { name: 'Request this course' }) }
}

describe('Course detail against the Learning service', () => {
  it('shows the real course with nothing invented for the personal record', async () => {
    await open()
    expect(await screen.findByRole('heading', { level: 1, name: course.title })).toBeInTheDocument()
    expect(screen.getByText('Nothing recorded for you')).toBeInTheDocument()
  })

  it('shows the empty state for an unknown course', async () => {
    await open('NOPE')
    expect(await screen.findByText('Course not found')).toBeInTheDocument()
  })

  it('offers no request for an inactive course', async () => {
    active = false
    await open()
    await screen.findByRole('heading', { level: 1, name: course.title })
    expect(screen.queryByRole('button', { name: 'Request this course' })).not.toBeInTheDocument()
  })

  it('asks for a justification of at least 10 characters before sending', async () => {
    const { user, dialog } = await openRequest()
    await user.type(within(dialog).getByLabelText('Justification'), 'short')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByText('Explain in at least 10 characters why you need it.')).toBeInTheDocument()
  })

  it('stays busy while sending and then confirms', async () => {
    let finish: (response: Response) => void = () => undefined
    postReply = () => new Promise((resolve) => (finish = resolve))
    const { user, dialog } = await openRequest()
    await user.type(within(dialog).getByLabelText('Justification'), 'I need it for the audit')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByRole('button', { name: 'Send request' })).toBeDisabled()
    finish(json({ id: 'REQ-1' }, 201))
    expect(await within(dialog).findByText('Request sent. Your manager decides first.')).toBeInTheDocument()
  })

  it('marks the justification when the service refuses it', async () => {
    postReply = () => Promise.resolve(json({ status: 400, errors: [{ field: 'justification', reason: 'size' }] }, 400))
    const { user, dialog } = await openRequest()
    await user.type(within(dialog).getByLabelText('Justification'), 'I need it for the audit')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(await within(dialog).findByText('Explain in at least 10 characters why you need it.')).toBeInTheDocument()
  })
})
