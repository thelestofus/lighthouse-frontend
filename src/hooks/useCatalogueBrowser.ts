import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { readPrice } from '../lib/catalogueAsk'
import { EMPTY_FILTERS, autocomplete, buildIndex, isDescribedNeed, isNarrowed, pageWindow, searchCatalogue, withFilter } from '../lib/catalogueSearch'
import type { Autocomplete, CatalogueFilters, FilterName, IndexedCourse, PageItem } from '../lib/catalogueSearch'
import type { Catalogue, CourseSuggestion } from '../services/types/employee-records'
import { useCatalogueAi } from './useCatalogueAi'
import type { AskOutcome } from './useCatalogueAi'

export interface CatalogueBrowser {
  filters: CatalogueFilters
  smart: boolean
  aiNote: string | null
  aiPending: boolean
  aiEnabled: boolean
  whys: readonly CourseSuggestion[]
  narrowed: boolean
  items: IndexedCourse[]
  total: number
  from: number
  to: number
  page: number
  pageItems: PageItem[]
  canPrevious: boolean
  canNext: boolean
  suggestions: Autocomplete[]
  highlight: number
  setQuery: (value: string) => void
  clearQuery: () => void
  pickSuggestion: (suggestion: Autocomplete) => void
  tryExample: () => void
  askAi: (text: string) => Promise<AskOutcome>
  setFilter: (name: FilterName, value: string) => void
  applyFilters: (filters: CatalogueFilters) => void
  clearAll: () => void
  goTo: (page: number) => void
  closeSuggestions: () => void
  onKeyDown: (event: KeyboardEvent) => void
}

export function useCatalogueBrowser(catalogue: Catalogue): CatalogueBrowser {
  const { courses, suggestions: aiSuggestions, pageSize, exampleQuery } = catalogue
  const index = useMemo(() => buildIndex(courses), [courses])
  const [filters, setFilters] = useState<CatalogueFilters>(EMPTY_FILTERS)
  const [requestedPage, setRequestedPage] = useState(0)
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(-1)

  const ai = useCatalogueAi(index, filters.query)
  const answer = ai.answer
  const whys = ai.enabled ? (answer?.suggestions ?? []) : aiSuggestions
  const result = useMemo(
    () => (ai.enabled ? searchCatalogue(index, filters, answer?.suggestions ?? [], answer?.query ?? null) : searchCatalogue(index, filters, aiSuggestions)),
    [ai.enabled, index, filters, answer, aiSuggestions],
  )
  const suggestions = useMemo(() => (open ? autocomplete(index, filters) : []), [open, index, filters])
  const total = result.rows.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requestedPage, pages - 1)
  const start = page * pageSize

  const reset = (next: CatalogueFilters, keepOpen: boolean) => {
    setFilters(next)
    setRequestedPage(0)
    setOpen(keepOpen)
    setHighlight(-1)
  }

  const pickSuggestion = (suggestion: Autocomplete) => reset({ ...filters, query: suggestion.entry.course.title }, false)

  const onKeyDown = (event: KeyboardEvent) => {
    const count = suggestions.length
    const picked = suggestions[highlight]
    if (event.key === 'ArrowDown' && count) {
      event.preventDefault()
      setHighlight((highlight + 1) % count)
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault()
      setHighlight(highlight <= 0 ? count - 1 : highlight - 1)
    } else if (event.key === 'Enter' && picked) {
      event.preventDefault()
      pickSuggestion(picked)
    } else if (event.key === 'Enter' && ai.enabled && isDescribedNeed(index, filters.query)) {
      event.preventDefault()
      const price = readPrice(filters.query)
      reset(price ? { ...filters, price } : filters, false)
      ai.ask(filters.query)
    } else if (event.key === 'Escape') {
      setOpen(false)
      setHighlight(-1)
    }
  }

  return {
    filters,
    smart: result.smart,
    aiNote: answer?.note || null,
    aiPending: ai.pending,
    aiEnabled: ai.enabled,
    whys,
    narrowed: isNarrowed(filters),
    items: result.rows.slice(start, start + pageSize),
    total,
    from: total ? start + 1 : 0,
    to: Math.min(total, start + pageSize),
    page,
    pageItems: pageWindow(page, pages),
    canPrevious: page > 0,
    canNext: page < pages - 1,
    suggestions,
    highlight,
    setQuery: (value) => reset({ ...filters, query: value }, true),
    clearQuery: () => reset({ ...filters, query: '' }, false),
    pickSuggestion,
    tryExample: () => reset({ ...filters, query: exampleQuery }, false),
    askAi: (text) => {
      reset({ ...EMPTY_FILTERS, query: text, price: readPrice(text) }, false)
      return ai.ask(text)
    },
    setFilter: (name, value) => reset(withFilter(filters, name, value), false),
    applyFilters: (next) => reset(next, false),
    clearAll: () => reset(EMPTY_FILTERS, false),
    goTo: (next) => {
      setRequestedPage(next)
      setOpen(false)
    },
    closeSuggestions: () => {
      setOpen(false)
      setHighlight(-1)
    },
    onKeyDown,
  }
}
