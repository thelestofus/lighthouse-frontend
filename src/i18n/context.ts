import { createContext } from 'react'
import type { ReactNode } from 'react'
import type { Formatter } from '../lib/format'
import type { Lang } from './languages'
import type { TextValue } from './translate'

export interface I18n {
  lang: Lang
  pending: boolean
  setLang: (lang: Lang) => void
  t: (key: string, ...values: TextValue[]) => string
  has: (key: string) => boolean
  tr: (key: string, ...values: ReactNode[]) => ReactNode
  fmt: Formatter
}

export const I18nContext = createContext<I18n | null>(null)
