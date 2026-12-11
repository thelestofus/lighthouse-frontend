import { fromFixture } from './client'
import type { Team, TeamData, TeamStateCount } from './types/manager'

const STATE_ORDER = ['Non-Compliant', 'At Risk', 'Compliant', 'Unresolved'] as const

export function getTeamData(): Promise<TeamData> {
  return fromFixture<TeamData>(() => import('./fixtures/manager/team.json') as Promise<{ default: TeamData }>)
}

export async function getTeam(): Promise<Team> {
  const data = await getTeamData()
  const stateCounts: TeamStateCount[] = STATE_ORDER.map((state) => ({
    state,
    count: data.rows.filter((row) => row.state === state).length,
  }))
  const fastest = data.rows.filter((row) => row.state === 'Non-Compliant' && row.overdueHours < data.summary.fastestThresholdHours)
  return { ...data, stateCounts, fastest }
}
