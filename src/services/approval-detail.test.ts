import { describe, expect, it } from 'vitest'
import { getApprovalDetail } from './approval-detail'

describe('getApprovalDetail', () => {
  it('returns the representative request with the requester card', async () => {
    const view = await getApprovalDetail('R088')
    expect(view?.request.subject).toBe('Where to learn more about Copilot')
    expect(view?.requester).toMatchObject({ name: 'Vasco Henriques', state: 'Non-Compliant', overdueCount: 7, jobTitle: 'Application Support Engineer' })
    expect(view?.reachesFinance).toBe(true)
    expect(view?.detail?.rejectReasons).toHaveLength(3)
    expect(view?.detail?.brief?.freeAlternatives.map((item) => item.id)).toEqual(['C00073', 'C00119'])
  })

  it('builds other requests from the list row without a detail record', async () => {
    const view = await getApprovalDetail('R005')
    expect(view).toMatchObject({ detail: null, requester: null, reachesFinance: false, request: { person: 'Antonio Almeida' } })
  })

  it('returns null for a request the manager cannot see', async () => {
    expect(await getApprovalDetail('R999')).toBeNull()
  })
})
