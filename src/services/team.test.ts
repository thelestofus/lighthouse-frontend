import { describe, expect, it } from 'vitest'
import { createFormatter } from '../lib/format'
import { getTeam } from './team'

const fmt = createFormatter('en')

describe('getTeam', () => {
  it('keeps the 56 rows in board order with the state counts of the heading', async () => {
    const team = await getTeam()
    expect(team.rows).toHaveLength(56)
    expect(team.rows[0].id).toBe('duarte.azevedo.01201')
    expect(team.rows[55].id).toBe('beatriz.loureiro.01609')
    expect(team.stateCounts.map((item) => item.count)).toEqual([53, 1, 1, 1])
    expect(team.fastest).toHaveLength(8)
    expect(team.fastest.map((row) => row.id)).toEqual(team.rows.slice(0, 8).map((row) => row.id))
  })

  it('adds up to the team recovery total of the board', async () => {
    const team = await getTeam()
    const total = team.rows.reduce((sum, row) => sum + row.overdueHours, 0)
    expect(total).toBeCloseTo(team.summary.totalOverdueHours, 4)
    expect(fmt.hours(team.summary.totalOverdueHours)).toBe('218.2000 h')
    expect(team.summary.hoursGroups.reduce((sum, group) => sum + group.people, 0)).toBe(53)
  })

  it('reproduces the time to finish and the empty values of the board rows', async () => {
    const { rows } = await getTeam()
    const adriana = rows.find((row) => row.id === 'adriana.esteves.00279')
    const vasco = rows.find((row) => row.id === 'vasco.henriques.00443')
    expect(fmt.duration(rows[0].overdueHours)).toBe('1 h 08 min')
    expect(adriana).toMatchObject({ overdueCount: 4, missingDurations: 1, nextDue: '2026-12-15', oldestOverdue: '2024-10-31' })
    expect(adriana && fmt.duration(adriana.overdueHours)).toBe('1 h 40 min')
    expect(vasco && fmt.duration(vasco.overdueHours)).toBe('4 h 03 min')
    expect(rows.find((row) => row.state === 'Unresolved')).toMatchObject({ businessUnit: null, oldestOverdue: null })
  })
})
