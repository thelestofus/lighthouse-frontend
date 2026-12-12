import { describe, expect, it } from 'vitest'
import { getRequests } from './requests'

describe('getRequests', () => {
  it('matches the requests board', async () => {
    const data = await getRequests()
    expect(data.requests).toHaveLength(1)
    expect(data.requests[0]).toMatchObject({ id: 'R055', costEur: 0, sentOn: '2026-11-20', currentStep: 'Training', state: 'Pending', statusLabel: 'Waiting for Training' })
    expect(data.requests[0].steps.map((step) => step.status)).toEqual(['done', 'now', 'skip'])
    const options = data.newRequest.courses.map((course) => course.id)
    expect(options).toContain('C00064')
    expect(options).not.toContain('C00010')
    expect(options).not.toContain('C00006')
  })
})
