import { apiJson, ApiError } from './api'
import { fetchAllPages } from './api-pages'
import type { ApiPage } from './types/learning-api'
import { dataSource, fromFixture, loadData } from './client'
import { complianceFigures } from './person-detail-api'
import { requestWithScenario, withScenario } from './scenario-selection'
import type { PersonDetailRecords } from './types/manager'
import type { ApiTrainingPerson, PeopleFixture, TrainingPersonView, UnitPerson } from './types/people'

function peopleFixture(): Promise<PeopleFixture> {
  return fromFixture<PeopleFixture>(() => import('./fixtures/training/people.json') as Promise<{ default: PeopleFixture }>)
}

function scenarioQuery(params: Record<string, string> = {}): string {
  const query = withScenario(new URLSearchParams(params)).toString()
  return query === '' ? '' : `?${query}`
}

export function getUnitPeople(businessUnit: string): Promise<UnitPerson[]> {
  if (dataSource() === 'api') return requestWithScenario(() => fetchAllPages<UnitPerson>(`/api/compliance/people${scenarioQuery({ bu: businessUnit })}`))
  return peopleFixture().then((fixture) => fixture.rows.filter((row) => row.businessUnit === businessUnit))
}

const SEARCH_SIZE = 8

export async function searchPeople(query: string): Promise<UnitPerson[]> {
  if (dataSource() !== 'api') {
    const needle = query.trim().toLowerCase()
    return peopleFixture().then((fixture) => fixture.rows.filter((row) => (row.name ?? '').toLowerCase().includes(needle)).slice(0, SEARCH_SIZE))
  }
  const params = withScenario(new URLSearchParams({ q: query.trim(), page: '0', size: String(SEARCH_SIZE) }))
  const page = await requestWithScenario(() => apiJson<ApiPage<UnitPerson>>(`/api/compliance/people?${params}`))
  return page.items
}

function trainingPersonFromApi(response: ApiTrainingPerson): TrainingPersonView {
  const { person, referenceDate, detail } = response
  const figures = complianceFigures(detail, { name: person.name ?? person.id, referenceDate })
  return { person, referenceDate, detail: { ...figures, profile: detail.profile } }
}

async function personFromApi(personId: string): Promise<TrainingPersonView | null> {
  try {
    const response = await requestWithScenario(() => apiJson<ApiTrainingPerson>(`/api/compliance/people/${encodeURIComponent(personId)}${scenarioQuery()}`))
    return trainingPersonFromApi(response)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

async function personFromFixtures(personId: string): Promise<TrainingPersonView | null> {
  const [fixture, records] = await Promise.all([peopleFixture(), loadData<PersonDetailRecords>('manager/person-detail')])
  const person = fixture.rows.find((row) => row.id === personId)
  if (!person) return null
  const record = records[personId]
  const detail = record ? { profile: record.profile, headline: record.headline, recoveryPlan: record.recoveryPlan, obligations: record.obligations } : null
  return { person, referenceDate: fixture.referenceDate, detail }
}

export function getTrainingPerson(personId: string): Promise<TrainingPersonView | null> {
  return dataSource() === 'api' ? personFromApi(personId) : personFromFixtures(personId)
}
