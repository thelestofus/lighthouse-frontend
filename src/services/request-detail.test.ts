import { describe, expect, it } from 'vitest'
import { getRequestDetail } from './request-detail'

describe('getRequestDetail', () => {
  it('returns R055 with the board history', async () => {
    const detail = await getRequestDetail('R055')
    expect(detail?.request.courseId).toBe('C00055')
    expect(detail?.attachments).toEqual([])
    expect(detail?.history).toHaveLength(4)
    expect(detail?.cancellation?.history.map((event) => event.what)).toEqual(['Request cancelled', 'Approved by the Manager', 'Request sent to Adriana Ramos'])
  })

  it('does not show R055 under another id', async () => {
    expect(await getRequestDetail('R001')).toBeNull()
  })
})
