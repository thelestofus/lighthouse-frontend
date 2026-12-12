import { postBulkAssignment } from './assignments-api'
import { afterLatency, dataSource } from './client'
import type { ApiAssignmentType } from './types/learning-api'

export interface AssignmentOutcome {
  created: number
  skipped: number
}

export interface AssignmentCommand {
  personIds: string[]
  courseId: string
  type: ApiAssignmentType
  targetDate: string | null
}

export async function assignCourse(command: AssignmentCommand): Promise<AssignmentOutcome> {
  if (dataSource() !== 'api') return afterLatency({ created: command.personIds.length, skipped: 0 })
  const result = await postBulkAssignment(command)
  return { created: result.created.length, skipped: result.skippedPersonIds.length }
}
