import { EMPTY_FILTERS, foldText } from './catalogueSearch'
import type { CatalogueFilters, CataloguePrice, IndexedCourse } from './catalogueSearch'

export type CatalogueUnderstood =
  | { kind: 'provider'; value: string }
  | { kind: 'category'; value: string }
  | { kind: 'duration'; value: string }
  | { kind: 'price'; value: CataloguePrice }
  | { kind: 'shortest' }
  | { kind: 'topic'; value: string }

export type CatalogueReading = { kind: 'filters'; filters: CatalogueFilters; understood: CatalogueUnderstood[] } | { kind: 'unknown' }

interface CatalogueVocabulary {
  providers: readonly string[]
  categories: readonly string[]
  index: readonly IndexedCourse[]
}

const PROVIDER_ALIASES: Record<string, readonly string[]> = {
  LinkedIn: ['linkedin', 'linkedin learning', 'linked in'],
  Pluralsight: ['pluralsight', 'plural sight'],
  IFCAM: ['ifcam'],
}

const DURATIONS: readonly { value: string; phrases: readonly string[] }[] = [
  { value: 'u30', phrases: ['menos de 30', 'ate 30', 'under 30', 'less than 30', 'moins de 30', 'menos de meia hora', 'rapido', 'rapidos', 'quick', 'rapide', 'rapides'] },
  { value: 'u60', phrases: ['menos de 1 hora', 'menos de uma hora', 'ate 1 hora', 'ate uma hora', 'menos de 1h', 'ate 1h', 'under an hour', 'under 1 hour', 'less than an hour', 'less than 1 hour', 'moins d une heure', 'moins de 1 heure', 'curto', 'curtos', 'short', 'court', 'courts'] },
  { value: 'h1', phrases: ['1 a 3 horas', 'de 1 a 3 horas', 'entre 1 e 3 horas', '1 to 3 hours', 'between 1 and 3 hours', '1 a 3 heures', 'entre 1 et 3 heures'] },
  { value: 'h3', phrases: ['mais de 3 horas', 'acima de 3 horas', 'over 3 hours', 'more than 3 hours', 'plus de 3 heures', 'longo', 'longos', 'long', 'longs'] },
]

const PRICES: readonly { value: 'free' | 'paid'; phrases: readonly string[] }[] = [
  { value: 'free', phrases: ['gratuito', 'gratuitos', 'gratuita', 'gratuitas', 'gratis', 'de graca', 'sem custo', 'free', 'free of charge', 'no cost', 'gratuit', 'gratuits', 'gratuite', 'gratuites', 'sans frais'] },
  { value: 'paid', phrases: ['pago', 'pagos', 'paga', 'pagas', 'com custo', 'de pago', 'de pagamento', 'paid', 'payant', 'payants', 'payante', 'payantes'] },
]

const SHORTEST = ['mais curtos primeiro', 'mais curtos', 'shortest first', 'shortest', 'les plus courts', 'plus courts']

const TOPICS: readonly (readonly string[])[] = [
  ['seguranca', 'security', 'securite', 'cyber', 'cybersecurity', 'cybersecurite'],
  ['inteligencia artificial', 'ia', 'ai', 'artificial intelligence', 'intelligence artificielle', 'genai', 'gen ai', 'ia gen'],
  ['etica', 'ethics', 'ethique', 'deontologie'],
  ['dados', 'data', 'donnees'],
  ['gestao de projetos', 'projetos', 'project management', 'project', 'projet', 'gestion de projet'],
  ['lideranca', 'leadership', 'leader', 'leaders', 'management'],
  ['comunicacao', 'communication'],
  ['agil', 'agile', 'scrum'],
  ['risco', 'riscos', 'risk', 'risque', 'risques'],
  ['fraude', 'fraud'],
  ['conformidade', 'compliance', 'conformite'],
  ['vendas', 'sales', 'vente'],
  ['financas', 'finance', 'financial'],
  ['excel'],
  ['python'],
  ['power bi', 'powerbi'],
  ['reunioes', 'meetings', 'meeting', 'reunion', 'reunions'],
  ['produtividade', 'productivity', 'productivite'],
  ['sustentabilidade', 'sustainability', 'esg', 'responsable', 'durable'],
]

