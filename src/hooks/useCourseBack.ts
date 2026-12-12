import { useLocation } from 'react-router'
import { paths } from '../app/paths'
import { useI18n } from '../i18n/useI18n'
import { returnPath } from '../lib/returnTo'

export interface BackTarget {
  to: string
  label: string
}

function within(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`)
}

export function useCourseBack(): BackTarget {
  const { t } = useI18n()
  const from = returnPath(useLocation().state)
  if (from === null) return { to: paths.employee.catalogue, label: t('Catalogue') }
  if (from === paths.employee.catalogue || from.startsWith(`${paths.employee.catalogue}?`)) return { to: from, label: t('Catalogue') }
  if (within(from, paths.employee.training())) return { to: from, label: t('My training') }
  if (from === paths.employee.home) return { to: from, label: t('Home') }
  return { to: from, label: t('Back') }
}
