import type { ApiTeamResponse, HoursGroup, TeamData, TeamRow } from './types/manager'

const FASTEST_THRESHOLD_HOURS = 2

function round(value: number): number {
  return Math.round(value * 10000) / 10000
}

function hoursGroupsOf(rows: readonly TeamRow[]): HoursGroup[] {
  const overdue = rows.filter((row) => row.state === 'Non-Compliant')
  const under = overdue.filter((row) => row.overdueHours < FASTEST_THRESHOLD_HOURS)
  const counts = new Map<number, number>()
  for (const row of overdue) if (row.overdueHours >= FASTEST_THRESHOLD_HOURS) counts.set(row.overdueHours, (counts.get(row.overdueHours) ?? 0) + 1)
  const each: HoursGroup[] = [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([hours, people]) => ({ people, kind: 'each', hours }))
  return under.length > 0 ? [{ people: under.length, kind: 'under', hours: FASTEST_THRESHOLD_HOURS }, ...each] : each
}

export function teamFromApi(response: ApiTeamResponse): TeamData {
  const rows = response.rows.map((row) => ({ ...row, overdueHours: round(row.overdueHours) }))
  const { summary } = response
  const fastest = rows.filter((row) => row.state === 'Non-Compliant' && row.overdueHours < FASTEST_THRESHOLD_HOURS)
  return {
    ...response,
    rows,
    summary: {
      fastestThresholdHours: FASTEST_THRESHOLD_HOURS,
      hoursGroups: hoursGroupsOf(rows),
      weekAnswer: {
        shortestCourseTitle: '',
        shortestCourseHours: 0,
        peopleNeedingOnlyIt: fastest.filter((row) => row.overdueCount === 1).length,
        noDurationPersonId: fastest.find((row) => row.missingDurations > 0)?.id ?? '',
      },
      ...summary,
      totalOverdueHours: round(summary.totalOverdueHours),
    },
  }
}
