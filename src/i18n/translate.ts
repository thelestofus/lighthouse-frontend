import { Fragment, createElement } from 'react'
import type { ReactNode } from 'react'
import { localizeNumbersInText } from '../lib/numbers'
import type { Dictionary } from './dictionaries'
import type { Lang } from './languages'

export type TextValue = string | number

const PLACEHOLDER = /\{(\d+)\}/g
const SPLIT = /(\{\d+\})/

export function translateTemplate(dictionary: Dictionary, lang: Lang, key: string): string {
  const template = dictionary[key] ?? key
  return localizeNumbersInText(template, lang)
}

export function fillTemplate(template: string, values: readonly TextValue[]): string {
  if (values.length === 0) return template
  return template.replace(PLACEHOLDER, (match: string, index: string) => {
    const value = values[Number(index)]
    return value === undefined ? match : String(value)
  })
}

export function richTemplate(template: string, values: readonly ReactNode[]): ReactNode {
  const parts = template.split(SPLIT)
  return parts.map((part, position) => {
    const match = /^\{(\d+)\}$/.exec(part)
    const content = match ? values[Number(match[1])] : part
    return createElement(Fragment, { key: position }, content)
  })
}
