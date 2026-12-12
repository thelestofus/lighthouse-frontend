import { isWholeNumberText } from '../../../services/rules'
import type { RulePreview, RulesData, RuleUnit } from '../../../services/types/training-ops'
import type { I18n } from '../../../i18n/I18nProvider'

export interface Draft {
  dateIndex: number
  params: string[]
  notification: string
}

export interface ChangeLine {
  label: string
  value: string
}

type Text = Pick<I18n, 't' | 'fmt'>

export function defaultDraft(data: RulesData): Draft {
  return { dateIndex: 0, params: data.parameters.map((p) => String(p.value)), notification: data.notification.value }
}

export function initialDraft(data: RulesData): Draft {
  return { ...defaultDraft(data), dateIndex: data.initial.dateIndex }
}

export function savedDraft(data: RulesData): Draft {
  return { ...defaultDraft(data), dateIndex: data.initial.savedDateIndex }
}

export function hasInvalidParam(draft: Draft): boolean {
  return draft.params.some((value) => !isWholeNumberText(value))
}

function withUnit(value: string, unit: RuleUnit): string {
  return `${value} ${unit}`
}

export function describeChanges(data: RulesData, from: Draft, to: Draft, { t, fmt }: Text): ChangeLine[] {
  const lines: ChangeLine[] = []
  if (from.dateIndex !== to.dateIndex) {
    lines.push({ label: t('Reference date'), value: `${fmt.date(data.referenceDates[from.dateIndex])} → ${fmt.date(data.referenceDates[to.dateIndex])}` })
  }
  data.parameters.forEach((parameter, index) => {
    if (from.params[index] !== to.params[index]) {
      lines.push({ label: t(parameter.label), value: `${withUnit(from.params[index], parameter.unit)} → ${withUnit(to.params[index], parameter.unit)}` })
    }
  })
  if (from.notification !== to.notification) {
    lines.push({ label: t(data.notification.label), value: `${t(from.notification)} → ${t(to.notification)}` })
  }
  return lines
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
