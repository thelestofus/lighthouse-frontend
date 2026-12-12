import { HOME, paths } from '../../../app/paths'
import type { Role } from '../../../services/session'
import type { NotificationItem } from '../../../services/types/employee-learning'

function requestPath(id: string, role: Role): string {
  if (role === 'Manager') return paths.manager.approval(id)
  if (role === 'Training') return paths.training.approval(id)
  if (role === 'Finance') return paths.finance.approval(id)
  return paths.employee.request(id)
}

function certificationPath(id: string, role: Role): string {
  if (role === 'Training') return paths.training.certification(id)
  return role === 'Employee' ? paths.employee.certification(id) : HOME[role]
}

export function targetPath({ screen, id }: NotificationItem['target'], role: Role): string {
  const target = id ?? ''
  switch (screen) {
    case 'CourseDetail':
      return role === 'Employee' ? paths.employee.course(target) : HOME[role]
    case 'CertificationDetail':
      return certificationPath(target, role)
    case 'RequestDetail':
      return requestPath(target, role)
    case 'MyTrainingRecommended':
      return paths.employee.training('recommended')
    case 'MyTraining':
      return paths.employee.training()
    default:
      return HOME[role]
  }
}
