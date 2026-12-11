import { getCourseForm } from '../services/course-form'
import { useResource } from './useResource'

export function useCourseForm(courseId: string | null) {
  return useResource(() => getCourseForm(courseId), `course-form:${courseId ?? 'new'}`)
}
