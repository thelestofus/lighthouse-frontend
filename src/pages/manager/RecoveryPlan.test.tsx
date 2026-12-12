import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { RecoveryStep } from '../../services/types/manager'
import { RecoveryPlan } from './PersonSections'

function step(rank: number | null, courseId: string, durationHours: number | null): RecoveryStep {
  return { rank, courseId, title: `Course ${courseId}`, provider: 'IFCAM', dueDate: '2024-10-31', durationHours }
}

const steps = [step(1, 'C1', 0.25), step(2, 'C2', 0.5), step(3, 'C3', 0.75), step(null, 'C4', 1), step(null, 'C5', null)]

describe('RecoveryPlan', () => {
  it('numbers every step in order, not only the three shortest', async () => {
    await renderWithProviders(<RecoveryPlan steps={steps} hours={1.5} ranked={3} onOpenHours={() => undefined} />, { role: 'Manager', route: '/manager/team/p1' })
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(5)
    items.forEach((item, index) => {
      expect(within(item).getByText(`Course C${index + 1}`)).toBeInTheDocument()
      expect(within(item).getByText(String(index + 1))).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: '1 h 30 min' })).toBeInTheDocument()
  })
})
