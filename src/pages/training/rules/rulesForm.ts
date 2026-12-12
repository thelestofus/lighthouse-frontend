import { isWholeNumberText } from '../../../services/rules'
import type { RulePreview, RulesData, RuleUnit, ScenarioSubmission } from '../../../services/types/training-ops'
import type { I18n } from '../../../i18n/context'

export interface Draft {
  referenceDate: string
  params: string[]
}

export interface ChangeLine {
  label: string
  value: string
}

type Text = Pick<I18n, 't' | 'fmt'>

function draftAt(data: RulesData, dateIndex: number): Draft {
  return { referenceDate: data.referenceDates[dateIndex], params: data.parameters.map((p) => String(p.value)) }
}

export function defaultDraft(data: RulesData): Draft {
  const { defaults } = data
  return { referenceDate: defaults.referenceDate, params: defaults.values.map(String) }
}

export function initialDraft(data: RulesData): Draft {
  return draftAt(data, data.initial.dateIndex)
}

export function savedDraft(data: RulesData): Draft {
  return draftAt(data, data.initial.savedDateIndex)
}

export function previewIndex(data: RulesData, referenceDate: string): number {
  return data.referenceDates.indexOf(referenceDate)
}

export function hasInvalidParam(draft: Draft): boolean {
  return draft.params.some((value) => !isWholeNumberText(value))
}

function withUnit(value: string, unit: RuleUnit): string {
  return `${value} ${unit}`
}

export function describeChanges(data: RulesData, from: Draft, to: Draft, { t, fmt }: Text): ChangeLine[] {
  const lines: ChangeLine[] = []
  if (from.referenceDate !== to.referenceDate) {
    lines.push({ label: t('Reference date'), value: `${fmt.date(from.referenceDate)} → ${fmt.date(to.referenceDate)}` })
  }
  data.parameters.forEach((parameter, index) => {
    if (from.params[index] !== to.params[index]) {
      lines.push({ label: t(parameter.label), value: `${withUnit(from.params[index], parameter.unit)} → ${withUnit(to.params[index], parameter.unit)}` })
    }
  })
  return lines
}

export function describeFrequency(label: string, from: string, to: string, { t }: Text): ChangeLine[] {
  return from === to ? [] : [{ label: t(label), value: `${t(from)} → ${t(to)}` }]
}

export function describeImpact(preview: RulePreview, { t, fmt }: Text): string | null {
  if (preview.comparedWith === null) return null
  const comparedWith = fmt.date(preview.comparedWith)
  if (preview.becomeNonCompliant === 0) {
    return t('Compared with {0}: {1} obligations enter their warning window and become At Risk. Nobody becomes Non-Compliant.', comparedWith, preview.becomeAtRisk)
  }
  return t('Compared with {0}: {1} obligations become Non-Compliant and {2} more become At Risk.', comparedWith, preview.becomeNonCompliant, preview.becomeAtRisk)
}

export function parameterValues(data: RulesData, draft: Draft): Record<string, number> {
  return Object.fromEntries(data.parameters.map((parameter, index) => [parameter.id, Number(draft.params[index])]))
}

export function submissionOf(data: RulesData, draft: Draft): ScenarioSubmission {
  return { scenarioId: data.scenario.id, referenceDate: draft.referenceDate, values: parameterValues(data, draft) }
}
