import { describe, expect, it } from 'vitest'
import { getSync } from './sync'

describe('getSync', () => {
  it('holds the five inputs and the single run step of the board', async () => {
    const data = await getSync()
    expect(data.inputs.map((input) => input.title)).toEqual(['HR export', 'Previous directory', 'Movements', 'PIFOR training list', 'Structure reference'])
    expect(data.inputs[0].count).toEqual({ value: 2360, unit: 'rows' })
    expect(data.run.steps).toEqual([{ label: 'Comparing directory rows with HR', rowsCompared: 1155, progressPercent: 60, durationMs: 1200 }])
    expect(data.initial.step).toBe('ready')
  })

  it('keeps the causes at 1,989 against 1,980 field changes as in the board', async () => {
    const { result } = await getSync()
    expect(result.causes.reduce((sum, cause) => sum + cause.count, 0)).toBe(1989)
    expect(result.fieldChanges).toBe(1980)
    expect(result).toMatchObject({ kept: 1118, added: 128, removed: 24, exceptions: 13 })
    expect(result.changes).toHaveLength(22)
    expect(result.changes[11]).toMatchObject({ externalId: 'I9000028', type: 'Modified', after: 'Senior Synthetic Specialist' })
    expect(result.exceptionList.map((item) => item.people)).toEqual([13, 1, 487, 17])
  })
})
