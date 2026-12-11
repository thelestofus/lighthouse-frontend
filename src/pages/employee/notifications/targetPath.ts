import { paths } from '../../../app/paths'
import type { NotificationItem } from '../../../services/types/employee-learning'

export function targetPath({ screen, id }: NotificationItem['target']): string {
  const target = id ?? ''
  switch (screen) {
    case 'CourseDetail':
      return paths.employee.course(target)
    case 'CertificationDetail':
      return paths.employee.certification(target)
    case 'RequestDetail':
      return paths.employee.request(target)
    case 'MyTrainingRecommended':
      return paths.employee.training('recommended')
    default:
      return paths.employee.home
  }
}
