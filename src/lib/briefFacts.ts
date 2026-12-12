import type { BriefRecords, BriefSubject } from '../services/approval-brief'
import type { ApprovalBriefFacts } from '../services/types/insights'
import type { Formatter } from './format'

export const REQUESTER = 'p1'

export function briefFacts(subject: BriefSubject, records: BriefRecords, fmt: Formatter): ApprovalBriefFacts {
  const { obligation } = records
  return {
    requester: REQUESTER,
    request: { id: subject.requestId, requestedCost: fmt.money(subject.costEur, 'EUR'), sent: subject.sent ? fmt.date(subject.sent) : null },
    course: { id: subject.courseId, title: subject.course, provider: subject.provider },
    cataloguePrice: records.cataloguePriceEur === null ? null : fmt.money(records.cataloguePriceEur, 'EUR'),
    completedOn: obligation?.completedOn ? fmt.date(obligation.completedOn) : null,
    assignment: obligation ? `${obligation.kind}, target date ${fmt.date(obligation.dueDate)}` : null,
    activity: null,
    otherRequests: records.otherRequests,
    justification: subject.justification,
    candidates: records.candidates.map((course) => ({
      id: course.id,
      title: course.title,
      provider: course.provider,
      category: course.category,
      duration: course.durationHours === null ? null : fmt.duration(course.durationHours),
    })),
  }
}
