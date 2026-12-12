import type { Formatter } from './format'

export function rateText(value: number | null, fmt: Pick<Formatter, 'percent'>, notAvailable: string): string {
  return value === null ? notAvailable : fmt.percent(value)
}

export function unitsReference(rate: number | null, fmt: Pick<Formatter, 'percent'>, t: (key: string, ...values: string[]) => string): { value: number; label: string } | undefined {
  return rate === null ? undefined : { value: rate, label: t('All business units: {0}', fmt.percent(rate)) }
}
