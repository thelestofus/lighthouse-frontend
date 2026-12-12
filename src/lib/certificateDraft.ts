export interface CertificateDraft {
  name: string
  issuer: string
  obtained: string
  expires: string
  renews: string
}

export type DraftErrors = Record<'name' | 'issuer' | 'obtained' | 'expires', boolean>

export const NEW_CERTIFICATE = 'new'

const DAY_MONTH_YEAR = /^(\d{2})\/(\d{2})\/(\d{4})$/

export function parseDayMonthYear(value: string): Date | null {
  const match = DAY_MONTH_YEAR.exec(value.trim())
  if (!match) return null
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null
}

export function draftErrors(draft: CertificateDraft): DraftErrors {
  const obtained = parseDayMonthYear(draft.obtained)
  const expires = parseDayMonthYear(draft.expires)
  return {
    name: draft.name.trim() === '',
    issuer: draft.issuer.trim() === '',
    obtained: obtained === null,
    expires: expires === null || (obtained !== null && expires <= obtained),
  }
}

export function hasErrors(errors: DraftErrors): boolean {
  return Object.values(errors).some(Boolean)
}

export interface BudgetDraft {
  paid: boolean
  costEur: string
  justification: string
}

export const NO_BUDGET: BudgetDraft = { paid: false, costEur: '', justification: '' }

export const MAX_JUSTIFICATION = 1000

export function parseCostEur(value: string): number | null {
  const cost = Number(value)
  return value.trim() !== '' && cost > 0 ? cost : null
}

export function budgetCostInvalid(budget: BudgetDraft): boolean {
  return budget.paid && parseCostEur(budget.costEur) === null
}
