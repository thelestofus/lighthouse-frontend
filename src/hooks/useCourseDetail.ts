import { getCourseDetail } from '../services/course-detail'
import { useResource } from './useResource'

export function useCourseDetail(courseId: string) {
  return useResource(() => getCourseDetail(courseId), `course-detail:${courseId}`)
}
