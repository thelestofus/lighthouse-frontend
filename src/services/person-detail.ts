import { apiJson, ApiError } from './api'
import { dataSource, loadData } from './client'
import { mergeCompliance } from './person-detail-api'
import { fetchPersonLearning } from './person-detail-learning-api'
import { getTeamData } from './team'
import type { CompliancePersonResponse, PersonDetailRecords, PersonDetailView, TeamData, TeamRow } from './types/manager'

export async function getComplianceRecord(personId: string): Promise<CompliancePersonResponse | null> {
  try {
    return await apiJson<CompliancePersonResponse>(`/api/compliance/team/${encodeURIComponent(personId)}`)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

function outsideTeam(personId: string, team: TeamData): PersonDetailView {
  return { kind: 'outside-team', personId, manager: team.manager, directReports: team.rows.length }
}

async function getApiDetail(person: TeamRow, team: TeamData): Promise<PersonDetailView | null> {
  const [response, learning] = await Promise.all([getComplianceRecord(person.id), fetchPersonLearning(person.id)])
  if (!response) return null
  const context = { name: person.name, manager: team.manager, referenceDate: team.referenceDate }
  return { kind: 'direct-report', person, manager: team.manager, referenceDate: team.referenceDate, detail: mergeCompliance(response, context, learning) }
}

async function getPersonDetailFromApi(personId: string): Promise<PersonDetailView> {
  const team = await getTeamData()
  const person = team.rows.find((row) => row.id === personId)
  const view = person ? await getApiDetail(person, team) : null
  return view ?? outsideTeam(personId, team)
}

async function getPersonDetailFromFixtures(personId: string): Promise<PersonDetailView> {
  const [team, records] = await Promise.all([getTeamData(), loadData<PersonDetailRecords>('manager/person-detail')])
  const person = team.rows.find((row) => row.id === personId)
  if (!person) return outsideTeam(personId, team)
  const record = records[person.id]
  const detail = record ? { ...record, recommendations: record.recommendations.map((title) => ({ id: title, courseId: null, title, provider: null, accepted: false, recommendedOn: null })) } : null
  return { kind: 'direct-report', person, manager: team.manager, referenceDate: team.referenceDate, detail }
}

export function getPersonDetail(personId: string): Promise<PersonDetailView> {
  return dataSource() === 'api' ? getPersonDetailFromApi(personId) : getPersonDetailFromFixtures(personId)
}
