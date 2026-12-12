import { apiJson } from './api'
import { dataSource, loadData } from './client'
import { teamFromApi } from './team-api'
import type { ApiTeamResponse, Team, TeamData, TeamStateCount } from './types/manager'

const STATE_ORDER = ['Non-Compliant', 'At Risk', 'Compliant', 'Unresolved'] as const

export async function getTeamData(): Promise<TeamData> {
  if (dataSource() === 'api') return teamFromApi(await apiJson<ApiTeamResponse>('/api/compliance/team'))
  return loadData<TeamData>('manager/team')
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
