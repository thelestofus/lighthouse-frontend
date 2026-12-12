import { useState } from 'react'
import type { HistoryItem } from '../../components/Flow/History'
import { problemOf } from '../../hooks/useFinanceDecision'
import { useGeneratedDescription } from '../../hooks/useGeneratedDescription'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import { activateCourse, deactivateCourse, saveCourseDescription } from '../../services/course-admin-actions'
import type { CourseStatus } from '../../services/course-admin-actions'
import type { CourseDescriptionFacts } from '../../services/types/insights'
import type { CourseAdminDetail, CourseDescription } from '../../services/types/training-admin'

export type CourseModal = 'deact' | 'act' | 'appr' | 'desc'

export interface CourseAdminState {
  active: boolean
  description: CourseDescription | null
  generating: boolean
  events: HistoryItem[]
  modal: CourseModal | null
  reason: string
  draft: string
  draftSaved: boolean
  busy: boolean
  problem: DecisionProblem | null
  setReason: (value: string) => void
  setDraft: (value: string) => void
  open: (modal: CourseModal) => void
  close: () => void
  deactivate: () => Promise<void>
  activate: () => Promise<void>
  approveDescription: () => void
  saveDescription: () => Promise<void>
}

function descriptionFacts(detail: CourseAdminDetail, duration: (hours: number) => string): CourseDescriptionFacts {
  const { course, usage } = detail
  const codes = usage && 'piforCodes' in usage ? usage.piforCodes : []
  return {
    title: course.title,
    provider: course.provider || null,
    category: course.category || null,
    duration: course.durationHours === null ? null : duration(course.durationHours),
    pifor: codes.length > 0 ? codes.join(', ') : null,
    sessions: [],
  }
}

export function useCourseAdminState(detail: CourseAdminDetail, onChanged: () => void): CourseAdminState {
  const { t, fmt } = useI18n()
  const [active, setActive] = useState(detail.course.active)
  const [description, setDescription] = useState(detail.description)
  const [events, setEvents] = useState<HistoryItem[]>([])
  const [modal, setModal] = useState<CourseModal | null>(null)
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState('')
  const [draftSaved, setDraftSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<DecisionProblem | null>(null)
  const [version, setVersion] = useState(detail.version)
  const [seen, setSeen] = useState(detail)
  if (seen !== detail) {
    setSeen(detail)
    setActive(detail.course.active)
    setDescription(detail.description)
    setVersion(detail.version)
  }

  const generates = dataSource() === 'api' && detail.description === null && description === null
  const generated = useGeneratedDescription(generates ? descriptionFacts(detail, fmt.duration) : null)
  const shown: CourseDescription | null = description ?? (generates && generated.text ? { text: generated.text, status: 'review', source: 'model' } : null)

  const record = (what: string, state: HistoryItem['state']) =>
    setEvents((previous) => [{ when: fmt.date(detail.referenceDate), who: detail.reviewer, what, state }, ...previous])

  const change = async (action: () => Promise<CourseStatus>, done: () => void) => {
    setBusy(true)
    setProblem(null)
    try {
      const status = await action()
      setActive(status.active)
      setVersion(status.version)
      done()
      if (status.version !== null) onChanged()
    } catch (error) {
      const failure = problemOf(error)
      if (failure.kind === 'changed') onChanged()
      setProblem(failure)
    } finally {
      setBusy(false)
    }
  }

  const open = (next: CourseModal) => {
    setProblem(null)
    if (next === 'deact') setReason('')
    if (next === 'desc') {
      setDraft(shown?.text ?? '')
      setDraftSaved(false)
    }
    setModal(next)
  }

  const deactivate = () => {
    const text = reason.trim()
    return change(() => deactivateCourse(detail), () => record(text ? t('Deactivated: {0}', text) : t('Deactivated'), 'Inactive'))
  }

  const activate = () => change(() => activateCourse(detail, version), () => record(t('Activated again'), 'Active'))

  const approveDescription = () => {
    if (!shown) return
    if (shown.source !== 'model') {
      setDescription({ ...shown, status: 'approved' })
      record(t('Description approved'), 'Approved')
      return
    }
    void change(
      () => saveCourseDescription(detail, shown.text, { active, version }),
      () => {
        setDescription({ text: shown.text, status: 'approved', source: 'human' })
        record(t('Description approved'), 'Approved')
      },
    )
  }

  const saveDescription = () => {
    const text = draft.trim()
    return change(
      () => saveCourseDescription(detail, text, { active, version }),
      () => {
        setDescription({ text, status: text ? 'approved' : 'none', source: 'human' })
        setDraftSaved(true)
        record(text ? t('Description edited and approved') : t('Description removed'), 'Modified')
      },
    )
  }

  return { active, description: shown, generating: generates && generated.loading, events, modal, reason, draft, draftSaved, busy, problem, setReason, setDraft, open, close: () => setModal(null), deactivate, activate, approveDescription, saveDescription }
}
