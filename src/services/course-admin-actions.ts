import { deactivateApiCourse, updateApiCourse } from './catalogue-api'
import { afterLatency, dataSource } from './client'
import { activationCommand } from './course-form'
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
  const saved = await updateApiCourse(detail.course.id, activationCommand(detail.course, detail.url, version))
  return { active: saved.active, version: saved.version }
}
