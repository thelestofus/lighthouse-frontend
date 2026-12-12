export interface AuditText {
  type: string
  event: string
  source: string
}

const SCENARIO_SOURCE = 'Lighthouse, rules'
const IMPORT_SOURCE = 'Lighthouse, imports'

const AUDIT_TEXTS: Readonly<Record<string, AuditText>> = {
  IMPORT_REQUESTED: { type: 'Import requested', event: 'Import of {0} files requested', source: IMPORT_SOURCE },
  IMPORT_COMPLETED: { type: 'Import completed', event: 'Import batch completed', source: IMPORT_SOURCE },
  IMPORT_FAILED: { type: 'Import failed', event: 'Import batch failed', source: IMPORT_SOURCE },
  CALCULATION_RUN: { type: 'Calculation run', event: 'Compliance calculation run', source: SCENARIO_SOURCE },
  IFCAM_SYNC_RUN: { type: 'Synchronisation run', event: 'IFCAM synchronisation run', source: 'Lighthouse, IFCAM sync' },
  SCENARIO_CREATED: { type: 'Test copy created', event: 'Test copy of the rules created', source: SCENARIO_SOURCE },
  SCENARIO_PARAMETERS_CHANGED: { type: 'Rules changed', event: 'Rule parameters changed', source: SCENARIO_SOURCE },
  SCENARIO_RESET: { type: 'Rules restored', event: 'Rule parameters restored to the defaults', source: SCENARIO_SOURCE },
  SCENARIO_DELETED: { type: 'Test copy deleted', event: 'Test copy of the rules deleted', source: SCENARIO_SOURCE },
}

export function auditText(code: string): AuditText {
  return AUDIT_TEXTS[code] ?? { type: code, event: code, source: 'Lighthouse' }
}

export const PARAMETER_LABELS: Readonly<Record<string, string>> = {
  referenceDate: 'Reference date',
  shortCourseMaxHours: 'Short or long course boundary',
  trainingWarningDaysShort: 'Warning window, short courses',
  trainingWarningDaysLong: 'Warning window, long courses',
  certificationWarningDays: 'Certification window',
}
