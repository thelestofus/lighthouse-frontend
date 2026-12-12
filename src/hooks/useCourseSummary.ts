import { fetchCourse } from '../services/catalogue-api'
import { useResource } from './useResource'

export function useCourseSummary(courseId: string) {
  return useResource(() => fetchCourse(courseId), `course-summary:${courseId}`)
}
