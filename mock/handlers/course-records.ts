import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockRoute } from '../types.ts'
import { sharedCourses } from './catalogue.ts'
import { sharedRequests } from './finance.ts'
import { sharedAssignments } from './learning-assignments.ts'

function fixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/services/fixtures', name + '.json'), 'utf8')) as T
}

type CourseFixture = typeof import('../../src/services/fixtures/training/course-admin-detail.json')
type CourseRow = CourseFixture['records'][keyof CourseFixture['records']]
type TrainingFixture = typeof import('../../src/services/fixtures/employee/my-training.json')

const snapshot = fixture<{ referenceDate: string; records: Record<string, CourseRow> }>('training/course-admin-detail')
const { paths } = fixture<TrainingFixture>('employee/my-training')

export const courseRecordRoutes: MockRoute[] = [
  {
    method: 'GET',
    pattern: '/api/learning/catalog/:courseId/usage',
    roles: ['training'],
    handle: ({ params: { courseId } }) => {
      if (!sharedCourses.some((course) => course.id === courseId)) return { status: 404, body: 'Course not found.' }
      const assignments = sharedAssignments.filter((item) => item.courseId === courseId)
      const usage = snapshot.records[courseId]?.usage
      const requestIds = new Set(sharedRequests.filter((item) => item.courseId === courseId).map((item) => item.id))
      if (usage) requestIds.add(usage.request.id)
      return { status: 200, body: {
        requests: requestIds.size,
        voluntary: 0,
        mandatory: assignments.filter((item) => item.type === 'MANDATORY').length,
        recommended: assignments.filter((item) => item.type === 'RECOMMENDED').length,
        paths: paths.filter((path) => path.modules.some((item) => item.courseId === courseId)).map((path) => path.title),
      } }
    },
  },
  {
    method: 'GET',
    pattern: '/api/compliance/courses/:courseId/records',
    roles: ['training'],
    handle: ({ params: { courseId } }) => {
      const row = snapshot.records[courseId]
      if (!row) return { status: 200, body: { obligations: null, piforCodes: [], importedVoluntary: 0, activity: [] } }
      const { total, completed, compliant, atRisk, nonCompliant, code } = row.obligations
      const { extract, supplementary } = row.activity
      return { status: 200, body: {
        obligations: { total, completed, compliant, atRisk, nonCompliant, referenceDate: snapshot.referenceDate },
        piforCodes: [code],
        importedVoluntary: row.usage.enrolment ? 1 : 0,
        activity: [
          { provider: 'IFCAM', records: extract.registrations, completed: extract.completions },
          { provider: 'SUPPLEMENTARY', records: supplementary.records, completed: supplementary.percent === 100 ? 1 : 0 },
        ],
      } }
    },
  },
]
