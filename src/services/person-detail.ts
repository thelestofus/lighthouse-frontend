import { apiJson, ApiError } from './api'
import { dataSource, loadData } from './client'
import { mergeCompliance } from './person-detail-api'
import { fetchPersonLearning } from './person-detail-learning-api'
import { getTeamData } from './team'
import type { CompliancePersonResponse, OutsideSample, PersonDetailRecords, PersonDetailView, TeamData, TeamRow } from './types/manager'

export function nameFromPersonId(personId: string): string {
  return personId
    .split('.')
    .filter((part) => part !== '' && !/^\d+$/.test(part) && part !== 'int')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

async function getComplianceRecord(personId: string): Promise<CompliancePersonResponse | null> {
  try {
    return await apiJson<CompliancePersonResponse>(`/api/compliance/team/${encodeURIComponent(personId)}`)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

function outsideTeam(personId: string, personName: string, team: TeamData): PersonDetailView {
  return { kind: 'outside-team', personId, personName, manager: team.manager, directReports: team.rows.length }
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
  return view ?? outsideTeam(personId, nameFromPersonId(personId), team)
}

async function getPersonDetailFromFixtures(personId: string): Promise<PersonDetailView> {
  const [team, records, sample] = await Promise.all([getTeamData(), loadData<PersonDetailRecords>('manager/person-detail'), loadData<OutsideSample>('manager/outside-team')])
  const person = team.rows.find((row) => row.id === personId)
  if (!person) return outsideTeam(personId, personId === sample.id ? sample.name : nameFromPersonId(personId), team)
  return { kind: 'direct-report', person, manager: team.manager, referenceDate: team.referenceDate, detail: records[person.id] ?? null }
}

export function getPersonDetail(personId: string): Promise<PersonDetailView> {
  return dataSource() === 'api' ? getPersonDetailFromApi(personId) : getPersonDetailFromFixtures(personId)
}
