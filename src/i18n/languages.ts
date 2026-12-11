export const LANGS = ['en', 'pt', 'es', 'fr'] as const

export type Lang = (typeof LANGS)[number]

export interface LanguageInfo {
  label: string
  code: string
  locale: string
}

export const LANGUAGE_INFO: Record<Lang, LanguageInfo> = {
  en: { label: 'English', code: 'EN', locale: 'en-GB' },
  pt: { label: 'Português', code: 'PT', locale: 'pt-PT' },
  es: { label: 'Español', code: 'ES', locale: 'es-ES' },
  fr: { label: 'Français', code: 'FR', locale: 'fr-FR' },
}

export const HTML_LANG: Record<Lang, string> = { en: 'en', pt: 'pt-PT', es: 'es-ES', fr: 'fr-FR' }

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value)
}
