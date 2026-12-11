import { fromFixture } from './client'
import type { Catalogue, CatalogueCourse, CatalogueData } from './types/employee-records'

export function durationMinutes(course: CatalogueCourse): number | null {
  return course.durationHours === null ? null : Math.round(course.durationHours * 60)
}

export function getCatalogueData(): Promise<CatalogueData> {
  return fromFixture<CatalogueData>(() => import('./fixtures/employee/catalogue.json') as Promise<{ default: CatalogueData }>)
}

export async function getCatalogue(): Promise<Catalogue> {
  const data = await getCatalogueData()
  const providers = [...new Set(data.courses.map((course) => course.provider))]
  const categories = [...new Set(data.courses.map((course) => course.category))].sort()
  return { ...data, providers, categories }
}
