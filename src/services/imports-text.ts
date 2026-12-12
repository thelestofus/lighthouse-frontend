import type { ImportDataset } from './types/training-ops'

const DATASET_TITLES: Readonly<Record<string, string>> = {
  IFCAM_ACTIVITY: 'IFCAM activity extract',
  LINKEDIN_ACTIVITY: 'LinkedIn learner detail',
  PLURALSIGHT_ACTIVITY: 'Pluralsight course summary',
  HR_EMPLOYEES: 'KLx360 HR export',
  IFCAM_PREVIOUS_DIRECTORY: 'Previous IFCAM directory',
  IFCAM_DIRECTORY_SPEC: 'IFCAM directory specification',
  PIFOR_TARGET_GROUPS: 'PIFOR target groups',
  PIFOR_COURSE_MAPPING: 'PIFOR course mapping',
  STRUCTURE_REFERENCE: 'IFCAM structure reference',
  CERTIFICATIONS: 'Certifications',
  HR_CONTRACT_HISTORY: 'Contract history',
  HR_MOVEMENTS: 'Movements',
  LEARNING_PATHS: 'Learning paths',
  LEARNING_PATH_ASSIGNMENTS: 'Learning path assignments',
  PLATFORM_ACCESS: 'Platform access',
  SUPPLEMENTARY_ACTIVITY: 'Supplementary activity',
  TRAINING_APPROVALS: 'Approvals',
  TRAINING_ASSIGNMENTS: 'Assignments',
  TRAINING_CATALOGUE: 'Training catalogue',
  TRAINING_REQUESTS: 'Requests',
}

export function datasetTitle(datasetType: string | null, fileName: string): string {
  return (datasetType !== null ? DATASET_TITLES[datasetType] : undefined) ?? fileName
}

export function datasetKind(kind: 'REFERENCE' | 'COMPLEMENTARY' | null): ImportDataset {
  return kind === 'REFERENCE' ? 'Reference' : 'Complementary'
}

interface DiagnosticText {
  type: string
  rule: string
  next: string
}

const FILE_REJECTED: DiagnosticText = {
  type: 'File rejected',
  rule: 'The file format is detected from its header, never from its name. A file that does not match a known format is rejected.',
  next: 'Nothing from this file was imported. Fix the file and import it again.',
}

const OUT_OF_RANGE: DiagnosticText = {
  type: 'Progress out of range',
  rule: 'Progress and completion values must stay inside their scale. A value outside it is never corrected.',
  next: 'The row is rejected and the rest of the file is imported.',
}

const DIAGNOSTIC_TEXTS: Readonly<Record<string, DiagnosticText>> = {
  MINUTES_COMMA_INTERPRETED: {
    type: 'Ambiguous number',
    rule: 'Time spent is read in minutes. A comma could be a thousands separator or a decimal comma. The configured rule reads it as a thousands separator.',
    next: 'The hours follow that rule and stay visible here with the raw value.',
  },
  COMPLETION_EVIDENCE_CONFLICT: {
    type: 'Contradiction',
    rule: 'IFCAM completion relies on the first completion date, not on Success.',
    next: 'The row counts as completed on that date. Success is ignored.',
  },
  COMPLETION_DATES_DIFFER: {
    type: 'Contradiction',
    rule: 'When the two IFCAM completion dates differ, the one with the time of day is used.',
    next: 'The row counts as completed on that date.',
  },
  OBSERVED_HOURS_MISSING: {
    type: 'Missing hours',
    rule: 'A missing value stays missing. Hours are never replaced by 0 and estimated durations are never added.',
    next: 'The record is kept, but its hours are left out of the totals.',
  },
  REPEATED_KEY_IN_FILE: {
    type: 'Repeated record',
    rule: 'A record that appears more than once in the same file keeps every row as its own attempt.',
    next: 'Each repeat is imported with its own row number.',
  },
  PROGRESS_OUT_OF_RANGE: OUT_OF_RANGE,
  COMPLETION_OUT_OF_RANGE: OUT_OF_RANGE,
  UNKNOWN_FORMAT: FILE_REJECTED,
  MISSING_COLUMNS: FILE_REJECTED,
  INVALID_ENCODING: FILE_REJECTED,
  UNREADABLE_CSV: FILE_REJECTED,
  EMPTY_FILE: FILE_REJECTED,
}

const FALLBACK_TEXT: DiagnosticText = {
  type: 'Other diagnostic',
  rule: 'The import recorded this value and applied its standard rule.',
  next: 'No action is needed unless the outcome says the row was rejected.',
}

export function diagnosticText(code: string): DiagnosticText {
  return DIAGNOSTIC_TEXTS[code] ?? FALLBACK_TEXT
}

const OUTCOME_TEXTS: Readonly<Record<string, string>> = {
  READ_AS_THOUSANDS: 'Read as thousands',
  KEPT_AS_MISSING: 'Kept as missing',
  COMPLETION_DATE_WINS: 'Date wins',
  DATE_TIME_WINS: 'Date and time win',
  ROW_REJECTED: 'Row rejected',
  FILE_REJECTED: 'File rejected',
}

export function outcomeText(outcome: string): string {
  return OUTCOME_TEXTS[outcome] ?? 'Recorded'
}
