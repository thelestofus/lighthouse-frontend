import { getCatalogueAdminData, nextCourseId } from './catalogue-admin'
import { afterLatency, fromFixture } from './client'
import type { CatalogueCourseRecord, CourseForm, CourseFormData, CourseFormValues } from './types/training-admin'

const MINUTES_PER_HOUR = 60

function getFormData(): Promise<CourseFormData> {
  return fromFixture<CourseFormData>(() => import('./fixtures/training/course-form.json') as Promise<{ default: CourseFormData }>)
}

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort()
}

function splitDuration(hours: number | null): { durationHours: string; durationMinutes: string } {
  if (hours === null) return { durationHours: '', durationMinutes: '' }
  const minutes = Math.round(hours * MINUTES_PER_HOUR)
  return { durationHours: String(Math.floor(minutes / MINUTES_PER_HOUR)), durationMinutes: String(minutes % MINUTES_PER_HOUR) }
}

function editValues(course: CatalogueCourseRecord, extras: CourseFormData['edit'][string] | undefined): CourseFormValues {
  return {
    title: course.title,
    provider: course.provider,
    providerContentId: course.providerContentId,
    category: course.category,
    ...splitDuration(course.durationHours),
    cost: String(course.costEur),
    url: extras?.url ?? '',
    active: course.active,
    description: extras?.description ?? '',
    descriptionOrigin: extras?.descriptionOrigin ?? '',
  }
}

export async function getCourseForm(courseId: string | null): Promise<CourseForm | null> {
  const [catalogue, form] = await Promise.all([getCatalogueAdminData(), getFormData()])
  const course = courseId === null ? null : catalogue.courses.find((item) => item.id === courseId)
  if (courseId !== null && !course) return null
  const extras = courseId === null ? undefined : form.edit[courseId]
  return {
    mode: course ? 'edit' : 'add',
    courseId,
    referenceDate: form.referenceDate,
    reviewer: form.reviewer,
    initial: course ? editValues(course, extras) : form.newCourse,
    providers: sortedUnique(catalogue.courses.map((item) => item.provider)),
    categories: sortedUnique(catalogue.courses.map((item) => item.category)),
    nextCourseId: nextCourseId(catalogue.courses),
    candidates: catalogue.courses.map(({ id, title, provider }) => ({ id, title, provider })),
    pifor: extras ? form.pifor : null,
  }
}

export function saveCourseForm(): Promise<void> {
  return afterLatency(undefined)
}
