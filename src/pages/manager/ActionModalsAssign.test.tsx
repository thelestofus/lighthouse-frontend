import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../services/api'
import { assignCourse } from '../../services/manager-assignments'
import { renderWithProviders } from '../../test/render'
import { ActionModals } from './ActionModals'

vi.mock('../../services/manager-assignments', () => ({ assignCourse: vi.fn() }))

const actions = {
  referenceDate: '2026-12-10',
  recommendable: [{ id: 'C1', title: 'Course one', provider: 'IFCAM', durationHours: 1 }],
  assignable: [{ id: 'C1', title: 'Course one', provider: 'IFCAM', durationHours: 1 }],
  teamReminderMessage: 'Message',
}

async function open(kind: 'rec' | 'assign', onDone = vi.fn()) {
  await renderWithProviders(<ActionModals kind={kind} targets={[{ id: 'p1', name: 'Ana', time: '' }, { id: 'p2', name: 'Rui', time: '' }]} showTargets actions={actions} message="" onClose={() => undefined} onDone={onDone} />, { role: 'Manager' })
  return { user: userEvent.setup(), dialog: await screen.findByRole('dialog'), onDone }
}

describe('recommend and assign modals', () => {
  beforeEach(() => vi.mocked(assignCourse).mockReset())

  it('recommends to every target, stays busy while sending and reports the skipped people', async () => {
    let finish: (value: { created: number; skipped: number }) => void = () => undefined
    vi.mocked(assignCourse).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const { user, dialog, onDone } = await open('rec')
    const send = within(dialog).getByRole('button', { name: 'Send recommendation' })
    await user.click(send)
    await waitFor(() => expect(send).toBeDisabled())
    expect(assignCourse).toHaveBeenCalledWith({ personIds: ['p1', 'p2'], courseId: 'C1', type: 'RECOMMENDED', targetDate: null })
    finish({ created: 1, skipped: 1 })
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('Course one recommended to 2 people. 1 already had it and were skipped.'))
  })

  it('says nothing changed when everybody already had the course', async () => {
    vi.mocked(assignCourse).mockResolvedValue({ created: 0, skipped: 2 })
    const { user, dialog, onDone } = await open('rec')
    await user.click(within(dialog).getByRole('button', { name: 'Send recommendation' }))
    expect(await within(dialog).findByText('Everyone selected already has this course. Nothing changed.')).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
  })

  it('shows the refusal of the server when the course is not available', async () => {
    vi.mocked(assignCourse).mockRejectedValueOnce(
      new ApiError({ status: 409, title: 'Conflict', detail: '', instance: '/api/learning/assignments/bulk', correlationId: 'c', fieldErrors: [], retryAfterSeconds: null }),
    )
    const { user, dialog, onDone } = await open('rec')
    await user.click(within(dialog).getByRole('button', { name: 'Send recommendation' }))
    expect(await within(dialog).findByText('The course does not exist or is not active. Choose another course.')).toBeInTheDocument()
    expect(onDone).not.toHaveBeenCalled()
  })
})
