import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createFormatter } from '../lib/format'
import type { Formatter } from '../lib/format'
import { cachedDictionary, loadDictionary } from './dictionaries'
import type { Dictionary } from './dictionaries'
import { HTML_LANG, isLang } from './languages'
import type { Lang } from './languages'
import { fillTemplate, richTemplate, translateTemplate } from './translate'
import type { TextValue } from './translate'

const STORAGE_KEY = 'lighthouse.lang'

export interface I18n {
  lang: Lang
  pending: boolean
  setLang: (lang: Lang) => void
  t: (key: string, ...values: TextValue[]) => string
  tr: (key: string, ...values: ReactNode[]) => ReactNode
  fmt: Formatter
}

export const I18nContext = createContext<I18n | null>(null)

function storedLang(): Lang {
  const value = window.localStorage.getItem(STORAGE_KEY)
  return isLang(value) ? value : 'en'
}

interface Active {
  lang: Lang
  dictionary: Dictionary
}

export function I18nProvider({ children, initialLang }: { children: ReactNode; initialLang?: Lang }) {
  const [requested, setRequested] = useState<Lang>(() => initialLang ?? storedLang())
  const [active, setActive] = useState<Active | null>(() => {
    const dictionary = cachedDictionary(requested)
    return dictionary ? { lang: requested, dictionary } : null
  })

  useEffect(() => {
    let current = true
    loadDictionary(requested)
      .then((dictionary) => {
        if (current) setActive({ lang: requested, dictionary })
      })
      .catch(() => {
        if (!current) return
        setRequested((lang) => (lang === requested ? 'en' : lang))
        setActive((value) => value ?? { lang: 'en', dictionary: {} })
      })
    return () => {
      current = false
    }
  }, [requested])

  useEffect(() => {
    if (active) document.documentElement.lang = HTML_LANG[active.lang]
  }, [active])

  const setLang = useCallback((lang: Lang) => {
    window.localStorage.setItem(STORAGE_KEY, lang)
    setRequested(lang)
  }, [])

  const value = useMemo<I18n | null>(() => {
    if (!active) return null
    const { lang, dictionary } = active
    return {
      lang,
      pending: requested !== lang,
      setLang,
      t: (key, ...values) => fillTemplate(translateTemplate(dictionary, lang, key), values),
      tr: (key, ...values) => richTemplate(translateTemplate(dictionary, lang, key), values),
      fmt: createFormatter(lang),
    }
  }, [active, requested, setLang])

  if (!value) return null
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
