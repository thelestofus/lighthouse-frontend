import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { LearningPaths } from './LearningPaths'

const base = '/api/learning/paths'
const course = { id: 'C1', title: 'Foundations', provider: 'IFCAM', providerContentId: 'F1', category: 'IT', durationHours: 1, costEur: 0, active: true }
const path = {
  pathId: 'LP001', title: 'Onboarding', revision: 3, available: true, assignedOn: null, dueOn: null, percent: null,
  modules: [{ courseId: 'C1', title: course.title, active: true, mandatory: true }],
}

function setup(status = 200) {
  const writes: { url: string; method: string; body: unknown }[] = []
  const reads: string[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST' || init?.method === 'PUT') {
      writes.push({ url, method: init.method, body: JSON.parse(String(init.body)) })
      return Response.json(status === 200 ? { created: true } : { status }, { status })
    }
    reads.push(url)
    const assigned = writes.some((write) => write.url.endsWith('/assignments')) && status === 200
    const item = assigned ? { ...path, assignedOn: '2026-12-01', dueOn: '2099-12-30', percent: 0 } : path
    return Response.json({ items: [item], totalPages: 1 })
  }))
  return { writes, reads, user: userEvent.setup() }
}

afterEach(() => vi.unstubAllGlobals())

describe('Learning paths', () => {
  it('assigns to the open team member and refreshes the deadline without offering a second assignment', async () => {
    const { user, writes, reads } = setup()
    await renderWithProviders(<LearningPaths person={{ id: 'p1', name: 'Ana' }} />, { role: 'Manager' })
    await user.click(await screen.findByRole('button', { name: 'Assign path' }))
    expect(reads[0]).toContain('personId=p1')
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('Ana')).toBeInTheDocument()
    const confirm = dialog.getByRole('button', { name: 'Assign path' })
    expect(confirm).toBeDisabled()
    fireEvent.change(dialog.getByLabelText('Target date'), { target: { value: '2099-12-30' } })
    await user.click(confirm)
    expect(await screen.findByText(/Due .*2099/)).toBeInTheDocument()
    expect(writes).toEqual([{ url: base + '/LP001/assignments', method: 'POST', body: { personId: 'p1', targetDate: '2099-12-30', revision: 3 } }])
    expect(screen.queryByRole('button', { name: 'Assign path' })).toBeNull()
  })

  it('saves an ordered sequence with at least one required course', async () => {
    const { user, writes } = setup()
    await renderWithProviders(<LearningPaths courses={[course, { ...course, id: 'C2', title: 'Practice' }]} />, { role: 'Training' })
    await user.click(screen.getByRole('button', { name: 'New learning path' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText('Path name'), 'Introduction')
    const save = dialog.getByRole('button', { name: 'Save learning path' })
    const add = dialog.getByRole('button', { name: 'Add module' })
    await user.click(dialog.getByRole('radio', { name: /Foundations/ }))
    await user.click(add)
    await user.click(dialog.getByRole('checkbox'))
    expect(save).toBeDisabled()
    await user.click(dialog.getByRole('radio', { name: /Practice/ }))
    await user.click(add)
    await user.click(dialog.getByRole('button', { name: 'Move Practice up' }))
    await user.click(save)
    expect(await screen.findByText('Learning path saved.')).toBeInTheDocument()
    expect(writes).toEqual([{ url: base, method: 'POST', body: { title: 'Introduction', modules: [{ courseId: 'C2', mandatory: true }, { courseId: 'C1', mandatory: false }] } }])
  })

  it('keeps edits open on a revision conflict', async () => {
    const { user, writes } = setup(409)
    await renderWithProviders(<LearningPaths courses={[course]} />, { role: 'Training' })
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.type(screen.getByLabelText('Path name'), ' II')
    await user.click(screen.getByRole('button', { name: 'Save learning path' }))
    expect(await screen.findByText(/Reload the catalogue/)).toBeInTheDocument()
    expect(screen.getByLabelText('Path name')).toHaveValue('Onboarding II')
    expect(writes[0]).toMatchObject({ url: base + '/LP001', method: 'PUT', body: { revision: 3, title: 'Onboarding II' } })
  })
})
