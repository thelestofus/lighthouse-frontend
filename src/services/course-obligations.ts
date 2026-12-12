import { fetchMyAssignments } from './assignments-api'
import { dataSource, loadData } from './client'
import { fetchMyObligations } from './my-training-api'
import type { StateKey } from '../components/StateBadge/StateBadge'
import type { ObligationsResponse } from './types/employee-learning'
import type { EmployeeCourseObligation } from './types/employee-records'

interface CourseRows {
  todo: { id: string; due: string; state: StateKey; trainingStatus?: StateKey }[]
  completed: { id: string; due: string; completedOn: string | null }[]
}

export interface MyCourseStanding {
  obligations: Map<string, EmployeeCourseObligation>
  voluntary: ReadonlySet<string>
}

function byCourse(rows: CourseRows): Map<string, EmployeeCourseObligation> {
  const result = new Map<string, EmployeeCourseObligation>()
  for (const row of rows.todo) {
    result.set(row.id, { due: row.due, state: row.state, trainingStatus: row.trainingStatus ?? null, completedOn: null })
  }
  for (const row of rows.completed) {
    result.set(row.id, { due: row.due, state: 'Completed', trainingStatus: 'Completed', completedOn: row.completedOn })
  }
  return result
}

export async function getMyCourseStanding(): Promise<MyCourseStanding> {
  if (dataSource() !== 'api') return { obligations: byCourse(await loadData<ObligationsResponse>('employee/my-training')), voluntary: new Set() }
  const [obligations, assignments] = await Promise.all([fetchMyObligations(), fetchMyAssignments()])
  const result = byCourse(obligations)
  for (const assignment of assignments) {
    if (assignment.type === 'MANDATORY' && !result.has(assignment.courseId)) {
      result.set(assignment.courseId, { due: assignment.targetDate, state: null, trainingStatus: null, completedOn: null })
    }
  }
  const voluntary = new Set(assignments.filter((assignment) => assignment.type === 'VOLUNTARY').map((assignment) => assignment.courseId))
  return { obligations: result, voluntary }
}

export async function getMyCourseObligations(): Promise<Map<string, EmployeeCourseObligation>> {
  return (await getMyCourseStanding()).obligations
}
