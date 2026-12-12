import type { CatalogueCourse, CourseSuggestion } from '../services/types/employee-records'
import { durationMinutes } from '../services/catalogue'

export type CatalogueSort = 'title' | 'short'

export type CataloguePrice = '' | 'free' | 'paid'

export interface CatalogueFilters {
  query: string
  provider: string
  category: string
  duration: string
  price: CataloguePrice
  sort: CatalogueSort
}

export type FilterName = 'provider' | 'category' | 'duration' | 'price' | 'sort'

export interface IndexedCourse {
  course: CatalogueCourse
  folded: string
  sortKey: string
  minutes: number | null
}

export interface CatalogueResult {
  rows: IndexedCourse[]
  smart: boolean
}

export interface Autocomplete {
  entry: IndexedCourse
  before: string
  match: string
  after: string
}

export type PageItem = { kind: 'page'; index: number } | { kind: 'gap'; before: number }

export const EMPTY_FILTERS: CatalogueFilters = { query: '', provider: '', category: '', duration: '', price: '', sort: 'title' }

const MIN_SMART_WORDS = 4
const SMART_TOPIC = /secur|cyber|cloud/
const MAX_AUTOCOMPLETE = 6
const LEADING_SYMBOLS = /^[^\p{L}\p{N}]+/u

const DURATION_BUCKETS: Record<string, (minutes: number | null) => boolean> = {
  known: (m) => m !== null,
  missing: (m) => m === null,
  u30: (m) => m !== null && m < 30,
  m30: (m) => m !== null && m >= 30 && m < 60,
  u60: (m) => m !== null && m < 60,
  h1: (m) => m !== null && m >= 60 && m < 180,
  h3: (m) => m !== null && m >= 180,
}

export function foldText(text: string): string {
  return [...text].map((char) => (char === '’' || char === '‘' ? "'" : (char.normalize('NFD').charAt(0).toLowerCase()))).join('')
}

function normalizedQuery(query: string): string {
  return foldText(query.trim().replace(/\s+/g, ' '))
}

function queryWords(query: string): string[] {
  const folded = normalizedQuery(query)
  return folded ? folded.split(' ') : []
}

export function buildIndex(courses: readonly CatalogueCourse[]): IndexedCourse[] {
  return courses.map((course) => ({
    course,
    folded: foldText(course.title),
    sortKey: course.title.replace(LEADING_SYMBOLS, ''),
    minutes: durationMinutes(course),
  }))
}

function compareTitle(a: IndexedCourse, b: IndexedCourse): number {
  return a.sortKey.localeCompare(b.sortKey, 'en', { sensitivity: 'base' }) || a.course.id.localeCompare(b.course.id)
}

function compareShortest(a: IndexedCourse, b: IndexedCourse): number {
  return Number(a.minutes === null) - Number(b.minutes === null) || (a.minutes ?? 0) - (b.minutes ?? 0) || compareTitle(a, b)
}

function passesPrice(costEur: number, price: CataloguePrice): boolean {
  if (price === 'free') return costEur === 0
  if (price === 'paid') return costEur > 0
  return true
}

function passesFilters(entry: IndexedCourse, filters: CatalogueFilters): boolean {
  const { provider, category, duration, price } = filters
  const bucket = DURATION_BUCKETS[duration]
  return (!provider || entry.course.provider === provider) && (!category || entry.course.category === category) && (!duration || !bucket || bucket(entry.minutes)) && passesPrice(entry.course.costEur, price)
}

const SHORT_WORD = 2
const WORD_EDGE = /[^\p{L}\p{N}]/u

function hasWord(folded: string, word: string): boolean {
  if (word.length > SHORT_WORD) return folded.includes(word)
  let at = folded.indexOf(word)
  while (at >= 0) {
    const before = at === 0 || WORD_EDGE.test(folded.charAt(at - 1))
    const after = at + word.length === folded.length || WORD_EDGE.test(folded.charAt(at + word.length))
    if (before && after) return true
    at = folded.indexOf(word, at + 1)
  }
  return false
}

