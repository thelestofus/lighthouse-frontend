export type TextNormalizer = (value: string) => string

export const lowerCase: TextNormalizer = (value) => value.toLowerCase()

export const foldedLowerCase: TextNormalizer = (value) => value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const VISIBLE_EMAIL_CHARACTERS = 3

export function maskedEmail(email: string | null): string {
  if (email === null || email.trim() === '') return '—'
  return `${email.trim().split('@')[0].slice(0, VISIBLE_EMAIL_CHARACTERS)}***`
}
