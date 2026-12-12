import type { DateRange } from '../services/types/training-ops'

export type PeriodReading =
  | { kind: 'none' }
  | { kind: 'default' }
  | { kind: 'period'; period: DateRange }
  | { kind: 'invalid' }

export type PeriodProblem = 'order' | 'future' | 'tooLong'

const THIS_YEAR = ['this year', 'este ano', 'neste ano', 'esse ano', 'nesse ano', 'cette annee', 'cet annee', 'este ano civil']
const PREVIOUS_YEAR = ['last year', 'previous year', 'past year', 'ano passado', 'ano anterior', 'ultimo ano', 'annee derniere', 'annee precedente', 'l annee derniere']
const PREVIOUS_MONTH = ['last month', 'previous month', 'mes passado', 'mes anterior', 'ultimo mes', 'mois dernier', 'mois precedent', 'le mois dernier']
const PREVIOUS_QUARTER = ['last quarter', 'previous quarter', 'trimestre passado', 'trimestre anterior', 'ultimo trimestre', 'trimestre dernier', 'dernier trimestre']
const PREVIOUS_SEMESTER = ['last semester', 'previous semester', 'last half', 'semestre passado', 'semestre anterior', 'ultimo semestre', 'semestre dernier', 'dernier semestre']
const LAST_MONTHS = /\b(?:last|past|ultimos|ultimas|derniers)\s+(\d{1,2})\s+(?:months|meses|mois)\b/
const PERIOD_HINTS = ['last', 'previous', 'past', 'passado', 'passada', 'anterior', 'ultimo', 'ultima', 'ultimos', 'ultimas', 'retrasado', 'dernier', 'derniere', 'derniers', 'precedent', 'precedente', 'semester', 'semestre', 'quarter', 'trimestre', 'month', 'months', 'mes', 'meses', 'mois', 'week', 'weeks', 'semana', 'semanas', 'semaine', 'semaines', 'yesterday', 'ontem', 'hier', 'since', 'desde', 'depuis']
const MONTHS: readonly (readonly string[])[] = [
  ['january', 'janeiro', 'janvier', 'enero', 'jan'],
  ['february', 'fevereiro', 'fevrier', 'febrero', 'feb', 'fev'],
  ['march', 'marco', 'mars', 'marzo'],
  ['april', 'abril', 'avril', 'apr', 'abr', 'avr'],
  ['maio', 'mai', 'mayo', 'may'],
  ['june', 'junho', 'juin', 'junio', 'jun'],
  ['july', 'julho', 'juillet', 'julio', 'jul'],
  ['august', 'agosto', 'aout', 'aug'],
  ['september', 'setembro', 'septembre', 'septiembre', 'sep'],
  ['october', 'outubro', 'octobre', 'octubre', 'oct'],
  ['november', 'novembro', 'novembre', 'noviembre', 'nov'],
  ['december', 'dezembro', 'decembre', 'diciembre', 'dec', 'dez'],
]
const MID_YEAR = ['metade do ano', 'meio do ano', 'meados do ano', 'mid year', 'midyear', 'middle of the year', 'half of the year', 'milieu de l annee', 'mitad del ano', 'mitad de ano']
const FIRST_HALF = ['primeiro semestre', 'first half', 'first semester', 'premier semestre', 'primer semestre', '1o semestre', '1 semestre']
const SECOND_HALF = ['segundo semestre', 'second half', 'second semester', 'second semestre', 'deuxieme semestre', '2o semestre', '2 semestre']
const UNTIL = ['ate', 'until', 'till', 'up to', 'through', 'jusqu a', 'jusqu au', 'hasta', 'to']
const FROM_WORDS = ['de', 'desde', 'from', 'since', 'depuis', 'a partir de', 'entre', 'between', 'du']
const SINCE = ['since', 'desde', 'depuis', 'from', 'a partir de']
const YEAR = /\b((?:19|20)\d{2})\b/g
const MAX_DAYS = 1825
const MS_PER_DAY = 86_400_000

function iso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function utc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day))
}

function parts(value: string): [number, number, number] {
  const [year, month, day] = value.split('-').map(Number)
  return [year ?? 0, (month ?? 1) - 1, day ?? 1]
}

function capped(from: Date, to: Date, referenceDate: string): DateRange | null {
  const end = iso(to) > referenceDate ? referenceDate : iso(to)
  const start = iso(from)
  if (start > end) return null
  if ((Date.parse(end) - Date.parse(start)) / MS_PER_DAY > MAX_DAYS) return null
  return { from: start, to: end }
}

function contains(text: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => ` ${text} `.includes(` ${phrase} `))
}

