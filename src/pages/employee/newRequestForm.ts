export interface NewRequestValues {
  course: string
  cost: string
  duration: string
  justification: string
  costCentre: string
}

export type NewRequestErrors = Record<keyof NewRequestValues, boolean>

export const EMPTY_REQUEST: NewRequestValues = { course: '', cost: '', duration: '', justification: '', costCentre: '' }

const MIN_JUSTIFICATION = 10

export interface RequestRules {
  askCostDetails: boolean
  inCatalogue: boolean
}

export function justificationTooShort(justification: string): boolean {
  return justification.trim().length < MIN_JUSTIFICATION
}

export function requestErrors(values: NewRequestValues, rules: RequestRules): NewRequestErrors {
  const { askCostDetails, inCatalogue } = rules
  return {
    course: values.course.trim() === '' || (!askCostDetails && !inCatalogue),
    cost: askCostDetails && (values.cost === '' || !(Number(values.cost) >= 0)),
    duration: askCostDetails && !(Number(values.duration) > 0),
    justification: justificationTooShort(values.justification),
    costCentre: askCostDetails && values.costCentre.trim() === '',
  }
}

export function hasErrors(errors: NewRequestErrors): boolean {
  return Object.values(errors).some(Boolean)
}

export function suggestTitles(titles: readonly string[], query: string, limit = 6): string[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  return titles.filter((title) => title.toLowerCase().includes(needle) && title.toLowerCase() !== needle).slice(0, limit)
}
