import { fromFixture } from './client'
import type { MyTrainingView } from './types/employee-learning'

export function getMyTraining(): Promise<MyTrainingView> {
  return fromFixture<MyTrainingView>(() => import('./fixtures/employee/my-training.json') as Promise<{ default: MyTrainingView }>)
}
