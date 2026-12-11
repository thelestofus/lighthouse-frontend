import type { ReactNode } from 'react'
import { NumButton } from '../../../components/NumButton/NumButton'
import { useI18n } from '../../../i18n/useI18n'
import type { Scalar, Value } from '../../../services/types/employee-learning'

export type OpenEvidence = (evidenceId: string) => void

export type RenderValue = (value: Value) => ReactNode

export function useRenderValue(onEvidence?: OpenEvidence): RenderValue {
  const { t, tr, fmt } = useI18n()

  const scalar = (value: Scalar): string => {
    switch (value.type) {
      case 'date':
        return fmt.date(value.value)
      case 'duration':
        return fmt.duration(value.hours)
      case 'hours':
        return fmt.hours(value.hours, value.digits)
      case 'percent':
        return fmt.percent(value.value, 0)
      case 'integer':
        return fmt.integer(value.value)
      case 'label':
        return t(value.value)
    }
  }

  const render: RenderValue = (value) => {
    if (typeof value === 'string') return value
    if (value.type === 'evidence') {
      const text = scalar(value.value)
      return onEvidence ? <NumButton onClick={() => onEvidence(value.evidenceId)}>{text}</NumButton> : text
    }
    if (value.type === 'template') {
      const nodes = value.values.map(render)
      const texts = nodes.filter((node): node is string => typeof node === 'string')
      return texts.length === nodes.length ? t(value.template, ...texts) : tr(value.template, ...nodes)
    }
    return scalar(value)
  }

  return render
}
