import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))
vi.mock('../../components/Charts/echartsRuntime', () => ({ init: () => ({ setOption: () => undefined, resize: () => undefined, dispose: () => undefined }) }))

import { Route, Routes } from 'react-router'
import { renderWithProviders } from '../../test/render'
import AnswerReport from './AnswerReport'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' } })
}

const answer = { investigationId: 'i', mode: 'model', evidence: [], dataAsOf: '2026-12-10T00:00:00Z' }
const chart = { id: 'c1', type: 'column', title: 'Overdue by unit', unit: 'count', x: 'unit', y: ['overdue'], rows: [{ unit: 'Sales', overdue: 4 }] }
const conversation = {
  id: 'c1',
  title: 'Team overview',
  createdAt: '2026-12-09T09:00:00Z',
  updatedAt: '2026-12-09T10:00:00Z',
  turns: [
    { id: 't1', sequence: 1, question: 'Who is late?', answer: { ...answer, answer: 'Ana.' }, askedAt: '2026-12-09T09:00:00Z' },
    { id: 't2', sequence: 2, question: 'Chart overdue by unit', answer: { ...answer, answer: '## Overdue\n[[chart:c1]]\nSales leads.', charts: [chart] }, askedAt: '2026-12-09T10:00:00Z' },
  ],
}

async function open(path: string) {
  await renderWithProviders(
    <Routes>
      <Route path="/manager/assistant/report/:conversationId/:turnId" element={<AnswerReport />} />
    </Routes>,
    { role: 'Manager', route: path },
  )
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

describe('Answer report', () => {
  it('shows the question, the data date and the full answer with its charts, and prints', async () => {
    fetchMock.mockResolvedValue(json(conversation))
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    await open('/manager/assistant/report/c1/t2')
    expect(await screen.findByRole('heading', { level: 1, name: 'Team overview' })).toBeInTheDocument()
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/assistant/conversations/c1')
    expect(screen.getByText('Chart overdue by unit')).toBeInTheDocument()
    expect(screen.getByText('Data as of 10/12/2026 · Asked on 09/12/2026')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Overdue' })).toBeInTheDocument()
    expect(screen.getByRole('figure', { name: 'Overdue by unit' })).toBeInTheDocument()
    expect(screen.getByText('Sales leads.')).toBeInTheDocument()
    expect(screen.queryByText('Ana.')).toBeNull()
    expect(screen.getByRole('link', { name: 'Back to the assistant' })).toHaveAttribute('href', '/manager/assistant')
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }))
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('does not repeat the question when it is the conversation title', async () => {
    fetchMock.mockResolvedValue(json({ ...conversation, title: 'Chart overdue by unit' }))
    await open('/manager/assistant/report/c1/t2')
    expect(await screen.findByRole('heading', { level: 1, name: 'Chart overdue by unit' })).toBeInTheDocument()
    expect(screen.getAllByText('Chart overdue by unit')).toHaveLength(1)
  })

  it('says the answer was not found for an unknown turn or conversation', async () => {
    fetchMock.mockResolvedValueOnce(json(conversation))
    await open('/manager/assistant/report/c1/missing')
    expect(await screen.findByText('This answer was not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the assistant' })).toHaveAttribute('href', '/manager/assistant')
  })

  it('offers a retry when the conversation cannot load', async () => {
    fetchMock.mockResolvedValueOnce(json({ title: 'Service Unavailable', status: 503 }, 503)).mockResolvedValueOnce(json(conversation))
    await open('/manager/assistant/report/c1/t2')
    expect(await screen.findByText('The data could not load')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Team overview' })).toBeInTheDocument()
  })
})
