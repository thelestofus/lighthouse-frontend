import { describe, expect, it } from 'vitest'
import { getFinanceRequestDetail } from './finance-request-detail'

describe('getFinanceRequestDetail', () => {
  it('returns the representative request with its approval steps', async () => {
    const view = await getFinanceRequestDetail('R006')
    expect(view?.row).toMatchObject({ person: 'Hugo Almeida', course: 'SI MOOC SECURITY - PASS', decided: '2026-11-23' })
    expect(view?.detail?.steps.map((step) => step.approvalRef)).toEqual(['AP006-1', 'AP006-2', 'AP006-3'])
    expect(view?.detail?.durationHours).toBe(1.1333)
    expect(view?.detail?.costCentre).toBeNull()
  })

  it('builds another decided request from the list row only', async () => {
    expect(await getFinanceRequestDetail('R012')).toMatchObject({ detail: null, row: { person: 'Salvador Barros' } })
  })

  it('returns null when Finance never decided the request', async () => {
    expect(await getFinanceRequestDetail('R088')).toBeNull()
  })
})
