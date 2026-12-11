import type { StateKey } from '../components/StateBadge/StateBadge'
import { fromFixture } from './client'

export interface StartCourse {
  courseId: string
  title: string
  durationHours: number
  catalogueRow: number
}

export interface NextCourse {
  courseId: string
  title: string
  progress: number
  trainingStatus: StateKey
  due: string
  overdue: boolean
  state: StateKey
}

export interface DeadlineEvidence {
  entryDate: string
  due: string
  initialDays: number
  hrRow: number
  mappingFile: string
}

export interface EmployeeHome {
  referenceDate: string
  status: StateKey
  overdueCount: number
  start: StartCourse[]
  next: NextCourse[]
  deadline: DeadlineEvidence
  catalogueFile: string
}

export function getEmployeeHome(): Promise<EmployeeHome> {
  return fromFixture<EmployeeHome>(() => import('./fixtures/employee/home.json') as Promise<{ default: EmployeeHome }>)
}

export function startHours(home: EmployeeHome): number {
  return home.start.reduce((sum, course) => sum + course.durationHours, 0)
}
