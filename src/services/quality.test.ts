import { describe, expect, it } from 'vitest'
import { getQuality } from './quality'

describe('getQuality', () => {
  it('holds the evaluation numbers of the board', async () => {
    const data = await getQuality()
    expect(data.answers).toEqual({ total: 60, matched: 58, regenerated: 2 })
    expect(data.attacks).toEqual({ tried: 24, stopped: 24 })
    expect(data.layers.reduce((sum, layer) => sum + layer.stopped, 0)).toBe(data.attacks.stopped)
    expect(data.speed).toEqual({ medianSeconds: 3.2, slowestFivePercentSeconds: 7.9, costPerAnswer: { amount: 0.05, currency: 'USD' } })
    expect(data.models).toHaveLength(3)
  })
})
