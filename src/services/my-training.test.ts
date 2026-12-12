import { describe, expect, it } from 'vitest'
import { getMyTraining } from './my-training'

describe('getMyTraining', () => {
  it('matches the My training boards', async () => {
    const data = await getMyTraining()
    expect(data.summary).toEqual({ completed: 3, total: 9, overdue: 4, dueSoon: 1, dueSoonDays: 5 })
    expect(data.tabs.map((tab) => [tab.key, tab.count])).toEqual([
      ['todo', 6],
      ['rec', 2],
      ['vol', 0],
      ['path', 0],
      ['done', 3],
      ['acc', 0],
    ])
    expect(data.initial.sorts).toEqual({ todo: { column: 'due', direction: 1 }, done: { column: 'completedOn', direction: -1 } })
    expect(data.todo.map((row) => row.id)).toEqual(['C00012', 'C00010', 'C00013', 'C00055', 'C00175', 'C00295'])
    expect(data.todo[3]).toMatchObject({ due: '2026-12-01', durationHours: null, state: 'Non-Compliant', evidenceId: 'e055' })
    expect(data.completed[0]).toMatchObject({ id: 'C00006', completedOn: '2024-12-30', durationHours: 1.1333 })
    expect(data.paths[0]).toMatchObject({ id: 'LP001', percent: 60, completedModules: 3, mandatoryModules: 5 })
    expect(data.paths[0].modules.filter((module) => module.state === 'Completed')).toHaveLength(3)
    expect(data.access.map((row) => row.mandatory.total)).toEqual([6, 3, 0])
    expect(data.evidence.map((item) => item.id)).toEqual(['e2024', 'e055', 'e175', 'e295', 'c004', 'c005', 'c006', 'lp', 'lic', 'ifc'])
  })
})
