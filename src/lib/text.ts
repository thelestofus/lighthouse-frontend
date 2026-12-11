export type TextNormalizer = (value: string) => string

export const lowerCase: TextNormalizer = (value) => value.toLowerCase()

export const foldedLowerCase: TextNormalizer = (value) => value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
