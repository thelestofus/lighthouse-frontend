import type { Lang } from './languages'

export type Dictionary = Readonly<Record<string, string>>

type DictionaryModule = { default: Record<string, string> }

const loaders: Record<Exclude<Lang, 'en'>, () => Promise<DictionaryModule>> = {
  pt: () => import('./locales/pt.json'),
  es: () => import('./locales/es.json'),
  fr: () => import('./locales/fr.json'),
}

const EMPTY: Dictionary = {}
const loaded = new Map<Lang, Dictionary>([['en', EMPTY]])

export function cachedDictionary(lang: Lang): Dictionary | undefined {
  return loaded.get(lang)
}

export async function loadDictionary(lang: Lang): Promise<Dictionary> {
  const cached = loaded.get(lang)
  if (cached) return cached
  if (lang === 'en') return EMPTY
  const module = await loaders[lang]()
  loaded.set(lang, module.default)
  return module.default
}
