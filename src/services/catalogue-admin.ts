import { fetchCourses, mapCourseRecord } from './catalogue-api'
import { dataSource, loadData } from './client'
import type { CatalogueAdmin, CatalogueAdminCourse, CatalogueAdminData, DuplicateTitleGroup } from './types/training-admin'

const SEQUENTIAL_ID = /^C\d+$/

function normalizedTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function firstDuplicateGroup(courses: CatalogueAdminCourse[]): { group: DuplicateTitleGroup | null; count: number } {
  const byTitle = new Map<string, CatalogueAdminCourse[]>()
  for (const course of courses) {
    const key = normalizedTitle(course.title)
    byTitle.set(key, [...(byTitle.get(key) ?? []), course])
  }
  const groups = [...byTitle.values()].filter((group) => group.length > 1)
  const first = groups[0]
  return {
    group: first ? { title: first[0]?.title ?? '', courses: first } : null,
    count: groups.reduce((sum, group) => sum + group.length, 0),
  }
}

export function nextCourseId(courses: { id: string }[]): string {
  const highest = Math.max(0, ...courses.filter((course) => SEQUENTIAL_ID.test(course.id)).map((course) => Number(course.id.slice(1))))
  return `C${String(highest + 1).padStart(5, '0')}`
}

async function getCatalogueAdminDataFromApi(): Promise<CatalogueAdminData> {
  return { courses: (await fetchCourses()).map(mapCourseRecord) }
}

export function getCatalogueAdminData(): Promise<CatalogueAdminData> {
  return dataSource() === 'api' ? getCatalogueAdminDataFromApi() : loadData<CatalogueAdminData>('training/catalogue-admin')
}

export async function getCatalogueAdmin(): Promise<CatalogueAdmin> {
  const data = await getCatalogueAdminData()
  const courses = data.courses.map((course, index) => ({ ...course, line: dataSource() === 'api' ? null : index + 2 }))
  const providers = [...new Set(courses.map((course) => course.provider))].filter(Boolean).sort()
  const categories = [...new Set(courses.map((course) => course.category))].filter(Boolean).sort()
  const duplicates = firstDuplicateGroup(courses)
  return {
    courses,
    providers,
    categories,
    total: courses.length,
    activeCount: courses.filter((course) => course.active).length,
    missingDurationCount: courses.filter((course) => course.durationHours === null).length,
    duplicateCourseCount: duplicates.count,
    missingByProvider: providers.map((provider) => {
      const own = courses.filter((course) => course.provider === provider)
      return { provider, missing: own.filter((course) => course.durationHours === null).length, total: own.length }
    }),
    duplicateGroup: duplicates.group,
    nextCourseId: nextCourseId(courses),
    initial: {
      pageSize: 10,
      pageSizes: [10, 25, 50],
      panel: 'none',
      sort: null,
      filters: { provider: '', category: '', duration: '', active: '' },
    },
  }
}