const STOP_WORDS = new Set([
  'a', 'o', 'as', 'os', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'e', 'ou', 'com', 'sem', 'sobre', 'para', 'por', 'um', 'uma', 'uns', 'umas',
  'curso', 'cursos', 'treinamento', 'treinamentos', 'formacao', 'formacoes', 'quero', 'mostre', 'mostrar', 'me', 'que', 'algo', 'tem', 'ha',
  'the', 'of', 'in', 'on', 'and', 'or', 'with', 'about', 'for', 'course', 'courses', 'training', 'trainings', 'show', 'me', 'i', 'want', 'some', 'any', 'on',
  'le', 'la', 'les', 'des', 'du', 'en', 'et', 'ou', 'avec', 'sur', 'pour', 'cours', 'formation', 'formations', 'un', 'une', 'plataforma', 'platform', 'plateforme',
])

function fold(text: string): string {
  return foldText(text).replace(/[^a-z0-9]+/g, ' ').trim()
}

function contains(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `)
}

function remove(text: string, phrase: string): string {
  return ` ${text} `.replace(` ${phrase} `, ' ').trim()
}

function firstMatch<T>(text: string, entries: readonly T[], phrasesOf: (entry: T) => readonly string[]): { entry: T; phrase: string } | null {
  for (const entry of entries) {
    const phrase = [...phrasesOf(entry)].sort((a, b) => b.length - a.length).find((candidate) => contains(text, candidate))
    if (phrase) return { entry, phrase }
  }
  return null
}

interface PriceReading {
  price: CataloguePrice
  phrases: string[]
}

function priceReading(text: string): PriceReading {
  const found = PRICES.flatMap((option) => {
    const phrase = [...option.phrases].sort((a, b) => b.length - a.length).find((candidate) => contains(text, candidate))
    return phrase ? [{ value: option.value, phrase }] : []
  })
  const price = found.length === 1 ? (found[0]?.value ?? '') : ''
  return { price, phrases: found.map((item) => item.phrase) }
}

export function readPrice(original: string): CataloguePrice {
  return priceReading(fold(original)).price
}

function hits(index: readonly IndexedCourse[], term: string): number {
  const folded = foldText(term)
  return index.filter((entry) => contains(fold(entry.folded), fold(folded))).length
}

function bestTerm(words: string, index: readonly IndexedCourse[]): string {
  const topic = firstMatch(words, TOPICS, (terms) => terms)
  const candidates = topic ? topic.entry : [words]
  return [...candidates].sort((a, b) => hits(index, b) - hits(index, a))[0] ?? words
}

export function readCatalogueAsk(original: string, vocabulary: CatalogueVocabulary): CatalogueReading {
  let text = fold(original)
  if (text === '') return { kind: 'unknown' }
  const understood: CatalogueUnderstood[] = []
  const filters: CatalogueFilters = { ...EMPTY_FILTERS }
  const provider = firstMatch(text, vocabulary.providers, (name) => [fold(name), ...(PROVIDER_ALIASES[name] ?? [])])
  if (provider) {
    filters.provider = provider.entry
    understood.push({ kind: 'provider', value: provider.entry })
    text = remove(text, provider.phrase)
  }
  const category = firstMatch(text, vocabulary.categories, (name) => [fold(name)])
  if (category) {
    filters.category = category.entry
    understood.push({ kind: 'category', value: category.entry })
    text = remove(text, category.phrase)
  }
  const price = priceReading(text)
  if (price.phrases.length > 0) {
    filters.price = price.price
    understood.push({ kind: 'price', value: price.price })
    text = price.phrases.reduce(remove, text)
  }
  const shortest = SHORTEST.find((phrase) => contains(text, phrase))
  if (shortest) {
    filters.sort = 'short'
    understood.push({ kind: 'shortest' })
    text = remove(text, shortest)
  }
  const duration = firstMatch(text, DURATIONS, (bucket) => bucket.phrases)
  if (duration) {
    filters.duration = duration.entry.value
    understood.push({ kind: 'duration', value: duration.entry.value })
    text = remove(text, duration.phrase).replace(/\b(min|minutos|minutes|horas|hours|heures|h)\b/g, ' ').trim()
  }
  const words = text.split(' ').filter((word) => word !== '' && !STOP_WORDS.has(word) && !/^\d+$/.test(word)).join(' ')
  if (words !== '') {
    filters.query = bestTerm(words, vocabulary.index)
    understood.push({ kind: 'topic', value: filters.query })
  }
  return understood.length === 0 ? { kind: 'unknown' } : { kind: 'filters', filters, understood }
}
