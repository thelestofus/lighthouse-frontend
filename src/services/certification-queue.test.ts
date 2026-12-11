import { describe, expect, it } from 'vitest'
import { getCertificationQueue } from './certification-queue'

describe('getCertificationQueue', () => {
  it('matches the certification queue board', async () => {
    const queue = await getCertificationQueue()
    expect(queue.counts).toMatchObject({ pending: 12, validated: 48, all: 60, counted: 36, nonCompliant: 12, atRisk: 12, compliant: 12, notCountedPending: 12, notCountedNotRelevant: 12 })
    const cert010 = queue.rows.find((row) => row.id === 'CERT010')
    expect(cert010).toMatchObject({ daysToExpiry: -9, expiryBucket: 'Expired', effect: 'Non-Compliant', compliance: 'Not counted', note: 'onceValidated', row: 11 })
  })
})
