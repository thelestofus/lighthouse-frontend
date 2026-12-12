const DAY_MONTH_YEAR = /^(\d{2})\/(\d{2})\/(\d{4})$/
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function toIsoDate(dayMonthYear: string): string {
  const match = DAY_MONTH_YEAR.exec(dayMonthYear.trim())
  return match ? `${match[3]}-${match[2]}-${match[1]}` : ''
}

export function fromIsoDate(iso: string): string {
  const match = ISO_DATE.exec(iso)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}
