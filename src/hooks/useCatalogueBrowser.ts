import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { EMPTY_FILTERS, autocomplete, buildIndex, isNarrowed, pageWindow, searchCatalogue, withFilter } from '../lib/catalogueSearch'
import type { Autocomplete, CatalogueFilters, FilterName, IndexedCourse, PageItem } from '../lib/catalogueSearch'
import type { Catalogue } from '../services/types/employee-records'

export interface CatalogueBrowser {
  filters: CatalogueFilters
  smart: boolean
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
  setFilter: (name: FilterName, value: string) => void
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

  const result = useMemo(() => searchCatalogue(index, filters, aiSuggestions), [index, filters, aiSuggestions])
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
    } else if (event.key === 'Escape') {
      setOpen(false)
      setHighlight(-1)
    }
  }

  return {
    filters,
    smart: result.smart,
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
    setFilter: (name, value) => reset(withFilter(filters, name, value), false),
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
