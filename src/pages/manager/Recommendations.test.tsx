import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { Recommendations } from './PersonSections'

const items = [
  { id: 'A1', courseId: 'C1', title: 'Agentic AI for Developers', provider: 'LinkedIn', accepted: false, recommendedOn: '2026-12-01' },
  { id: 'A2', courseId: 'C2', title: 'Ethics and you', provider: 'IFCAM', accepted: true, recommendedOn: '2026-11-20' },
]

describe('Recommendations', () => {
  it('lists each course with its platform, date and status and opens it', async () => {
    const onOpen = vi.fn()
    await renderWithProviders(<Recommendations name="Ana" items={items} onRecommend={() => undefined} onOpen={onOpen} />)
    expect(screen.getByText('LinkedIn Learning · recommended on 01/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Waiting to accept')).toBeInTheDocument()
    expect(screen.getByText('Accepted')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Agentic AI for Developers' }))
    expect(onOpen).toHaveBeenCalledWith(items[0])
    expect(screen.getByRole('button', { name: 'Recommend another course' })).toBeInTheDocument()
  })
})
