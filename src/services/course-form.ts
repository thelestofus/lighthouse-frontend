import { ApiError } from './api'
import { todayIso } from './api-pages'
import { getCatalogueAdminData, nextCourseId } from './catalogue-admin'
import { createApiCourse, fetchCourse, mapCourseRecord, updateApiCourse } from './catalogue-api'
import { afterLatency, dataSource, loadData } from './client'
import { parseCourseForm } from '../lib/courseForm'
import type { FieldProblem } from '../lib/courseForm'
import type { ApiCourse, ApiCourseCommand } from './types/learning-api'
import type { CatalogueCourseRecord, CourseForm, CourseFormData, CourseFormValues } from './types/training-admin'

const MINUTES_PER_HOUR = 60
const DURATION_DECIMALS = 6
const BLANK_COURSE: CourseFormValues = {
  title: '',
  provider: '',
  providerContentId: '',
  category: '',
  durationHours: '',
  durationMinutes: '',
  cost: '0',
  url: '',
  active: true,
  description: '',
  descriptionOrigin: '',
}
const FIELD_PROBLEMS: Readonly<Record<string, FieldProblem[]>> = {
  title: ['titleLong'],
  providerContentId: ['contentIdLong'],
  externalUrl: ['urlLong'],
  durationHours: ['durNum'],
  costEur: ['cost'],
  completeWhenActive: ['prov', 'url'],
}

function getFormData(): Promise<CourseFormData> {
  return loadData<CourseFormData>('training/course-form')
}

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].filter(Boolean).sort()
}

export function blankToNull(value: string): string | null {
  const text = value.trim()
  return text === '' ? null : text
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

function listingsOf(courses: CatalogueCourseRecord[]): Pick<CourseForm, 'providers' | 'categories' | 'nextCourseId' | 'candidates'> {
  return {
    providers: sortedUnique(courses.map((item) => item.provider)),
    categories: sortedUnique(courses.map((item) => item.category)),
    nextCourseId: nextCourseId(courses),
    candidates: courses.map(({ id, title, provider }) => ({ id, title, provider })),
  }
}

async function getCourseFormFromApi(courseId: string | null): Promise<CourseForm | null> {
  const [catalogue, found] = await Promise.all([getCatalogueAdminData(), courseId === null ? null : fetchCourse(courseId)])
  if (courseId !== null && !found) return null
  return {
    mode: found ? 'edit' : 'add',
    courseId,
    referenceDate: todayIso(),
    reviewer: '',
    initial: found ? editValues(mapCourseRecord(found), { url: found.url ?? '', description: found.description ?? '', descriptionOrigin: '' }) : BLANK_COURSE,
    ...listingsOf(catalogue.courses),
    pifor: null,
    version: found?.version ?? null,
    ...(found?.cover ? { cover: found.cover } : {}),
  }
}

export async function getCourseForm(courseId: string | null): Promise<CourseForm | null> {
  if (dataSource() === 'api') return getCourseFormFromApi(courseId)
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
    ...listingsOf(catalogue.courses),
    pifor: extras ? form.pifor : null,
    version: null,
  }
}

function commandOf(form: CourseForm, values: CourseFormValues): ApiCourseCommand {
  const parsed = parseCourseForm(values)
  return {
    courseId: form.courseId ?? form.nextCourseId,
    title: parsed.title,
    description: blankToNull(values.description),
    provider: blankToNull(values.provider),
    providerContentId: blankToNull(values.providerContentId),
    category: blankToNull(values.category),
    durationHours: parsed.durationKnown ? Number((parsed.minutes / MINUTES_PER_HOUR).toFixed(DURATION_DECIMALS)) : null,
    costEur: parsed.cost,
    active: values.active,
    externalUrl: blankToNull(parsed.url),
    expectedVersion: form.version,
  }
}

export function courseCommandOf(course: CatalogueCourseRecord, details: { url: string | null; description: string | null }, version: number | null): ApiCourseCommand {
  return {
    courseId: course.id,
    title: course.title,
    description: details.description,
    provider: blankToNull(course.provider),
    providerContentId: blankToNull(course.providerContentId),
    category: blankToNull(course.category),
    durationHours: course.durationHours,
    costEur: course.costEur,
    active: course.active,
    externalUrl: details.url,
    expectedVersion: version,
  }
}

export async function saveCourseForm(form: CourseForm, values: CourseFormValues): Promise<ApiCourse | null> {
  if (dataSource() !== 'api') return afterLatency(null)
  const command = commandOf(form, values)
  return form.mode === 'add' ? createApiCourse(command) : updateApiCourse(form.courseId ?? '', command)
}

export function serverProblemsOf(error: unknown): FieldProblem[] {
  if (!(error instanceof ApiError) || error.kind !== 'invalid') return []
  return [...new Set(error.fieldErrors.flatMap((entry) => FIELD_PROBLEMS[entry.field] ?? []))]
}