function containsAll(entry: IndexedCourse, words: readonly string[]): boolean {
  return words.every((word) => hasWord(entry.folded, word))
}

function isSmartQuery(index: readonly IndexedCourse[], query: string): boolean {
  const words = queryWords(query)
  const plainHit = words.length > 0 && index.some((entry) => containsAll(entry, words))
  return words.length >= MIN_SMART_WORDS && !plainHit && SMART_TOPIC.test(normalizedQuery(query))
}

export function isDescribedNeed(index: readonly IndexedCourse[], query: string): boolean {
  const words = queryWords(query)
  return words.length > 0 && !index.some((entry) => containsAll(entry, words))
}

export function sameQuery(first: string, second: string): boolean {
  return normalizedQuery(first) === normalizedQuery(second)
}

export function searchCatalogue(index: readonly IndexedCourse[], filters: CatalogueFilters, suggestions: readonly CourseSuggestion[], answeredQuery?: string | null): CatalogueResult {
  const smart = answeredQuery === undefined ? isSmartQuery(index, filters.query) : answeredQuery !== null && sameQuery(answeredQuery, filters.query)
  const words = queryWords(filters.query)
  const suggested = new Set(suggestions.map((suggestion) => suggestion.courseId))
  const matches = (entry: IndexedCourse) => (smart ? suggested.has(entry.course.id) : containsAll(entry, words)) && passesFilters(entry, filters)
  const rows = index.filter(matches).sort(smart || filters.sort === 'short' ? compareShortest : compareTitle)
  return { rows, smart }
}

function toPrice(value: string): CataloguePrice {
  return value === 'free' || value === 'paid' ? value : ''
}

export function withFilter(filters: CatalogueFilters, name: FilterName, value: string): CatalogueFilters {
  if (name === 'sort') return { ...filters, sort: value === 'short' ? 'short' : 'title' }
  if (name === 'price') return { ...filters, price: toPrice(value) }
  return { ...filters, [name]: value }
}

export function isNarrowed(filters: CatalogueFilters): boolean {
  const { provider, category, duration, price } = filters
  return queryWords(filters.query).length > 0 || Boolean(provider || category || duration || price)
}

export function autocomplete(index: readonly IndexedCourse[], filters: CatalogueFilters): Autocomplete[] {
  const query = normalizedQuery(filters.query)
  if (!query || isSmartQuery(index, filters.query)) return []
  const hits = index.flatMap((entry) => {
    const at = entry.folded.indexOf(query)
    return at >= 0 && entry.folded !== query && passesFilters(entry, filters) ? [{ entry, at }] : []
  })
  hits.sort((a, b) => Number(a.at > 0) - Number(b.at > 0) || a.entry.course.title.length - b.entry.course.title.length)
  return hits.slice(0, MAX_AUTOCOMPLETE).map(({ entry, at }) => {
    const { title } = entry.course
    return { entry, before: title.slice(0, at), match: title.slice(at, at + query.length), after: title.slice(at + query.length) }
  })
}

export function pageWindow(page: number, pages: number): PageItem[] {
  const keep = new Set([0, pages - 1, page - 1, page, page + 1])
  if (page < 3) [1, 2, 3].forEach((index) => keep.add(index))
  if (page > pages - 4) [pages - 2, pages - 3, pages - 4].forEach((index) => keep.add(index))
  const shown = [...keep].filter((index) => index >= 0 && index < pages).sort((a, b) => a - b)
  return shown.flatMap((index, position): PageItem[] => {
    const gap = position ? index - (shown[position - 1] ?? 0) : 1
    if (gap === 2) return [{ kind: 'page', index: index - 1 }, { kind: 'page', index }]
    if (gap > 2) return [{ kind: 'gap', before: index }, { kind: 'page', index }]
    return [{ kind: 'page', index }]
  })
}
