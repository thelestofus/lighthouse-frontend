import type { DashboardFilterReading } from '../services/types/insights'
import type { DashboardScope, DateRange, PopulationCategory } from '../services/types/training-ops'
import { normalizeTitle } from './courseForm'
import { readPeriod } from './dashboardPeriod'

export const COMPANY_SCOPE: DashboardScope = { businessUnit: null, category: null, period: null }

export interface TraceScope {
  type: 'BU' | 'CATEGORY' | 'PERSON'
  key: string
}

export type ScopeReading =
  | { kind: 'scope'; scope: DashboardScope }
  | { kind: 'period' }
  | { kind: 'unknown' }

const INTERNAL_WORDS = ['internal', 'internals', 'interno', 'internos', 'interna', 'internas', 'interne', 'internes']
const EXTERNAL_WORDS = ['external', 'externals', 'externo', 'externos', 'externa', 'externas', 'externe', 'externes']

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function scopeKey(scope: DashboardScope): string {
  if (scope.personId !== undefined) return `person-${scope.personId}`
  const parts = [scope.businessUnit === null ? null : slug(scope.businessUnit), scope.category === null ? null : `category-${slug(scope.category)}`]
  const present = parts.filter((part): part is string => part !== null)
  return present.length === 0 ? 'all' : present.join('_')
}

export function isCompany(scope: DashboardScope): boolean {
  return scope.businessUnit === null && scope.category === null && scope.personId === undefined
}

export function isUnfiltered(scope: DashboardScope): boolean {
  return isCompany(scope) && scope.period === null
}

export function cacheKey(scope: DashboardScope): string {
  return scope.period === null ? scopeKey(scope) : `${scopeKey(scope)}@${scope.period.from}..${scope.period.to}`
}

export function traceScopeOf(scope: DashboardScope): TraceScope | null {
  if (scope.personId !== undefined) return { type: 'PERSON', key: scope.personId }
  if (scope.businessUnit !== null && scope.category === null) return { type: 'BU', key: scope.businessUnit }
  if (scope.category !== null && scope.businessUnit === null) return { type: 'CATEGORY', key: scope.category }
  return null
}

function hasWord(text: string, words: readonly string[]): boolean {
  return words.some((word) => ` ${text} `.includes(` ${word} `))
}

function categoryOf(text: string): PopulationCategory | null | 'both' {
  const internal = hasWord(text, INTERNAL_WORDS)
  const external = hasWord(text, EXTERNAL_WORDS)
  if (internal && external) return 'both'
  if (internal) return 'KLx_Int'
  if (external) return 'KLx_Ext'
  return null
}

function businessUnitOf(text: string, businessUnits: readonly string[]): string | null {
  const matches = businessUnits.filter((unit) => normalizeTitle(unit) !== '' && ` ${text} `.includes(` ${normalizeTitle(unit)} `))
  return matches.sort((a, b) => normalizeTitle(b).length - normalizeTitle(a).length)[0] ?? null
}

export function readScope(original: string, businessUnits: readonly string[], referenceDate: string): ScopeReading {
  const text = normalizeTitle(original)
  if (text === '') return { kind: 'unknown' }
  const period = readPeriod(text, original, referenceDate)
  if (period.kind === 'invalid') return { kind: 'period' }
  const businessUnit = businessUnitOf(text, businessUnits)
  const category = categoryOf(text)
  if (businessUnit === null && category === null && period.kind === 'none') return { kind: 'unknown' }
  return {
    kind: 'scope',
    scope: { businessUnit, category: category === 'both' ? null : category, period: period.kind === 'period' ? period.period : null },
  }
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const MAX_PERIOD_DAYS = 1825
const MS_PER_DAY = 86_400_000

function validDay(value: string): boolean {
  return ISO_DAY.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
}

function aiPeriod(from: string | null, to: string | null, referenceDate: string): DateRange | null | 'invalid' {
  if (from === null && to === null) return null
  if (from === null || to === null || !validDay(from) || !validDay(to) || from > to || from > referenceDate) return 'invalid'
  const end = to > referenceDate ? referenceDate : to
  const days = (Date.parse(end) - Date.parse(from)) / MS_PER_DAY
  return days > MAX_PERIOD_DAYS ? 'invalid' : { from, to: end }
}

const AI_CATEGORY: Record<'all' | 'internal' | 'external', PopulationCategory | null> = { all: null, internal: 'KLx_Int', external: 'KLx_Ext' }

export function scopeFromAi(reading: DashboardFilterReading, businessUnits: readonly string[], referenceDate: string): ScopeReading {
  if (!reading.understood) return { kind: 'unknown' }
  const businessUnit = reading.businessUnit !== null && businessUnits.includes(reading.businessUnit) ? reading.businessUnit : null
  const category = reading.population === null ? null : AI_CATEGORY[reading.population]
  const period = aiPeriod(reading.from, reading.to, referenceDate)
  if (period === 'invalid') return { kind: 'period' }
  if (businessUnit === null && category === null && period === null) return { kind: 'unknown' }
  return { kind: 'scope', scope: { businessUnit, category, period } }
}
