import { useState } from 'react'
import type { HistoryItem } from '../../components/Flow/History'
import { problemOf } from '../../hooks/useFinanceDecision'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import { activateCourse, deactivateCourse, saveCourseDescription } from '../../services/course-admin-actions'
import type { CourseStatus } from '../../services/course-admin-actions'
import type { CourseAdminDetail, CourseDescription } from '../../services/types/training-admin'

export type CourseModal = 'deact' | 'act' | 'appr' | 'desc'

export interface CourseAdminState {
  active: boolean
  description: CourseDescription | null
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
      setDraft(description?.text ?? '')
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
    if (!description) return
    setDescription({ ...description, status: 'approved' })
    record(t('Description approved'), 'Approved')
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

  return { active, description, events, modal, reason, draft, draftSaved, busy, problem, setReason, setDraft, open, close: () => setModal(null), deactivate, activate, approveDescription, saveDescription }
}
