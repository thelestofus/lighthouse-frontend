import { postAcceptAssignments } from './assignments-api'
import { afterLatency, dataSource } from './client'

export async function acceptRecommendations(assignmentIds: string[]): Promise<void> {
  if (dataSource() !== 'api') {
    await afterLatency(undefined)
    return
  }
  await postAcceptAssignments(assignmentIds)
}
