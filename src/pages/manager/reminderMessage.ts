import type { Formatter } from '../../lib/format'
import type { ReminderCourse } from '../../services/types/ask'

type Translate = (key: string, ...values: (string | number)[]) => string

const LISTED = 3

export function reminderMessage(courses: readonly ReminderCourse[], dueBy: string, t: Translate, fmt: Formatter): string {
  const [first, second, third] = courses.map((course) => course.title)
  if (first === undefined) return ''
  const date = fmt.date(dueBy)
  if (second === undefined) return t('You have a training to complete by {0}: {1}.', date, first)
  if (courses.length < LISTED) return t('You have two trainings to complete by {0}: {1} and {2}.', date, first, second)
  return t('You have {0} trainings to complete by {1}. Start with {2}, {3} and {4}.', courses.length, date, first, second, third ?? '')
}
