import { apiJson } from './api'
import { fetchAllPages } from './api-pages'

export interface PathCourse {
  courseId: string
  title: string
  mandatory: boolean
  active: boolean
}

export interface PathDefinition {
  pathId: string
  title: string
  revision: number
  available: boolean
  modules: PathCourse[]
  assignedOn: string | null
  dueOn: string | null
  percent: number | null
}

interface AssignmentResult {
  created: boolean
  targetDate: string | null
}

const PATHS = '/api/learning/paths'

export function learningPaths(personId?: string): Promise<PathDefinition[]> {
  const filter = personId ? '?personId=' + encodeURIComponent(personId) : ''
  return fetchAllPages<PathDefinition>(PATHS + '/catalogue' + filter)
}

export function saveLearningPath(path: PathDefinition | null, title: string, courses: PathCourse[]) {
  const modules = courses.map(({ courseId, mandatory }) => ({ courseId, mandatory }))
  return apiJson<PathDefinition>(path ? PATHS + '/' + encodeURIComponent(path.pathId) : PATHS, {
    method: path ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: title.trim(), modules, revision: path?.revision }),
  })
}

export function assignLearningPath(path: PathDefinition, personId: string, targetDate: string) {
  return apiJson<AssignmentResult>(PATHS + '/' + encodeURIComponent(path.pathId) + '/assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personId, targetDate, revision: path.revision }),
  })
}
