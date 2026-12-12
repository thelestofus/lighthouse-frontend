import type { StateKey } from '../../components/StateBadge/StateBadge'
import type { CompliancePersonResponse, PersonDetailRecord } from './manager'

export interface UnitPerson {
  id: string
  name: string | null
  jobTitle: string | null
  businessUnit: string
  category: string | null
  state: StateKey
  obligations: number
  nonCompliant: number
  atRisk: number
  compliant: number
}

export interface PeopleFixture {
  referenceDate: string
  rows: UnitPerson[]
}

export interface TrainingProfile {
  team: string | null
  entryDate: string | null
  manager: string | null
}

export type TrainingCompliance = Pick<PersonDetailRecord, 'headline' | 'recoveryPlan' | 'obligations'> & { profile: TrainingProfile }

export interface TrainingPersonView {
  person: UnitPerson
  referenceDate: string
  detail: TrainingCompliance | null
}

export interface ApiTrainingPerson {
  person: UnitPerson
  referenceDate: string
  detail: Omit<CompliancePersonResponse, 'profile'> & { profile: TrainingProfile }
}
