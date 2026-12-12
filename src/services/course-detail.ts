import { fetchCourse, mapCourse } from './catalogue-api'
import { dataSource, loadData } from './client'
import { getCatalogueData } from './catalogue'
import { getMyCourseStanding } from './course-obligations'
import type { CatalogueCourse, CourseDetail, CourseDetailFixture } from './types/employee-records'

const REPRESENTATIVE_COURSE_ID = 'C00175'

function loadFixture(): Promise<CourseDetailFixture> {
  return loadData<CourseDetailFixture>('employee/course-detail')
}

function pick(courses: CatalogueCourse[], ids: string[]): CatalogueCourse[] {
  return ids.flatMap((id) => courses.find((course) => course.id === id) ?? [])
}

function providerUrl(value: string | null): string | null {
  if (!value || !URL.canParse(value)) return null
  const url = new URL(value)
  if (!['https:', 'http:'].includes(url.protocol) || /(^|\.)invalid\.?$/i.test(url.hostname)) return null
  return url.href
}

async function getCourseDetailFromApi(courseId: string): Promise<CourseDetail | null> {
  const course = await fetchCourse(courseId)
  if (!course) return null
  const standing = await getMyCourseStanding()
  const obligation = standing.obligations.get(course.id)
  const facts = { ...mapCourse(course), obligation, providerContentId: course.providerContentId, externalUrl: providerUrl(course.url), status: course.active ? 'Active' : 'Inactive' } as const
  const open = course.active && !obligation
  const free = course.costEur === 0
  const enrolment = open && free ? (standing.voluntary.has(course.id) ? 'enrolled' : 'available') : null
  return { course: facts, catalogueDescription: course.description?.trim() || null, record: null, similar: [], requestable: open && !free, enrolment }
}

export async function getCourseDetail(courseId: string): Promise<CourseDetail | null> {
  if (dataSource() === 'api') return getCourseDetailFromApi(courseId)
  const [catalogue, fixture] = await Promise.all([getCatalogueData(), loadFixture()])
  const row = catalogue.courses.find((course) => course.id === courseId)
  if (!row) return null
  if (courseId !== REPRESENTATIVE_COURSE_ID) {
    return { course: { ...row, providerContentId: null, externalUrl: null, status: 'Active' }, catalogueDescription: null, record: null, similar: [], requestable: false, enrolment: null }
  }
  const course = { ...row, providerContentId: fixture.providerContentId, externalUrl: fixture.externalUrl, status: 'Active' } as const
  return { course, catalogueDescription: null, record: fixture.record, similar: pick(catalogue.courses, fixture.similarCourseIds), requestable: false, enrolment: null }
}
