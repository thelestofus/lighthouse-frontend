import { useState } from 'react'
import { useAiDuplicates, useDescriptionSuggestion } from '../../hooks/useCourseFormInsights'
import { problemOf } from '../../hooks/useFinanceDecision'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import { fieldProblems, findDuplicates, isCourseFormComplete, isLongCourse, parseCourseForm } from '../../lib/courseForm'
import type { DuplicateMatch, FieldProblem, ParsedCourseForm } from '../../lib/courseForm'
import { nextCourseId } from '../../services/catalogue-admin'
import { dataSource } from '../../services/client'
import { blankToNull, saveCourseForm, serverProblemsOf } from '../../services/course-form'
import type { CourseForm, CourseFormValues } from '../../services/types/training-admin'
import { useCourseCover } from './useCourseCover'
import type { CourseCoverState } from './useCourseCover'

export type DescriptionTag = '' | 'generated' | 'suggested'

export interface FormChange {
  label: string
  text: string
}

export interface CourseFormState {
  values: CourseFormValues
  parsed: ParsedCourseForm
  problems: FieldProblem[]
  showProblems: boolean
  duplicates: DuplicateMatch[]
  descriptionTag: DescriptionTag
  titleNeeded: boolean
  suggesting: boolean
  unchanged: boolean
  saved: boolean
  saving: boolean
  failure: DecisionProblem | null
  newCourseId: string
  durationHint: string
  changes: FormChange[]
  cover: CourseCoverState
  coverFailed: boolean
  setField: (field: keyof CourseFormValues, value: string) => void
  toggleActive: () => void
  dismissDuplicates: () => void
  suggest: () => void
  save: () => void
  reset: () => void
}

const SHORT_DAYS = 15
const LONG_DAYS = 30

