import { fromFixture } from './client'
import { getTeamData } from './team'
import type { OutsideSample, PersonDetailRecord, PersonDetailView } from './types/manager'

function getPersonRecord(): Promise<PersonDetailRecord> {
  return fromFixture<PersonDetailRecord>(() => import('./fixtures/manager/person-detail.json') as Promise<{ default: PersonDetailRecord }>)
}

function getOutsideSample(): Promise<OutsideSample> {
  return fromFixture<OutsideSample>(() => import('./fixtures/manager/outside-team.json') as Promise<{ default: OutsideSample }>)
}

export function nameFromPersonId(personId: string): string {
  return personId
    .split('.')
    .filter((part) => part !== '' && !/^\d+$/.test(part) && part !== 'int')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export async function getPersonDetail(personId: string): Promise<PersonDetailView> {
  const [team, record, sample] = await Promise.all([getTeamData(), getPersonRecord(), getOutsideSample()])
  const person = team.rows.find((row) => row.id === personId)
  if (!person) {
    const personName = personId === sample.id ? sample.name : nameFromPersonId(personId)
    return { kind: 'outside-team', personId, personName, manager: team.manager, directReports: team.rows.length }
  }
  return {
    kind: 'direct-report',
    person,
    manager: team.manager,
    referenceDate: team.referenceDate,
    detail: record.personId === personId ? record : null,
  }
}
