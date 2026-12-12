import { describe, expect, it } from 'vitest'
import { readCatalogueAsk, readPrice } from './catalogueAsk'
import { EMPTY_FILTERS, buildIndex, searchCatalogue } from './catalogueSearch'
import type { CatalogueCourse } from '../services/types/employee-records'

function course(id: string, title: string, provider: string, durationHours: number | null, costEur = 0): CatalogueCourse {
  return { id, title, provider, durationHours, category: 'Strategic', costEur } as unknown as CatalogueCourse
}

const COURSES = [
  course('1', 'Agentic AI for Developers', 'LinkedIn', 0.5),
  course('2', 'Cybersecurity Foundations', 'Pluralsight', 2),
  course('3', 'Les bases de la cybersécurité', 'IFCAM', 0.5),
  course('4', 'Ethics and professional conduct', 'IFCAM', 0.7),
  course('5', 'Project Management Foundations: Budgets', 'LinkedIn', null),
  course('6', 'Training your team by email', 'LinkedIn', null),
  course('7', 'Applied AI Strategy', 'Coursera', 6, 450),
  course('8', 'Cloud Architecture Bootcamp', 'Udemy', 12, 120),
]

const vocabulary = { providers: ['LinkedIn', 'Pluralsight', 'IFCAM'], categories: ['Strategic', 'Compliance'], index: buildIndex(COURSES) }

function read(text: string) {
  return readCatalogueAsk(text, vocabulary)
}

describe('short subjects', () => {
  it('match whole words only', () => {
    const rows = searchCatalogue(vocabulary.index, { ...EMPTY_FILTERS, query: 'ai' }, []).rows
    expect(rows.map((row) => row.course.id)).toEqual(['1', '7'])
  })
})

describe('readCatalogueAsk', () => {
  it('reads platform, duration and subject in Portuguese', () => {
    expect(read('cursos curtos de IA no LinkedIn')).toEqual({
      kind: 'filters',
      filters: { query: 'ai', provider: 'LinkedIn', category: '', duration: 'u60', price: '', sort: 'title' },
      understood: [{ kind: 'provider', value: 'LinkedIn' }, { kind: 'duration', value: 'u60' }, { kind: 'topic', value: 'ai' }],
    })
  })

  it('picks the synonym that matches the catalogue titles', () => {
    const reading = read('segurança com menos de 30 min')
    expect(reading).toMatchObject({ kind: 'filters', filters: { query: 'cybersecurity', duration: 'u30' } })
  })

  it('reads English and French requests and the shortest order', () => {
    expect(read('Pluralsight courses over 3 hours, shortest first')).toMatchObject({ filters: { provider: 'Pluralsight', duration: 'h3', sort: 'short', query: '' } })
    expect(read("formations d'éthique sur IFCAM")).toMatchObject({ filters: { provider: 'IFCAM', query: 'ethics' } })
    expect(read('compliance')).toMatchObject({ filters: { category: 'Compliance', query: '' } })
  })

  it('keeps an unknown subject as a plain search and refuses empty text', () => {
    expect(read('excel avançado')).toMatchObject({ kind: 'filters', filters: { query: 'excel' } })
    expect(read('blockchain')).toMatchObject({ kind: 'filters', filters: { query: 'blockchain' } })
    expect(read('  ')).toEqual({ kind: 'unknown' })
    expect(read('quero cursos')).toEqual({ kind: 'unknown' })
  })
})

describe('price', () => {
  const ids = (price: '' | 'free' | 'paid', query = '') => searchCatalogue(vocabulary.index, { ...EMPTY_FILTERS, query, price }, []).rows.map((row) => row.course.id)

  it('filters free and paid courses by cost', () => {
    expect(ids('paid')).toEqual(['7', '8'])
    expect(ids('free')).toEqual(['1', '2', '4', '3', '5', '6'])
    expect(ids('')).toHaveLength(8)
    expect(ids('paid', 'ai')).toEqual(['7'])
  })

  it('reads free or paid in Portuguese, English and French', () => {
    expect(read('cursos pagos de IA')).toEqual({
      kind: 'filters',
      filters: { ...EMPTY_FILTERS, query: 'ai', price: 'paid' },
      understood: [{ kind: 'price', value: 'paid' }, { kind: 'topic', value: 'ai' }],
    })
    expect(read('cursos gratuitos de segurança')).toMatchObject({ filters: { price: 'free', query: 'cybersecurity' } })
    expect(read('free courses on LinkedIn')).toMatchObject({ filters: { price: 'free', provider: 'LinkedIn', query: '' } })
    expect(read('formations payantes')).toMatchObject({ filters: { price: 'paid', query: '' } })
  })

  it('keeps both free and paid courses when the request asks for both', () => {
    expect(read('cursos pagos e gratuitos de IA')).toEqual({
      kind: 'filters',
      filters: { ...EMPTY_FILTERS, query: 'ai' },
      understood: [{ kind: 'price', value: '' }, { kind: 'topic', value: 'ai' }],
    })
    expect(readPrice('cursos pagos e gratuitos')).toBe('')
    expect(readPrice('Quero cursos PAGOS')).toBe('paid')
    expect(readPrice('pagamentos internacionais')).toBe('')
  })
})
