import type { IconName } from '../Icon/Icon'
import { paths } from '../../app/paths'
import type { Role } from '../../services/session'

export interface NavItem {
  label: string
  to: string
  icon: IconName
  end?: boolean
}

export const NAV: Record<Role, readonly NavItem[]> = {
  Employee: [
    { label: 'Home', to: paths.employee.home, icon: 'home', end: true },
    { label: 'My training', to: paths.employee.training(), icon: 'doc' },
    { label: 'Catalogue', to: paths.employee.catalogue, icon: 'search' },
    { label: 'Requests', to: paths.employee.requests, icon: 'inbox' },
    { label: 'Certifications', to: paths.employee.certifications, icon: 'badge' },
    { label: 'Ask Lighthouse', to: paths.employee.assistant, icon: 'spark' },
  ],
  Manager: [
    { label: 'My team', to: paths.manager.team, icon: 'users' },
    { label: 'Approvals', to: paths.manager.approvals, icon: 'inbox' },
    { label: 'Ask Lighthouse', to: paths.manager.assistant, icon: 'spark' },
  ],
  Admin: [
    { label: 'Users', to: paths.admin.users, icon: 'users', end: true },
    { label: 'AI settings', to: paths.admin.policy, icon: 'sliders' },
    { label: 'AI prompt', to: paths.admin.prompt, icon: 'book' },
    { label: 'AI usage and cost', to: paths.admin.usage, icon: 'chart' },
    { label: 'AI quality', to: paths.admin.quality, icon: 'shield' },
  ],
  Training: [
    { label: 'Dashboard', to: paths.training.dashboard, icon: 'chart', end: true },
    { label: 'Business units', to: paths.training.businessUnits, icon: 'users' },
    { label: 'IFCAM sync', to: paths.training.sync, icon: 'sync' },
    { label: 'Approvals', to: paths.training.approvals, icon: 'inbox' },
    { label: 'Catalogue', to: paths.training.catalogue, icon: 'search' },
    { label: 'Certifications', to: paths.training.certifications, icon: 'badge' },
    { label: 'Imports', to: paths.training.imports, icon: 'upload' },
    { label: 'Rules', to: paths.training.rules, icon: 'sliders' },
    { label: 'Audit trail', to: paths.training.audit, icon: 'list' },
    { label: 'Acceptance', to: paths.training.acceptance, icon: 'board' },
    { label: 'Ask Lighthouse', to: paths.training.assistant, icon: 'spark' },
  ],
  Finance: [
    { label: 'Approvals', to: paths.finance.approvals, icon: 'inbox' },
    { label: 'Ask Lighthouse', to: paths.finance.assistant, icon: 'spark' },
  ],
}
