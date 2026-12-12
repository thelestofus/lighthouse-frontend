import { describe, expect, it } from 'vitest'
import { groupActivity, wholeSeconds } from './askActivity'

describe('groupActivity', () => {
  it('groups consecutive steps of the same activity and outcome and keeps the last time', () => {
    const groups = groupActivity([
      { activity: 'list_views', outcome: 'success', elapsedMs: 100 },
      { activity: 'describe_view', outcome: 'success', elapsedMs: 300 },
      { activity: 'describe_view', outcome: 'success', elapsedMs: 900 },
      { activity: 'run_sql', outcome: 'rejected', elapsedMs: 1500 },
      { activity: 'run_sql', outcome: 'success', elapsedMs: 2600 },
      { activity: 'describe_view', outcome: 'success', elapsedMs: 3000 },
    ])
    expect(groups).toEqual([
      { activity: 'list_views', outcome: 'success', count: 1, elapsedMs: 100 },
      { activity: 'describe_view', outcome: 'success', count: 2, elapsedMs: 900 },
      { activity: 'run_sql', outcome: 'rejected', count: 1, elapsedMs: 1500 },
      { activity: 'run_sql', outcome: 'success', count: 1, elapsedMs: 2600 },
      { activity: 'describe_view', outcome: 'success', count: 1, elapsedMs: 3000 },
    ])
  })

  it('returns nothing for no steps', () => {
    expect(groupActivity([])).toEqual([])
  })
})

describe('wholeSeconds', () => {
  it('rounds to whole seconds', () => {
    expect([wholeSeconds(0), wholeSeconds(1499), wholeSeconds(1500), wholeSeconds(20_200)]).toEqual([0, 1, 2, 20])
  })
})
