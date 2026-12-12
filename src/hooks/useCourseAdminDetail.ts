import { getCourseAdminDetail } from '../services/course-admin-detail'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useCourseAdminDetail(courseId: string) {
  const { scenarioId } = useSelectedScenario()
  return useResource(() => getCourseAdminDetail(courseId), `course-admin-detail:${scenarioId ?? 'baseline'}:${courseId}`)
}
