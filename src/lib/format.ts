import { LANGUAGE_INFO } from '../i18n/languages'
import type { Lang } from '../i18n/languages'
import { DECIMAL_SEPARATOR, GROUP_SEPARATOR, roundHalfEven } from './numbers'

export interface Formatter {
  number: (value: number, digits?: number) => string
  integer: (value: number) => string
  plain: (value: number) => string
  percent: (value: number, digits?: number) => string
  hours: (value: number, digits?: number) => string
  duration: (hours: number) => string
  date: (isoDate: string) => string
  money: (amount: number, currency: string) => string
  time: (instant: string) => string
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/

export function createFormatter(lang: Lang): Formatter {
  const locale = LANGUAGE_INFO[lang].locale
  const cache = new Map<string, Intl.NumberFormat>()

  const numberFormat = (digits: number, grouping: boolean): Intl.NumberFormat => {
    const key = `${digits}:${grouping}`
    let format = cache.get(key)
    if (!format) {
      format = new Intl.NumberFormat(locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: grouping ? 'always' : false,
      })
      cache.set(key, format)
    }
    return format
  }

  const render = (value: number, digits: number, grouping: boolean): string =>
    numberFormat(digits, grouping)
      .formatToParts(value)
      .map((part) => {
        if (part.type === 'group') return GROUP_SEPARATOR[lang]
        if (part.type === 'decimal') return DECIMAL_SEPARATOR[lang]
        return part.value
      })
      .join('')

  const dateFormat = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

  const timeFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

  const integer = (value: number): string => render(value, 0, true)

  return {
    number: (value, digits = 0) => render(value, digits, true),
    integer,
    plain: (value) => render(value, 0, false),
    percent: (value, digits = 2) => `${render(value, digits, true)}${lang === 'fr' ? ' ' : ''}%`,
    hours: (value, digits = 4) => `${render(value, digits, true)} h`,
    duration: (hours) => {
      const minutes = roundHalfEven(hours * 60)
      if (minutes < 60) return `${minutes} min`
      if (hours >= 100) return `${integer(roundHalfEven(hours))} h`
      const rest = minutes % 60
      const whole = Math.floor(minutes / 60)
      return rest === 0 ? `${whole} h` : `${whole} h ${String(rest).padStart(2, '0')} min`
    },
    money: (amount, currency) => `${integer(amount)} ${currency}`,
    time: (instant) => {
      const value = new Date(instant)
      return Number.isNaN(value.getTime()) ? instant : timeFormat.format(value)
    },
    date: (isoDate) => {
      const match = ISO_DATE.exec(isoDate)
      if (!match) return isoDate
      return dateFormat.format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))))
    },
  }
}
