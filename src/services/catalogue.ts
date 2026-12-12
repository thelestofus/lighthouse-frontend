import { fetchActiveCourses, mapCourse } from './catalogue-api'
import { dataSource, loadData } from './client'
import { getMyCourseObligations } from './course-obligations'
import type { Catalogue, CatalogueCourse, CatalogueData } from './types/employee-records'

export function durationMinutes(course: CatalogueCourse): number | null {
  return course.durationHours === null ? null : Math.round(course.durationHours * 60)
}

const API_PAGE_SIZE = 12

async function getCatalogueDataFromApi(): Promise<CatalogueData> {
  const courses = (await fetchActiveCourses()).map(mapCourse)
  return { pageSize: API_PAGE_SIZE, exampleQuery: '', suggestions: [], courses }
}

export async function getCatalogueData(): Promise<CatalogueData> {
  const [catalogue, obligations] = await Promise.all([
    dataSource() === 'api' ? getCatalogueDataFromApi() : loadData<CatalogueData>('employee/catalogue'),
    getMyCourseObligations(),
  ])
  return { ...catalogue, courses: catalogue.courses.map((course) => ({ ...course, obligation: obligations.get(course.id) })) }
}

export async function getCatalogue(): Promise<Catalogue> {
  const data = await getCatalogueData()
  const providers = [...new Set(data.courses.map((course) => course.provider))].filter(Boolean).sort()
  const categories = [...new Set(data.courses.map((course) => course.category))].filter(Boolean).sort()
  return { ...data, providers, categories }
}
