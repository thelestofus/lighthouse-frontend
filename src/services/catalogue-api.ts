import { ApiError, apiJson } from './api'
import { fetchAllPages } from './api-pages'
import type { ApiCourse, ApiCourseCommand } from './types/learning-api'
import type { CatalogueCourse } from './types/employee-records'
import type { CatalogueCourseRecord } from './types/training-admin'

const CATALOGUE = '/api/learning/catalog'

function coursePath(courseId: string): string {
  return `${CATALOGUE}/${encodeURIComponent(courseId)}`
}

function sendJson(path: string, method: 'POST' | 'PUT', body?: ApiCourseCommand): Promise<ApiCourse> {
  return apiJson<ApiCourse>(path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
}

export function fetchActiveCourses(): Promise<ApiCourse[]> {
  return fetchAllPages<ApiCourse>(`${CATALOGUE}?active=true`)
}

export function fetchCourses(): Promise<ApiCourse[]> {
  return fetchAllPages<ApiCourse>(CATALOGUE)
}

export async function fetchCourse(courseId: string): Promise<ApiCourse | null> {
  try {
    return await apiJson<ApiCourse>(coursePath(courseId))
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export function createApiCourse(command: ApiCourseCommand): Promise<ApiCourse> {
  return sendJson(CATALOGUE, 'POST', command)
}

export function updateApiCourse(courseId: string, command: ApiCourseCommand): Promise<ApiCourse> {
  return sendJson(coursePath(courseId), 'PUT', command)
}

export function deactivateApiCourse(courseId: string): Promise<ApiCourse> {
  return sendJson(`${coursePath(courseId)}/deactivate`, 'POST')
}

export function mapCourse(course: ApiCourse): CatalogueCourse {
  return {
    id: course.id,
    title: course.title,
    provider: course.provider ?? '',
    category: course.category ?? '',
    durationHours: course.durationHours,
    costEur: course.costEur,
    ...(course.cover ? { cover: course.cover } : {}),
  }
}

export function mapCourseRecord(course: ApiCourse): CatalogueCourseRecord {
  return { ...mapCourse(course), providerContentId: course.providerContentId ?? '', active: course.active }
}
