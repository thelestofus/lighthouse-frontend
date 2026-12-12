import { deactivateApiCourse, updateApiCourse } from './catalogue-api'
import { afterLatency, dataSource } from './client'
import { blankToNull, courseCommandOf } from './course-form'
import type { CourseAdminDetail } from './types/training-admin'

export interface CourseStatus {
  active: boolean
  version: number | null
}

export async function deactivateCourse(detail: CourseAdminDetail): Promise<CourseStatus> {
  if (dataSource() !== 'api') return afterLatency({ active: false, version: null })
  const saved = await deactivateApiCourse(detail.course.id)
  return { active: saved.active, version: saved.version }
}

export async function activateCourse(detail: CourseAdminDetail, version: number | null): Promise<CourseStatus> {
  if (dataSource() !== 'api') return afterLatency({ active: true, version: null })
  const saved = await updateApiCourse(detail.course.id, courseCommandOf({ ...detail.course, active: true }, { url: detail.url, description: detail.description?.text ?? null }, version))
  return { active: saved.active, version: saved.version }
}

export async function saveCourseDescription(detail: CourseAdminDetail, text: string, current: CourseStatus): Promise<CourseStatus> {
  if (dataSource() !== 'api') return afterLatency(current)
  const command = courseCommandOf({ ...detail.course, active: current.active }, { url: detail.url, description: blankToNull(text) }, current.version)
  const saved = await updateApiCourse(detail.course.id, command)
  return { active: saved.active, version: saved.version }
}
