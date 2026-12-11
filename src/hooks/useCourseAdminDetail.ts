import { getCourseAdminDetail } from '../services/course-admin-detail'
import { useResource } from './useResource'

export function useCourseAdminDetail(courseId: string) {
  return useResource(() => getCourseAdminDetail(courseId), `course-admin-detail:${courseId}`)
}