export function useCourseFormState(form: CourseForm): CourseFormState {
  const { t, fmt } = useI18n()
  const [initial] = useState<CourseFormValues>(() => ({
    ...form.initial,
    description: form.initial.descriptionOrigin === 'generated' ? t(form.initial.description) : form.initial.description,
  }))
  const [values, setValues] = useState(initial)
  const [origin, setOrigin] = useState<DescriptionTag>(form.initial.descriptionOrigin)
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [unchanged, setUnchanged] = useState(false)
  const [dismissed, setDismissed] = useState('')
  const [titleNeeded, setTitleNeeded] = useState(false)
  const [serverProblems, setServerProblems] = useState<FieldProblem[]>([])
  const [failure, setFailure] = useState<DecisionProblem | null>(null)
  const [newCourseId, setNewCourseId] = useState(form.nextCourseId)
  const [coverFailed, setCoverFailed] = useState(false)

  const edit = form.mode === 'edit'
  const parsed = parseCourseForm(values)
  const clientProblems = fieldProblems(values)
  const problems = [...new Set([...clientProblems, ...serverProblems])]
  const aiDuplicates = useAiDuplicates(parsed.title, form.candidates, form.courseId)
  const duplicates = parsed.title === dismissed ? [] : (aiDuplicates ?? findDuplicates(parsed.title, form.candidates, form.courseId))
  const describer = useDescriptionSuggestion()
  const coverFacts = isCourseFormComplete(values)
    ? { title: parsed.title, provider: values.provider.trim(), description: values.description.trim(), category: blankToNull(values.category), durationHours: parsed.minutes / 60 }
    : null
  const cover = useCourseCover(form.courseId, form.cover, coverFacts, form.courseId ?? newCourseId)

  const durationText = (source: ParsedCourseForm) => (source.durationKnown ? fmt.duration(source.minutes / 60) : t('missing'))
  const costText = (source: ParsedCourseForm, raw: string) => {
    if (!source.costValid) return raw.trim()
    return t('{0} EUR', Number.isInteger(source.cost) ? fmt.integer(source.cost) : fmt.number(source.cost, 2))
  }
  const viewOf = (source: CourseFormValues): Record<string, string> => {
    const view = parseCourseForm(source)
    return {
      Title: view.title,
      Provider: source.provider,
      'Provider content ID': source.providerContentId.trim(),
      Category: source.category,
      Duration: durationText(view),
      Cost: costText(view, source.cost),
      URL: view.url,
      State: t(source.active ? 'Active' : 'Inactive'),
      Description: source.description.trim(),
    }
  }
  const shown = (value: string | undefined) => (!value ? t('not set') : value)
  const before = viewOf(initial)
  const after = viewOf(values)
  const changes = Object.keys(after)
    .filter((label) => after[label] !== before[label])
    .map((label) => ({ label: t(label), text: label === 'Description' ? t('new text') : `${shown(before[label])} → ${shown(after[label])}` }))
  if (cover.change !== 'none') changes.push({ label: t('Cover image'), text: cover.change === 'replaced' ? t('new image') : t('removed') })

  const setField = (field: keyof CourseFormValues, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }))
    setUnchanged(false)
    setServerProblems([])
  }

  const rejected = (error: unknown) => {
    const mapped = serverProblemsOf(error)
    const problem = problemOf(error)
    setServerProblems(mapped)
    setFailure(problem.kind === 'invalid' && mapped.length > 0 ? null : problem)
  }

  const durationHint = (() => {
    if (parsed.durationKnown) {
      return isLongCourse(parsed.minutes)
        ? t('Long course: obligations become At Risk {0} days before the target date.', LONG_DAYS)
        : t('Short course: obligations become At Risk {0} days before the target date.', SHORT_DAYS)
    }
    return parsed.durationEmpty ? t('Missing duration uses the short-course window of {0} days.', SHORT_DAYS) : ''
  })()

  const suggestion = () => {
    const { provider, category } = values
    const head = (() => {
      if (provider && category) return t('{0} course in the {1} category: {2}.', provider, category, parsed.title)
      if (provider) return t('{0} course: {1}.', provider, parsed.title)
      if (category) return t('Course in the {0} category: {1}.', category, parsed.title)
      return t('Course: {0}.', parsed.title)
    })()
    const length = parsed.durationKnown ? t('It takes about {0}.', fmt.duration(parsed.minutes / 60)) : t('Its duration is not known yet.')
    const pifor = edit && form.pifor ? ` ${t(`It fulfils PIFOR code ${form.pifor.code}, which all ${form.pifor.groupCount} training groups must complete.`)}` : ''
    return `${head} ${length}${pifor}`
  }

  const apply = (description: string, from: DescriptionTag) => {
    setValues((previous) => ({ ...previous, description }))
    setOrigin(from)
    setTitleNeeded(false)
    setUnchanged(false)
  }

  const suggest = () => {
    if (!parsed.title) {
      setTitleNeeded(true)
      return
    }
    if (dataSource() !== 'api') {
      apply(suggestion(), 'suggested')
      return
    }
    if (describer.pending) return
    void describer
      .suggest({
        title: parsed.title,
        provider: values.provider || null,
        category: values.category || null,
        duration: parsed.durationKnown ? fmt.duration(parsed.minutes / 60) : null,
        pifor: edit && form.pifor ? t('PIFOR code {0}, required for all {1} training groups', form.pifor.code, form.pifor.groupCount) : null,
        sessions: [],
      })
      .then((text) => (text === null ? apply(suggestion(), '') : apply(text, 'suggested')))
  }

  const save = () => {
    setTried(true)
    if (clientProblems.length > 0) return
    if (edit && changes.length === 0) {
      setUnchanged(true)
      return
    }
    setSaving(true)
    setFailure(null)
    setCoverFailed(false)
    void saveCourseForm({ ...form, nextCourseId: newCourseId }, values)
      .then(async (course) => {
        await cover.persist(course?.id ?? form.courseId ?? newCourseId).catch(() => setCoverFailed(true))
        setSaved(true)
      })
      .catch(rejected)
      .finally(() => setSaving(false))
  }

  const reset = () => {
    if (saved && !edit) setNewCourseId(nextCourseId([{ id: newCourseId }]))
    setValues(initial)
    setOrigin(form.initial.descriptionOrigin)
    setTried(false)
    setSaved(false)
    setUnchanged(false)
    setDismissed('')
    setTitleNeeded(false)
    setServerProblems([])
    setFailure(null)
    setCoverFailed(false)
    cover.reset()
  }

  return {
    values,
    parsed,
    problems,
    showProblems: tried,
    duplicates,
    descriptionTag: values.description.trim() ? origin : '',
    titleNeeded: titleNeeded && !parsed.title,
    suggesting: describer.pending,
    unchanged: unchanged && problems.length === 0,
    saved,
    saving,
    failure,
    newCourseId,
    durationHint,
    changes,
    cover,
    coverFailed,
    setField,
    toggleActive: () => {
      setValues((previous) => ({ ...previous, active: !previous.active }))
      setUnchanged(false)
      setServerProblems([])
    },
    dismissDuplicates: () => setDismissed(parsed.title),
    suggest,
    save,
    reset,
  }
}
