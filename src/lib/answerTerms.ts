import type { StateKey } from '../components/StateBadge/StateBadge'

export const TERMS: Record<string, { label: string; state?: StateKey }> = {
  NON_COMPLIANT: { label: 'Non-Compliant', state: 'Non-Compliant' },
  AT_RISK: { label: 'At Risk', state: 'At Risk' },
  COMPLIANT: { label: 'Compliant', state: 'Compliant' },
  NOT_APPLICABLE: { label: 'Not Applicable', state: 'Not Applicable' },
  UNRESOLVED: { label: 'Unresolved', state: 'Unresolved' },
  COMPLETED: { label: 'Completed', state: 'Completed' },
  NOT_COMPLETED: { label: 'Not Completed', state: 'Not Completed' },
  IN_PROGRESS: { label: 'In Progress', state: 'In Progress' },
  NOT_STARTED: { label: 'Not Started', state: 'Not Started' },
  PENDING: { label: 'Pending', state: 'Pending' },
  APPROVED: { label: 'Approved', state: 'Approved' },
  REJECTED: { label: 'Rejected', state: 'Rejected' },
  IMPLEMENTED: { label: 'Implemented' },
  MANAGER: { label: 'Manager' },
  TRAINING: { label: 'Training' },
  FINANCE: { label: 'Finance' },
  PENDING_VALIDATION: { label: 'Pending validation' },
  VALIDATED: { label: 'Validated' },
  EXPIRED: { label: 'Expired' },
  NOT_COUNTED: { label: 'Not counted' },
  ACCEPTED: { label: 'Accepted' },
  OVERDUE: { label: 'Overdue' },
  DUE_SOON: { label: 'Due soon' },
  OPEN: { label: 'Not due yet' },
}

export const isTerm = (token: string): boolean => token in TERMS
