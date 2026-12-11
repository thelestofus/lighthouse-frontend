import type { Lang } from '../i18n/languages'

const NUMBER_IN_TEXT = /(?<![\p{L}\p{N}_.,/])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?![\p{L}\p{N}_.]|,\d)/gu
const PERCENT_IN_TEXT = /(\d)\s?%/gu

export const GROUP_SEPARATOR: Record<Lang, string> = { en: ',', pt: '.', es: '.', fr: ' ' }
export const DECIMAL_SEPARATOR: Record<Lang, string> = { en: '.', pt: ',', es: ',', fr: ',' }

export function localizeNumbersInText(text: string, lang: Lang): string {
  if (lang === 'en') return text
  const localized = text.replace(NUMBER_IN_TEXT, (match: string, whole: string, fraction: string | undefined) => {
    if (!whole.includes(',') && !fraction) return match
    const grouped = whole.split(',').join(GROUP_SEPARATOR[lang])
    return fraction ? `${grouped}${DECIMAL_SEPARATOR[lang]}${fraction.slice(1)}` : grouped
  })
  return lang === 'fr' ? localized.replace(PERCENT_IN_TEXT, '$1 %') : localized
}

export function roundHalfEven(value: number): number {
  const floor = Math.floor(value)
  const diff = value - floor
  if (Math.abs(diff - 0.5) > 1e-9) return Math.round(value)
  return floor % 2 === 0 ? floor : floor + 1
}
