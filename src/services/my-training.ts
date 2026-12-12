import { apiJson } from './api'
import { fetchMyAssignments } from './assignments-api'
import { dataSource, loadData } from './client'
import { fetchMyObligations, fetchMyPlatformActivity, mapObligations } from './my-training-api'
import { buildMyTraining } from './my-training-learning-api'
import type { MyLearning } from './my-training-learning-api'
import type { MyTrainingView } from './types/employee-learning'
import type { ApiPath, ApiPersonAccess } from './types/learning-api'

async function fetchMyLearning(): Promise<MyLearning> {
  const [paths, access, assignments, activity] = await Promise.all([
    apiJson<ApiPath[]>('/api/learning/paths/mine'),
    apiJson<ApiPersonAccess>('/api/learning/platform-access/mine'),
    fetchMyAssignments(),
    fetchMyPlatformActivity(),
  ])
  return { paths, access, assignments, activity }
}

async function getMyTrainingFromApi(): Promise<MyTrainingView> {
  const [learning, obligations] = await Promise.all([fetchMyLearning(), fetchMyObligations()])
  return buildMyTraining(mapObligations(obligations), learning)
}

export function getMyTraining(): Promise<MyTrainingView> {
  return dataSource() === 'api' ? getMyTrainingFromApi() : loadData<MyTrainingView>('employee/my-training')
}
