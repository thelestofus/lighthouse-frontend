import { todayIso } from './api-pages'
import { getCatalogueAdminData } from './catalogue-admin'
import { fetchCourse, mapCourseRecord } from './catalogue-api'
import { dataSource, loadData } from './client'
import type {
  CatalogueAdminCourse,
  CourseAdminDetail,
  CourseAdminDetailData,
  CourseAdminExtras,
  CourseHistoryEntry,
  CourseObligations,
  CourseObligationsView,
  WarningWindow,
} from './types/training-admin'

const SHORT_COURSE_MAX_HOURS = 20

function getDetailData(): Promise<CourseAdminDetailData> {
  return loadData<CourseAdminDetailData>('training/course-admin-detail')
}

export function warningWindowOf(durationHours: number | null): WarningWindow {
  const long = durationHours !== null && durationHours > SHORT_COURSE_MAX_HOURS
  return long ? { days: 30, kind: 'long' } : { days: 15, kind: 'short' }
}

function obligationsView(obligations: CourseObligations): CourseObligationsView {
  const countedAsCompliant = obligations.completed + obligations.compliant + obligations.atRisk
  return { ...obligations, countedAsCompliant, ratePercent: (100 * countedAsCompliant) / obligations.total }
}

function historyOf(course: CatalogueAdminCourse, extras: CourseAdminExtras | undefined): CourseHistoryEntry[] {
  const added: CourseHistoryEntry = { kind: 'catalogueAdded', state: course.active ? 'Active' : 'Inactive', row: course.line, code: null }
  if (!extras) return [added]
  return [
    { kind: 'descriptionGenerated', state: 'Pending', row: null, code: null },
    { kind: 'piforLinked', state: 'Added', row: null, code: extras.obligations.code },
    added,
  ]
}

async function getCourseAdminDetailFromApi(courseId: string): Promise<CourseAdminDetail | null> {
  const found = await fetchCourse(courseId)
  if (!found) return null
  const course = { ...mapCourseRecord(found), line: null }
  return {
    referenceDate: todayIso(),
    reviewer: '',
    course,
    url: found.url,
    warningWindow: warningWindowOf(course.durationHours),
    description: null,
    obligations: null,
    usage: null,
    activity: null,
    history: [],
    version: found.version,
  }
}

export async function getCourseAdminDetail(courseId: string): Promise<CourseAdminDetail | null> {
  if (dataSource() === 'api') return getCourseAdminDetailFromApi(courseId)
  const [catalogue, detail] = await Promise.all([getCatalogueAdminData(), getDetailData()])
  const index = catalogue.courses.findIndex((item) => item.id === courseId)
  const record = catalogue.courses[index]
  if (!record) return null
  const course = { ...record, line: index + 2 }
  const extras = detail.records[courseId]
  return {
    referenceDate: detail.referenceDate,
    reviewer: detail.reviewer,
    course,
    url: extras?.url ?? null,
    warningWindow: warningWindowOf(course.durationHours),
    description: extras?.description ?? null,
    obligations: extras ? obligationsView(extras.obligations) : null,
    usage: extras?.usage ?? null,
    activity: extras?.activity ?? null,
    history: historyOf(course, extras),
    version: null,
  }
}