export function previousYear(referenceDate: string): DateRange {
  const [year] = parts(referenceDate)
  return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` }
}

export function lastMonths(referenceDate: string, months: number): DateRange | null {
  const [year, month, day] = parts(referenceDate)
  return capped(new Date(utc(year, month - months, day).getTime() + MS_PER_DAY), utc(year, month, day), referenceDate)
}

function previousMonth(referenceDate: string): DateRange {
  const [year, month] = parts(referenceDate)
  return { from: iso(utc(year, month - 1, 1)), to: iso(utc(year, month, 0)) }
}

function previousBlock(referenceDate: string, months: number): DateRange {
  const [year, month] = parts(referenceDate)
  const start = Math.floor(month / months) * months - months
  return { from: iso(utc(year, start, 1)), to: iso(utc(year, start + months, 0)) }
}

function years(text: string, original: string, referenceDate: string): PeriodReading | null {
  const found = [...new Set([...original.matchAll(YEAR)].map((match) => Number(match[1])))].sort()
  if (found.length === 0) return null
  const first = found[0] ?? 0
  const last = contains(text, SINCE) ? parts(referenceDate)[0] : (found[found.length - 1] ?? 0)
  const period = capped(utc(first, 0, 1), utc(last, 11, 31), referenceDate)
  return period ? { kind: 'period', period } : { kind: 'invalid' }
}

function monthIndex(word: string): number {
  return MONTHS.findIndex((names) => names.includes(word))
}

function monthsMentioned(text: string): { index: number; after: string }[] {
  const words = text.split(' ')
  return words.flatMap((word, position) => {
    const index = monthIndex(word)
    return index < 0 ? [] : [{ index, after: words[position - 1] ?? '' }]
  })
}

function yearOf(original: string, referenceDate: string): number {
  const found = [...original.matchAll(YEAR)].map((match) => Number(match[1]))
  return found.length === 1 ? (found[0] ?? 0) : parts(referenceDate)[0]
}

function partOfYear(text: string, original: string, referenceDate: string): PeriodReading | null {
  const year = yearOf(original, referenceDate)
  const reading = (from: Date, to: Date): PeriodReading => {
    const period = capped(from, to, referenceDate)
    return period ? { kind: 'period', period } : { kind: 'invalid' }
  }
  if (contains(text, FIRST_HALF)) return reading(utc(year, 0, 1), utc(year, 5, 30))
  if (contains(text, SECOND_HALF)) return reading(utc(year, 6, 1), utc(year, 11, 31))
  if (contains(text, MID_YEAR)) return contains(text, FROM_WORDS) && !contains(text, UNTIL) ? reading(utc(year, 6, 1), utc(year, 11, 31)) : reading(utc(year, 0, 1), utc(year, 5, 30))
  const months = monthsMentioned(text)
  if (months.length === 0) return null
  const first = months[0]
  const last = months[months.length - 1]
  if (!first || !last) return null
  if (months.length === 1 && UNTIL.includes(first.after)) return reading(utc(year, 0, 1), utc(year, first.index + 1, 0))
  if (months.length === 1 && FROM_WORDS.includes(first.after) && first.after !== 'de') return reading(utc(year, first.index, 1), utc(year, 11, 31))
  return reading(utc(year, first.index, 1), utc(year, last.index + 1, 0))
}

export function readPeriod(text: string, original: string, referenceDate: string): PeriodReading {
  const part = partOfYear(text, original, referenceDate)
  if (part) return part
  const byYear = years(text, original, referenceDate)
  if (byYear) return byYear
  const months = LAST_MONTHS.exec(text)
  if (months) {
    const period = lastMonths(referenceDate, Number(months[1]))
    return period ? { kind: 'period', period } : { kind: 'invalid' }
  }
  if (contains(text, PREVIOUS_YEAR)) return { kind: 'period', period: previousYear(referenceDate) }
  if (contains(text, PREVIOUS_SEMESTER)) return { kind: 'period', period: previousBlock(referenceDate, 6) }
  if (contains(text, PREVIOUS_QUARTER)) return { kind: 'period', period: previousBlock(referenceDate, 3) }
  if (contains(text, PREVIOUS_MONTH)) return { kind: 'period', period: previousMonth(referenceDate) }
  if (contains(text, THIS_YEAR)) return { kind: 'default' }
  return contains(text, PERIOD_HINTS) ? { kind: 'invalid' } : { kind: 'none' }
}

export function checkPeriod(period: DateRange, referenceDate: string): PeriodProblem | null {
  if (period.from > period.to) return 'order'
  if (period.to > referenceDate) return 'future'
  if ((Date.parse(period.to) - Date.parse(period.from)) / MS_PER_DAY > MAX_DAYS) return 'tooLong'
  return null
}
