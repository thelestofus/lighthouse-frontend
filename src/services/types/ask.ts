export interface ApiEvidenceRef {
  label: string
  view: string
  rowIds: string[]
  sourceRefs: string[]
}

export interface ApiReminderCourse {
  obligationId: string
  courseId: string
  title: string
  deadline: string
  state: string
  version: number
}

export interface ApiReminderRecipient {
  personId: string
  displayName: string
  courses: ApiReminderCourse[]
}

export interface ApiReminderProposal {
  type: 'REMINDER'
  dueBy: string
  recipients: ApiReminderRecipient[]
  message: string
}

export interface ApiOtherProposal {
  type: 'ACCEPT_RECOMMENDATIONS' | 'CERTIFICATION_REVIEW' | 'PAID_REQUEST_REVIEW'
}

export interface ApiAssistantAnswer {
  investigationId: string
  mode: string
  answer: string
  evidence: ApiEvidenceRef[]
  dataAsOf: string | null
  proposal?: ApiReminderProposal | ApiOtherProposal
}

export interface AskEvidence {
  label: string
  sources: string[]
}

export interface ReminderCourse {
  courseId: string
  title: string
  deadline: string
}

export interface ReminderRecipient {
  personId: string
  name: string
  courses: ReminderCourse[]
}

export interface ReminderDraft {
  dueBy: string
  message: string
  recipients: ReminderRecipient[]
}

export interface AskReply {
  paragraphs: string[]
  evidence: AskEvidence[]
  dataAsOf: string | null
  reminder: ReminderDraft | null
}
