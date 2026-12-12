import type { DashboardScope, PopulationCategory } from '../services/types/training-ops'
import { normalizeTitle } from './courseForm'
import { readPeriod } from './dashboardPeriod'

export const COMPANY_SCOPE: DashboardScope = { businessUnit: null, category: null, period: null }

export interface TraceScope {
  type: 'BU' | 'CATEGORY'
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
  const parts = [scope.businessUnit === null ? null : slug(scope.businessUnit), scope.category === null ? null : `category-${slug(scope.category)}`]
  const present = parts.filter((part): part is string => part !== null)
  return present.length === 0 ? 'all' : present.join('_')
}

export function isCompany(scope: DashboardScope): boolean {
  return scope.businessUnit === null && scope.category === null
}

export function isUnfiltered(scope: DashboardScope): boolean {
  return isCompany(scope) && scope.period === null
}

export function cacheKey(scope: DashboardScope): string {
  return scope.period === null ? scopeKey(scope) : `${scopeKey(scope)}@${scope.period.from}..${scope.period.to}`
}

export function traceScopeOf(scope: DashboardScope): TraceScope | null {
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
