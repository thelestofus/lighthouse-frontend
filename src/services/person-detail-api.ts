import type { PersonLearning } from './person-detail-learning-api'
import type { ApiObligation, CompliancePersonResponse, Obligation, ObligationKind, PersonDetailRecord, RecoveryStep } from './types/manager'

export interface ComplianceContext {
  name: string
  manager: string
  referenceDate: string
}

type NarrativeContext = Omit<ComplianceContext, 'manager'>

export const OBLIGATION_KINDS: Record<ApiObligation['kind'], ObligationKind> = { PIFOR: 'PIFOR', MANDATORY: 'Mandatory', PIFOR_AND_MANDATORY: 'PIFOR + Mandatory', CERTIFICATION: 'Certification' }
const ORIGINS: Record<string, string> = {
  ENTRY_PLUS_DAYS: 'Entry date + 30 days',
  IFCAM_END_OF_REGISTRATION: 'IFCAM registration end',
  ASSIGNMENT_TARGET_DATE: 'Assignment target date',
  CERTIFICATION_EXPIRY: 'Certificate expiry',
}
const DAY_MS = 86_400_000

function round(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10000) / 10000
}

function br(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

function shifted(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10)
}

interface Narrative {
  explanation: string
  source: string
}

const NONE: Narrative = { explanation: '', source: '' }

function entryNarrative(item: ApiObligation, entryDate: string, name: string): Narrative {
  const entry = br(entryDate)
  const source = `HR file, entry date of ${name} · PIFOR_Course_Mapping.csv, initial deadline 30 days`
  if (item.state === 'Non-Compliant') return { explanation: `Entry date ${entry} + 30 days. No IFCAM registration end exists for this course.`, source }
  if (item.state === 'At Risk') {
    return { explanation: `Entry date ${entry} + 30 days. It is inside the ${item.windowDays}-day warning window, so At Risk until ${br(item.dueDate)} and Non-Compliant from ${br(shifted(item.dueDate, 1))}.`, source }
  }
  return NONE
}

function ifcamNarrative(item: ApiObligation, referenceDate: string): Narrative {
  const source = `IFCAM extract, ${item.title}`
  if (item.completedOn) return { explanation: `First completion in IFCAM on ${br(item.completedOn)}, before the registration end ${br(item.dueDate)}.`, source }
  if (item.state === 'Non-Compliant') return { explanation: `IFCAM registration ended on ${br(item.dueDate)}. No first completion exists in the IFCAM extract.`, source }
  return { explanation: `IFCAM registration ends on ${br(item.dueDate)}. Not completed yet, so it is not overdue on ${br(referenceDate)}.`, source }
}

function windowNarrative(subject: string, source: string, item: ApiObligation, referenceDate: string): Narrative {
  const due = br(item.dueDate)
  if (item.state === 'Non-Compliant') {
    const expired = subject.startsWith('Certificate')
    return { explanation: expired ? `Certificate expired on ${due}. Not renewed on ${br(referenceDate)}.` : `Mandatory assignment with target date ${due}. Not completed on ${br(referenceDate)}.`, source }
  }
  if (item.state === 'At Risk') {
    return { explanation: `${subject} ${due}. It is inside the ${item.windowDays}-day warning window, so At Risk until ${due} and Non-Compliant from ${br(shifted(item.dueDate, 1))}.`, source }
  }
  return { explanation: `${subject} ${due}. Outside the ${item.windowDays}-day warning window, so Compliant.`, source }
}

function narrativeOf(item: ApiObligation, entryDate: string | null, context: NarrativeContext): Narrative {
  if (item.deadlineOrigin === 'ENTRY_PLUS_DAYS') return entryNarrative(item, entryDate ?? shifted(item.dueDate, -30), context.name)
  if (item.deadlineOrigin === 'IFCAM_END_OF_REGISTRATION') return ifcamNarrative(item, context.referenceDate)
  if (item.deadlineOrigin === 'ASSIGNMENT_TARGET_DATE') return windowNarrative('Mandatory assignment, target date', 'Training_Assignments.csv', item, context.referenceDate)
  if (item.deadlineOrigin === 'CERTIFICATION_EXPIRY') return windowNarrative('Certificate expires on', 'Certifications.csv', item, context.referenceDate)
  return NONE
}

function toObligation(item: ApiObligation, entryDate: string | null, context: NarrativeContext): Obligation {
  const completed = item.completedOn !== null
  return {
    id: item.id,
    courseId: item.courseId,
    title: item.title,
    kind: OBLIGATION_KINDS[item.kind],
    provider: item.provider,
    durationHours: round(item.durationHours),
    dueDate: item.dueDate,
    completedOn: item.completedOn,
    daysUntilDue: item.daysUntilDue,
    deadlineOrigin: ORIGINS[item.deadlineOrigin] ?? item.deadlineOrigin,
    state: completed && item.state === 'Compliant' ? 'Completed' : item.state,
    ...narrativeOf(item, entryDate, context),
  }
}

function toStep(step: RecoveryStep): RecoveryStep {
  return { ...step, durationHours: round(step.durationHours) }
}

export type ComplianceFiguresResponse = Pick<CompliancePersonResponse, 'headline' | 'recoveryPlan' | 'obligations'> & { profile: { entryDate: string | null } }

export function complianceFigures(response: ComplianceFiguresResponse, context: NarrativeContext): Pick<PersonDetailRecord, 'headline' | 'recoveryPlan' | 'obligations'> {
  return {
    headline: {
      ...response.headline,
      dueSoon: { count: response.headline.dueSoon.count, inDays: response.headline.dueSoon.inDays ?? 0 },
      shortestThreeHours: round(response.headline.shortestThreeHours) ?? 0,
    },
    recoveryPlan: response.recoveryPlan.map(toStep),
    obligations: response.obligations.map((item) => toObligation(item, response.profile.entryDate, context)),
  }
}

export function mergeCompliance(response: CompliancePersonResponse, context: ComplianceContext, learning: PersonLearning): PersonDetailRecord {
  return {
    personId: response.personId,
    profile: response.profile,
    ...complianceFigures(response, context),
    ...learning,
  }
}
