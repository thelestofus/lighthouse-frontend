import { describe, expect, it } from 'vitest'
import { getCertifications } from './certifications'

describe('getCertifications', () => {
  it('matches the certifications board', async () => {
    const data = await getCertifications()
    expect(data.certificates).toHaveLength(1)
    expect(data.certificates[0]).toMatchObject({ id: 'CERT055', issuer: 'Example Institute', obtainedOn: '2026-01-10', expiresOn: '2026-12-01', daysSinceExpiry: 9, state: 'Pending' })
    expect(data.renewalPreset).toMatchObject({ fileName: 'certificate-renewal.pdf', obtainedOn: '2026-12-05', expiresOn: '2028-12-05', renews: 'CERT055' })
  })
})
