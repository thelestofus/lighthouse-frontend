import { useState } from 'react'
import type { HistoryItem } from '../../components/Flow/History'
import { useI18n } from '../../i18n/useI18n'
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
  setReason: (value: string) => void
  setDraft: (value: string) => void
  open: (modal: CourseModal) => void
  close: () => void
  deactivate: () => void
  activate: () => void
  approveDescription: () => void
  saveDescription: () => void
}

export function useCourseAdminState(detail: CourseAdminDetail): CourseAdminState {
  const { t, fmt } = useI18n()
  const [active, setActive] = useState(detail.course.active)
  const [description, setDescription] = useState(detail.description)
  const [events, setEvents] = useState<HistoryItem[]>([])
  const [modal, setModal] = useState<CourseModal | null>(null)
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState('')
  const [draftSaved, setDraftSaved] = useState(false)

  const record = (what: string, state: HistoryItem['state']) =>
    setEvents((previous) => [{ when: fmt.date(detail.referenceDate), who: detail.reviewer, what, state }, ...previous])

  const open = (next: CourseModal) => {
    if (next === 'deact') setReason('')
    if (next === 'desc') {
      setDraft(description?.text ?? '')
      setDraftSaved(false)
    }
    setModal(next)
  }

  const deactivate = () => {
    const text = reason.trim()
    setActive(false)
    record(text ? t('Deactivated: {0}', text) : t('Deactivated'), 'Inactive')
  }

  const activate = () => {
    setActive(true)
    record(t('Activated again'), 'Active')
  }

  const approveDescription = () => {
    if (!description) return
    setDescription({ ...description, status: 'approved' })
    record(t('Description approved'), 'Approved')
  }

  const saveDescription = () => {
    const text = draft.trim()
    setDescription({ text, status: text ? 'approved' : 'none', source: 'human' })
    setDraftSaved(true)
    record(text ? t('Description edited and approved') : t('Description removed'), 'Modified')
  }

  return { active, description, events, modal, reason, draft, draftSaved, setReason, setDraft, open, close: () => setModal(null), deactivate, activate, approveDescription, saveDescription }
}
