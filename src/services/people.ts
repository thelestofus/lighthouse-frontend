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

const PEOPLE_PAGE_CAP = 20

export interface PeopleScope {
  businessUnit: string | null
  category: string | null
}

function inCategory(row: UnitPerson, scope: PeopleScope): boolean {
  return scope.category === null || row.category === scope.category
}

export async function getPeople(scope: PeopleScope): Promise<UnitPerson[]> {
  if (dataSource() !== 'api') {
    const fixture = await peopleFixture()
    return fixture.rows.filter((row) => (scope.businessUnit === null || row.businessUnit === scope.businessUnit) && inCategory(row, scope))
  }
  const query = scenarioQuery(scope.businessUnit === null ? {} : { bu: scope.businessUnit })
  const rows = await requestWithScenario(() => fetchAllPages<UnitPerson>(`/api/compliance/people${query}`, PEOPLE_PAGE_CAP))
  return rows.filter((row) => inCategory(row, scope))
}

export function getUnitPeople(businessUnit: string): Promise<UnitPerson[]> {
  return getPeople({ businessUnit, category: null })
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
