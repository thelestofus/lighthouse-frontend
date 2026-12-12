import { fetchAllPages, todayIso } from './api-pages'
import { dataSource, loadData } from './client'
import { providerName } from './my-training-api'
import type { CourseOption, ManagerActions } from './types/manager'

interface ApiCourse {
  id: string
  title: string
  provider: string
  durationHours: number | null
}

const TEAM_REMINDER_MESSAGE = 'You have overdue training. Your fastest way back to compliance is in Lighthouse, under Home.'

function optionOf(course: ApiCourse): CourseOption {
  return { id: course.id, title: course.title, provider: providerName(course.provider), durationHours: course.durationHours }
}

async function getManagerActionsFromApi(): Promise<ManagerActions> {
  const options = (await fetchAllPages<ApiCourse>('/api/learning/catalog?active=true')).map(optionOf)
  return { referenceDate: todayIso(), recommendable: options, assignable: options, teamReminderMessage: TEAM_REMINDER_MESSAGE }
}

export function getManagerActions(): Promise<ManagerActions> {
  return dataSource() === 'api' ? getManagerActionsFromApi() : loadData<ManagerActions>('manager/actions')
}
