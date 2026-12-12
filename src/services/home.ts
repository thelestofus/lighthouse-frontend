import type { StateKey } from '../components/StateBadge/StateBadge'
import { apiJson } from './api'
import { dataSource, loadData } from './client'

export interface StartCourse {
  courseId: string
  title: string
  durationHours: number
  catalogueRow: number
  due?: string
  overdue?: boolean
  state?: StateKey
}

export interface NextCourse {
  courseId: string
  title: string
  progress: number
  trainingStatus: StateKey
  due: string
  overdue: boolean
  state: StateKey
  durationHours?: number | null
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

interface ApiNextCourse extends Omit<NextCourse, 'progress'> {
  progress?: number
}

interface ApiEmployeeHome extends Omit<EmployeeHome, 'next'> {
  next: ApiNextCourse[]
}

export function mapEmployeeHome(home: ApiEmployeeHome): EmployeeHome {
  return { ...home, next: home.next.map((course) => ({ ...course, progress: course.progress ?? 0 })) }
}

export async function getEmployeeHome(): Promise<EmployeeHome> {
  if (dataSource() !== 'api') return loadData<EmployeeHome>('employee/home')
  return mapEmployeeHome(await apiJson<ApiEmployeeHome>('/api/compliance/me/home'))
}

export function startHours(home: EmployeeHome): number {
  return home.start.reduce((sum, course) => sum + course.durationHours, 0)
}

export interface HomeCard {
  courseId: string
  title: string
  durationHours: number | null
  due?: string
  overdue: boolean
  state?: StateKey
  progress: number
}

const SEVERITY: Partial<Record<StateKey, number>> = { 'Non-Compliant': 0, 'At Risk': 1, Compliant: 2 }

function byNeed(a: HomeCard, b: HomeCard): number {
  if (a.overdue !== b.overdue) return a.overdue ? -1 : 1
  const severity = (SEVERITY[a.state ?? 'Compliant'] ?? 3) - (SEVERITY[b.state ?? 'Compliant'] ?? 3)
  if (severity !== 0) return severity
  return (a.due ?? '9999').localeCompare(b.due ?? '9999')
}

function startCard(course: StartCourse, status: NextCourse | undefined): HomeCard {
  return {
    courseId: course.courseId,
    title: course.title,
    durationHours: course.durationHours,
    due: course.due ?? status?.due,
    overdue: course.overdue ?? status?.overdue ?? false,
    state: course.state ?? status?.state,
    progress: status?.progress ?? 0,
  }
}

export function startCards(home: EmployeeHome): HomeCard[] {
  const status = new Map(home.next.map((course) => [course.courseId, course]))
  return home.start.map((course) => startCard(course, status.get(course.courseId))).sort(byNeed)
}

export function nextCards(home: EmployeeHome): HomeCard[] {
  const started = new Set(home.start.map((course) => course.courseId))
  return home.next
    .filter((course) => !started.has(course.courseId))
    .map((course) => ({ courseId: course.courseId, title: course.title, durationHours: course.durationHours ?? null, due: course.due, overdue: course.overdue, state: course.state, progress: course.progress }))
    .sort(byNeed)
}
