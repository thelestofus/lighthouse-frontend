import { ApiError } from './api'
import { fetchAllPages } from './api-pages'
import { fetchActiveCourses, fetchCourse } from './catalogue-api'
import { getTrainingPerson } from './people'
import { getComplianceRecord } from './person-detail'
import { OBLIGATION_KINDS } from './person-detail-api'
import type { ApiCourse, ApiLearningRequest } from './types/learning-api'
import type { ObligationKind } from './types/manager'

export type BriefViewer = 'manager' | 'training'

export interface BriefSubject {
  requestId: string
  personId: string
  person: string
  courseId: string
  course: string
  provider: string | null
  costEur: number
  sent: string
  justification: string | null
}

export interface BriefObligation {
  kind: ObligationKind
  dueDate: string
  completedOn: string | null
}

export interface BriefCandidate {
  id: string
  title: string
  provider: string | null
  category: string | null
  durationHours: number | null
}

export interface BriefRecords {
  cataloguePriceEur: number | null
  obligation: BriefObligation | null
  otherRequests: string[]
  candidates: BriefCandidate[]
}

const MANDATORY_KINDS: ReadonlySet<ObligationKind> = new Set(['Mandatory', 'PIFOR + Mandatory'])
const MAX_CANDIDATES = 40
const MIN_WORD = 3
const STOP_WORDS = new Set(['the', 'and', 'for', 'des', 'les', 'une', 'del', 'los', 'las', 'with', 'from', 'your', 'into', 'about', 'pour', 'avec', 'dans', 'como', 'para', 'sobre', 'introduction', 'course'])

function unreadable(error: unknown): boolean {
  return error instanceof ApiError && (error.kind === 'notFound' || error.kind === 'forbidden')
}

async function obligationFor(subject: BriefSubject, viewer: BriefViewer): Promise<BriefObligation | null> {
  try {
    const items =
      viewer === 'manager'
        ? ((await getComplianceRecord(subject.personId))?.obligations ?? []).map((item) => ({ courseId: item.courseId, kind: OBLIGATION_KINDS[item.kind], dueDate: item.dueDate, completedOn: item.completedOn }))
        : ((await getTrainingPerson(subject.personId))?.detail?.obligations ?? [])
    const matching = items.filter((item) => item.courseId === subject.courseId)
    const chosen = matching.find((item) => MANDATORY_KINDS.has(item.kind)) ?? matching[0]
    return chosen ? { kind: chosen.kind, dueDate: chosen.dueDate, completedOn: chosen.completedOn } : null
  } catch (error) {
    if (unreadable(error)) return null
    throw error
  }
}

async function otherRequestsOf(subject: BriefSubject): Promise<string[]> {
  const [pending, decided] = await Promise.all([
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=pending'),
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=decided'),
  ])
  const ids = [...pending, ...decided].filter((request) => request.personId === subject.personId && request.id !== subject.requestId).map((request) => request.id)
  return [...new Set(ids)].sort()
}

function wordsOf(title: string): Set<string> {
  const folded = title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  return new Set(folded.split(/[^a-z0-9]+/).filter((word) => word.length >= MIN_WORD && !STOP_WORDS.has(word)))
}

export function freeCandidates(courses: readonly ApiCourse[], course: { id: string; title: string; category: string | null }): BriefCandidate[] {
  const wanted = wordsOf(course.title)
  return courses
    .filter((item) => item.costEur === 0 && item.id !== course.id)
    .map((item) => {
      const shared = [...wordsOf(item.title)].filter((word) => wanted.has(word)).length
      const sameCategory = course.category !== null && item.category === course.category
      return { item, score: shared * 2 + (sameCategory ? 1 : 0) }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, MAX_CANDIDATES)
    .map(({ item }) => ({ id: item.id, title: item.title, provider: item.provider, category: item.category, durationHours: item.durationHours }))
}

export async function getBriefRecords(subject: BriefSubject, viewer: BriefViewer): Promise<BriefRecords> {
  const [course, obligation, otherRequests, active] = await Promise.all([
    fetchCourse(subject.courseId),
    obligationFor(subject, viewer),
    otherRequestsOf(subject),
    fetchActiveCourses(),
  ])
  return {
    cataloguePriceEur: course?.costEur ?? null,
    obligation,
    otherRequests,
    candidates: freeCandidates(active, { id: subject.courseId, title: course?.title ?? subject.course, category: course?.category ?? null }),
  }
}
