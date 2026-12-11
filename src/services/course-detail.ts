import { fromFixture } from './client'
import { getCatalogueData } from './catalogue'
import type { CatalogueCourse, CourseDetail, CourseDetailFixture } from './types/employee-records'

const REPRESENTATIVE_COURSE_ID = 'C00175'

function loadFixture(): Promise<CourseDetailFixture> {
  return fromFixture<CourseDetailFixture>(() => import('./fixtures/employee/course-detail.json') as Promise<{ default: CourseDetailFixture }>)
}

function pick(courses: CatalogueCourse[], ids: string[]): CatalogueCourse[] {
  return ids.flatMap((id) => courses.find((course) => course.id === id) ?? [])
}

export async function getCourseDetail(courseId: string): Promise<CourseDetail | null> {
  const [catalogue, fixture] = await Promise.all([getCatalogueData(), loadFixture()])
  const row = catalogue.courses.find((course) => course.id === courseId)
  if (!row) return null
  if (courseId !== REPRESENTATIVE_COURSE_ID) {
    return { course: { ...row, providerContentId: null, externalUrl: null, status: 'Active' }, record: null, similar: [] }
  }
  const course = { ...row, providerContentId: fixture.providerContentId, externalUrl: fixture.externalUrl, status: 'Active' } as const
  return { course, record: fixture.record, similar: pick(catalogue.courses, fixture.similarCourseIds) }
}
