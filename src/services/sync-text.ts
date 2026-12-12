import type { DownloadSpec } from './types/training-ops'

export interface ExceptionText {
  kind: string
  rule: string
  outcome: string
}

export interface CauseText {
  title: string
  why: string
}

const KEPT_ROW = 'The previous row is kept in the export.'
const LEFT_OUT = 'The new record is left out of the export.'
const EMPTY_MANAGER = 'The manager is left empty.'

const EXCEPTION_TEXT: Readonly<Record<string, ExceptionText>> = {
  ABSENT_FROM_HR: { kind: 'Absent from HR', rule: 'No HR record and no departure evidence.', outcome: KEPT_ROW },
  DUPLICATE_IDENTITY: { kind: 'Duplicate identity', rule: 'Another directory row already maps to the same person.', outcome: KEPT_ROW },
  UNKNOWN_BU_PRESERVED: { kind: 'Unknown business unit, record kept', rule: 'The primary business unit is not in the structure referential.', outcome: KEPT_ROW },
  UNKNOWN_BU_QUARANTINED: { kind: 'New joiner without a business unit', rule: 'The primary business unit is not in the structure referential.', outcome: LEFT_OUT },
  MISSING_CODE_QUARANTINED: { kind: 'New joiner without a KLx code', rule: 'The new record has no Internal or External KLx code.', outcome: LEFT_OUT },
  GENERATED_ID_CONFLICT: { kind: 'Generated ExternalId conflict', rule: 'The generated ExternalId collides with another record.', outcome: LEFT_OUT },
  PIFOR_NOT_RESOLVED: { kind: 'PIFOR list not resolved', rule: 'No PIFOR rule or code list applies; the previous codes are kept.', outcome: 'The previous codes are kept.' },
  MANAGER_EMPTY: { kind: 'No manager available', rule: 'No active manager and the fallback manager cannot be used.', outcome: EMPTY_MANAGER },
  MANAGER_REFERENCE_CLEARED: { kind: 'Manager not in the export', rule: 'The preserved manager is not in the final export.', outcome: EMPTY_MANAGER },
  MANAGER_CYCLE: { kind: 'Manager cycle', rule: 'The manager edge was cleared to break a cycle.', outcome: 'The manager link is cleared to break the cycle.' },
}

const CAUSE_TEXT: Readonly<Record<string, CauseText>> = {
  NEW_JOINER: { title: 'New joiner', why: 'The person is in HR and was not in the previous directory.' },
  DEPARTURE: { title: 'Departure', why: 'HR shows that the person left, so the row leaves the directory.' },
  HR_REFRESH: { title: 'HR refresh', why: 'The HR export has newer values than the previous directory.' },
}

const MOVEMENT_CAUSE: CauseText = { title: 'Movements applied', why: 'A movement from the movements file explains the change.' }

export function exceptionText(code: string): ExceptionText {
  return EXCEPTION_TEXT[code] ?? { kind: code, rule: 'N/A', outcome: 'N/A' }
}

export function causeText(code: string): CauseText {
  return CAUSE_TEXT[code] ?? MOVEMENT_CAUSE
}

const DIRECTORY_COLUMNS = [
  'ExternalId',
  'Login',
  'LastName',
  'FirstName',
  'Mail',
  'Import_DomainExternalId',
  'Structures.Structure.ExternalId',
  'Import_CodeProfils',
  'Prefix',
  'PositionTitle',
  'JobStartedOn#',
  'Category',
  'ManagerExternalId#',
  'Code',
  'PasswordClear!',
  'Gender',
  'BornOn',
  'DomainStartedOn#',
  'StartedOn#',
  'FinishedOn#',
  'Language!',
  'OptionalField1',
  'OptionalField2',
  'OptionalField3',
  'OptionalField4#',
  'OptionalEnumField4#',
  'OptionalField5',
  'ImportName',
]

const CHANGE_REPORT_COLUMNS = ['ExternalId', 'Action', 'Field', 'Before', 'After']

export function downloadSpecs(fieldChanges: number): { directory: DownloadSpec; changeReport: DownloadSpec } {
  return {
    directory: {
      columns: DIRECTORY_COLUMNS,
      facts: [
        { label: 'Format', value: 'UTF-8 with BOM, semicolon delimiter, CRLF lines' },
        { label: 'Dates', value: 'dd/MM/yyyy, blank if unknown' },
        { label: 'Category', value: 'KLx_Int or KLx_Ext' },
        { label: 'Passwords and OptionalField5', value: 'Cleared in every row' },
        { label: 'Order', value: 'Surviving rows keep their order, new rows follow sorted by ExternalId' },
      ],
    },
    changeReport: {
      columns: CHANGE_REPORT_COLUMNS,
      facts: [
        { label: 'Format', value: 'UTF-8 with BOM, comma delimiter, CRLF lines' },
        { label: 'Modified', value: 'One row per changed field' },
        { label: 'Added and Removed', value: 'Field is *, the complete row as JSON on the side that has it' },
        { label: 'Field changes', value: fieldChanges },
      ],
    },
  }
}
