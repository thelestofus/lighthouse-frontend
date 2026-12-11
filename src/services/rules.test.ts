import { describe, expect, it } from 'vitest'
import { getRules, isWholeNumberText } from './rules'

describe('getRules', () => {
  it('starts on 15/12/2026 with the five default parameters', async () => {
    const data = await getRules()
    expect(data.referenceDates[data.initial.dateIndex]).toBe('2026-12-15')
    expect(data.parameters.map((p) => [p.value, p.unit])).toEqual([[20, 'hours'], [15, 'days'], [30, 'days'], [60, 'days'], [30, 'days']])
    expect(data.notification.value).toBe('When a status changes')
  })

  it('previews the obligations that change on each date', async () => {
    const { previews } = await getRules()
    expect(previews[1]).toMatchObject({ comparedWith: '2026-12-10', becomeAtRisk: 53, becomeNonCompliant: 0, peopleToAtRisk: 8 })
    expect(previews[2]).toMatchObject({ comparedWith: '2026-12-15', becomeNonCompliant: 31, becomeAtRisk: 20, moreAffected: 25 })
    expect(previews[2].affected).toHaveLength(6)
  })
})

describe('isWholeNumberText', () => {
  it('accepts digits only', () => {
    expect(isWholeNumberText('15')).toBe(true)
    expect(isWholeNumberText('1.5')).toBe(false)
    expect(isWholeNumberText('')).toBe(false)
  })
})
