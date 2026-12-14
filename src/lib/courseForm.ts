import type { CourseFormValues, DuplicateCandidate } from '../services/types/training-admin'

export type DuplicateKind = 'same title' | 'similar title'

export interface DuplicateMatch {
  id: string
  title: string
  provider: string
  kind: DuplicateKind
}

export type FieldProblem = 'title' | 'titleLong' | 'prov' | 'contentIdLong' | 'durNum' | 'durZero' | 'cost' | 'url' | 'urlFmt' | 'urlLong'

export interface ParsedCourseForm {
  title: string
  url: string
  durationEmpty: boolean
  durationValid: boolean
  minutes: number
  durationKnown: boolean
  costValid: boolean
  cost: number
}

const MAX_TITLE_LENGTH = 300
const MAX_CONTENT_ID_LENGTH = 200
const MAX_URL_LENGTH = 2000
const MAX_DUPLICATES = 3
const MIN_TITLE_LENGTH = 6
const MIN_WORD_LENGTH = 4
const MIN_COVER_WORDS = 3
const COVER_RATIO = 0.8
const SIMILARITY = 0.8
const CANDIDATE_SIMILARITY = 0.3
const MIN_CONTAINED_LENGTH = 12
const LONG_COURSE_MINUTES = 1200
const URL_PATTERN = /^https?:\/\/[^\s/]+\.[^\s]+$/i

export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function bigrams(value: string): string[] {
  const compact = value.replace(/ /g, '')
  return Array.from({ length: Math.max(0, compact.length - 1) }, (_, index) => compact.slice(index, index + 2))
}

export function diceCoefficient(a: string, b: string): number {
  const first = bigrams(a)
  const second = bigrams(b)
  if (first.length === 0 || second.length === 0) return 0
  const remaining = new Map<string, number>()
  for (const gram of second) remaining.set(gram, (remaining.get(gram) ?? 0) + 1)
  let hits = 0
  for (const gram of first) {
    const left = remaining.get(gram) ?? 0
    if (left > 0) {
      remaining.set(gram, left - 1)
      hits++
    }
  }
  return (2 * hits) / (first.length + second.length)
}

function coversWords(query: string, candidate: string): boolean {
  const words = query.split(' ').filter((word) => word.length >= MIN_WORD_LENGTH)
  if (words.length < MIN_COVER_WORDS) return false
  const known = new Set(candidate.split(' '))
  return words.filter((word) => known.has(word)).length / words.length >= COVER_RATIO
}

function isInside(query: string, candidate: string): boolean {
  return query.length >= MIN_CONTAINED_LENGTH && query.includes(' ') && (candidate.includes(query) || query.includes(candidate))
}

interface Scored {
  candidate: DuplicateCandidate
  score: number
  same: boolean
  matches: boolean
}

function score(query: string, candidate: DuplicateCandidate): Scored {
  const normalized = normalizeTitle(candidate.title)
  const similarity = diceCoefficient(query, normalized)
  const same = query === normalized
  const matches = same || similarity >= SIMILARITY || isInside(query, normalized) || coversWords(query, normalized)
  return { candidate, score: similarity, same, matches }
}

export function findDuplicates(title: string, candidates: readonly DuplicateCandidate[], selfId: string | null): DuplicateMatch[] {
  const query = normalizeTitle(title)
  if (query.length < MIN_TITLE_LENGTH) return []
  return candidates
    .filter((candidate) => candidate.id !== selfId)
    .map((candidate) => score(query, candidate))
    .filter((item) => item.matches)
    .sort((a, b) => Number(b.same) - Number(a.same) || b.score - a.score)
    .slice(0, MAX_DUPLICATES)
    .map(({ candidate, same }) => ({ ...candidate, kind: same ? 'same title' : 'similar title' }))
}

export function duplicateCandidates(title: string, candidates: readonly DuplicateCandidate[], selfId: string | null, limit: number): DuplicateCandidate[] {
  const query = normalizeTitle(title)
  if (query.length < MIN_TITLE_LENGTH) return []
  return candidates
    .filter((candidate) => candidate.id !== selfId)
    .map((candidate) => score(query, candidate))
    .filter((item) => item.matches || item.score >= CANDIDATE_SIMILARITY)
    .sort((a, b) => Number(b.same) - Number(a.same) || b.score - a.score)
    .slice(0, limit)
    .map(({ candidate }) => candidate)
}

export function parseCourseForm(values: CourseFormValues): ParsedCourseForm {
  const hours = values.durationHours.trim()
  const minutesText = values.durationMinutes.trim()
  const durationEmpty = hours === '' && minutesText === ''
  const durationValid = /^\d{0,3}$/.test(hours) && /^\d{0,2}$/.test(minutesText) && Number(minutesText || 0) < 60
  const minutes = durationValid ? Number(hours || 0) * 60 + Number(minutesText || 0) : 0
  const cost = values.cost.trim().replace(',', '.')
  return {
    title: values.title.trim(),
    url: values.url.trim(),
    durationEmpty,
    durationValid,
    minutes,
    durationKnown: !durationEmpty && durationValid && minutes > 0,
    costValid: /^\d+(\.\d{1,2})?$/.test(cost),
    cost: Number(cost),
  }
}

export function fieldProblems(values: CourseFormValues): FieldProblem[] {
  const parsed = parseCourseForm(values)
  const flags: Record<FieldProblem, boolean> = {
    title: !parsed.title,
    titleLong: parsed.title.length > MAX_TITLE_LENGTH,
    prov: values.active && !values.provider,
    contentIdLong: values.providerContentId.trim().length > MAX_CONTENT_ID_LENGTH,
    durNum: !parsed.durationEmpty && !parsed.durationValid,
    durZero: !parsed.durationEmpty && parsed.durationValid && parsed.minutes === 0,
    cost: !parsed.costValid,
    url: values.active && !parsed.url,
    urlFmt: parsed.url !== '' && !URL_PATTERN.test(parsed.url),
    urlLong: parsed.url.length > MAX_URL_LENGTH,
  }
  return (Object.keys(flags) as FieldProblem[]).filter((key) => flags[key])
}

export function isLongCourse(minutes: number): boolean {
  return minutes > LONG_COURSE_MINUTES
}

const COMPLETE_FIELDS = ['title', 'provider', 'providerContentId', 'category', 'cost', 'url', 'description'] as const

export function isCourseFormComplete(values: CourseFormValues): boolean {
  return COMPLETE_FIELDS.every((field) => values[field].trim() !== '') && parseCourseForm(values).durationKnown && fieldProblems(values).length === 0
}
