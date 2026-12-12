import { describe, expect, it } from 'vitest'
import { cacheKey, readScope, scopeKey, traceScopeOf } from './dashboardScope'

const UNITS = ['CACIB', 'CAA', 'Corporate Services', 'CAPF&M', 'LCL', 'CAPS']
const REFERENCE = '2026-12-10'

function read(text: string) {
  return readScope(text, UNITS, REFERENCE)
}

function scope(businessUnit: string | null, category: 'KLx_Int' | 'KLx_Ext' | null, period: { from: string; to: string } | null = null) {
  return { kind: 'scope', scope: { businessUnit, category, period } }
}

describe('readScope', () => {
  it('reads a business unit, internal or external and this year in English, Portuguese and French', () => {
    expect(read('CACIB people this year')).toEqual(scope('CACIB', null))
    expect(read('pessoas internas da CACIB')).toEqual(scope('CACIB', 'KLx_Int'))
    expect(read('externos do LCL este ano')).toEqual(scope('LCL', 'KLx_Ext'))
    expect(read('les internes de corporate services')).toEqual(scope('Corporate Services', 'KLx_Int'))
    expect(read('External people')).toEqual(scope(null, 'KLx_Ext'))
    expect(read('internos e externos')).toEqual(scope(null, null))
    expect(read('este ano')).toEqual(scope(null, null))
  })

  it('matches whole unit names only and prefers the longest', () => {
    expect(read('people in CAA')).toEqual(scope('CAA', null))
    expect(read('pessoas da CAPF&M')).toEqual(scope('CAPF&M', null))
    expect(read('cacibx')).toEqual({ kind: 'unknown' })
  })

  it('turns periods into dates up to the reference date', () => {
    expect(read('CAPS no ano passado')).toEqual(scope('CAPS', null, { from: '2025-01-01', to: '2025-12-31' }))
    expect(read('CAPS no último ano')).toEqual(scope('CAPS', null, { from: '2025-01-01', to: '2025-12-31' }))
    expect(read("LCL l'année dernière")).toEqual(scope('LCL', null, { from: '2025-01-01', to: '2025-12-31' }))
    expect(read('internos em 2024')).toEqual(scope(null, 'KLx_Int', { from: '2024-01-01', to: '2024-12-31' }))
    expect(read('CACIB de 2024 a 2025')).toEqual(scope('CACIB', null, { from: '2024-01-01', to: '2025-12-31' }))
    expect(read('CACIB 2026')).toEqual(scope('CACIB', null, { from: '2026-01-01', to: '2026-12-10' }))
    expect(read('CACIB last 6 months')).toEqual(scope('CACIB', null, { from: '2026-06-11', to: '2026-12-10' }))
    expect(read('últimos 12 meses')).toEqual(scope(null, null, { from: '2025-12-11', to: '2026-12-10' }))
    expect(read('mês passado')).toEqual(scope(null, null, { from: '2026-11-01', to: '2026-11-30' }))
    expect(read('último trimestre')).toEqual(scope(null, null, { from: '2026-07-01', to: '2026-09-30' }))
    expect(read('semestre passado')).toEqual(scope(null, null, { from: '2026-01-01', to: '2026-06-30' }))
  })

  it('reads parts of a year and month names', () => {
    expect(read('caps até metade do ano')).toEqual(scope('CAPS', null, { from: '2026-01-01', to: '2026-06-30' }))
    expect(read('CAPS primeiro semestre de 2025')).toEqual(scope('CAPS', null, { from: '2025-01-01', to: '2025-06-30' }))
    expect(read('LCL second half')).toEqual(scope('LCL', null, { from: '2026-07-01', to: '2026-12-10' }))
    expect(read('CACIB até junho')).toEqual(scope('CACIB', null, { from: '2026-01-01', to: '2026-06-30' }))
    expect(read('CACIB de março a maio de 2025')).toEqual(scope('CACIB', null, { from: '2025-03-01', to: '2025-05-31' }))
    expect(read('internos em outubro')).toEqual(scope(null, 'KLx_Int', { from: '2026-10-01', to: '2026-10-31' }))
    expect(read('CAA since september')).toEqual(scope('CAA', null, { from: '2026-09-01', to: '2026-12-10' }))
    expect(read('CACIB people out of compliance a month ago')).toEqual({ kind: 'period' })
  })

  it('refuses periods it cannot use', () => {
    expect(read('CACIB em 2027')).toEqual({ kind: 'period' })
    expect(read('CACIB desde 2015')).toEqual({ kind: 'period' })
    expect(read('última semana')).toEqual({ kind: 'period' })
  })

  it('does not guess from unrelated text', () => {
    expect(read('everyone in Paris')).toEqual({ kind: 'unknown' })
    expect(read('   ')).toEqual({ kind: 'unknown' })
  })
})

describe('scopeKey and cacheKey', () => {
  it('builds the same scope keys as the compliance service and adds the period to the cache key', () => {
    expect(scopeKey({ businessUnit: null, category: null, period: null })).toBe('all')
    expect(scopeKey({ businessUnit: 'Corporate Services', category: null, period: null })).toBe('corporate-services')
    expect(scopeKey({ businessUnit: null, category: 'KLx_Int', period: null })).toBe('category-klx-int')
    expect(scopeKey({ businessUnit: 'CAPF&M', category: 'KLx_Ext', period: { from: '2025-01-01', to: '2025-12-31' } })).toBe('capf-m_category-klx-ext')
    expect(cacheKey({ businessUnit: 'CAA', category: null, period: { from: '2025-01-01', to: '2025-12-31' } })).toBe('caa@2025-01-01..2025-12-31')
  })
})

describe('traceScopeOf', () => {
  it('traces one dimension at a time', () => {
    expect(traceScopeOf({ businessUnit: 'CACIB', category: null, period: null })).toEqual({ type: 'BU', key: 'CACIB' })
    expect(traceScopeOf({ businessUnit: null, category: 'KLx_Int', period: null })).toEqual({ type: 'CATEGORY', key: 'KLx_Int' })
    expect(traceScopeOf({ businessUnit: 'CACIB', category: 'KLx_Int', period: null })).toBeNull()
  })
})

describe('person scope', () => {
  const person = { businessUnit: null, category: null, period: null, personId: 'p-1' }

  it('has its own scope key, cache key and trace scope', () => {
    expect(scopeKey(person)).toBe('person-p-1')
    expect(cacheKey({ ...person, period: { from: '2025-01-01', to: '2025-12-31' } })).toBe('person-p-1@2025-01-01..2025-12-31')
    expect(traceScopeOf(person)).toEqual({ type: 'PERSON', key: 'p-1' })
  })
})
