import { describe, expect, it } from 'vitest'
import { getCertificationDetail } from './certification-detail'

describe('getCertificationDetail', () => {
  it('returns CERT055 with the board history and window', async () => {
    const detail = await getCertificationDetail('CERT055')
    expect(detail?.certificate.evidenceRef).toBe('evidence://synthetic/CERT055')
    expect(detail?.warningWindowStartsOn).toBe('2026-10-02')
    expect(detail?.history.map((event) => event.date)).toEqual([null, null])
  })

  it('does not show CERT055 under another id', async () => {
    expect(await getCertificationDetail('CERT001')).toBeNull()
  })
})
