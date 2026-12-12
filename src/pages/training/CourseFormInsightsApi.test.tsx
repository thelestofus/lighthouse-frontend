import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestInsight } from '../../services/insights'
import { renderWithProviders } from '../../test/render'
import CourseForm from './CourseForm'

vi.mock('../../services/insights', () => ({ requestInsight: vi.fn() }))

const courses = [
  { id: 'C00001', title: 'Excel basics for analysts', provider: 'LinkedIn', providerContentId: 'L-1', category: 'Data', durationHours: 1, costEur: 0, active: true, url: 'https://x.invalid/a', version: 1 },
  { id: 'C00002', title: 'Negotiation skills', provider: 'IFCAM', providerContentId: 'F-2', category: 'Soft skills', durationHours: 2, costEur: 0, active: true, url: 'https://x.invalid/b', version: 1 },
]

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.mocked(requestInsight).mockReset()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => Promise.resolve(path.startsWith('/api/learning/catalog?') ? json({ items: courses, totalPages: 1 }) : json({ status: 404 }, 404))),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openForm() {
  const user = userEvent.setup()
  await renderWithProviders(<CourseForm />, { role: 'Training', route: '/training/catalogue/new' })
  await screen.findByRole('heading', { level: 1, name: 'Add course' })
  return user
}

describe('Course form with AI in api mode', () => {
  it('writes the description with AI and keeps the button busy while it waits', async () => {
    let finish: (value: { description: string }) => void = () => undefined
    vi.mocked(requestInsight).mockImplementation((kind) => (kind === 'course-description' ? new Promise((resolve) => (finish = resolve)) : Promise.resolve({ duplicates: [] })))
    const user = await openForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Quantum safe cryptography')
    await user.selectOptions(screen.getByRole('combobox', { name: /^Provider ·/ }), 'IFCAM')
    await user.click(screen.getByRole('button', { name: 'Suggest with AI' }))
    expect(screen.getByRole('button', { name: 'Suggest with AI' })).toBeDisabled()
    expect(requestInsight).toHaveBeenCalledWith('course-description', { title: 'Quantum safe cryptography', provider: 'IFCAM', category: null, duration: null, pifor: null, sessions: [] }, 'en')
    finish({ description: 'An introduction to cryptography that resists quantum computers.' })
    expect(await screen.findByDisplayValue('An introduction to cryptography that resists quantum computers.')).toBeInTheDocument()
    expect(screen.getByText('Suggested by AI, to review')).toBeInTheDocument()
  })

  it('falls back to the standard text without the AI tag when the AI fails', async () => {
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    const user = await openForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Quantum safe cryptography')
    await user.click(screen.getByRole('button', { name: 'Suggest with AI' }))
    expect(await screen.findByDisplayValue('Course: Quantum safe cryptography. Its duration is not known yet.')).toBeInTheDocument()
    expect(screen.queryByText('Suggested by AI, to review')).toBeNull()
  })

  it('replaces the title similarity with the duplicates the AI confirms', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ duplicates: [{ courseId: 'C00001', kind: 'similar title' }] })
    const user = await openForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Excel for analysts')
    expect(await screen.findByText('Excel basics for analysts', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('This may already be in the catalogue')).toBeInTheDocument()
    const call = vi.mocked(requestInsight).mock.calls.find(([kind]) => kind === 'course-duplicates')
    expect(call?.[1]).toEqual({ title: 'Excel for analysts', candidates: [{ id: 'C00001', title: 'Excel basics for analysts', provider: 'LinkedIn' }] })
  })

  it('keeps the title similarity when the AI duplicate check fails', async () => {
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    const user = await openForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Negotiation skills')
    expect(await screen.findByText('This may already be in the catalogue')).toBeInTheDocument()
    await vi.waitFor(() => expect(requestInsight).toHaveBeenCalledWith('course-duplicates', expect.anything(), 'en', expect.anything()), { timeout: 2000 })
    expect(screen.getByText('This may already be in the catalogue')).toBeInTheDocument()
  })
})
