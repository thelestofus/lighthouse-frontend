import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { CertificationRef } from '../../services/types/manager'
import { CellLink } from '../DataTable'

interface RequestSubjectProps {
  title: string
  certification?: CertificationRef | null
  certificationPath?: (certificationId: string) => string
}

export function RequestSubject({ title, certification, certificationPath }: RequestSubjectProps) {
  const { t } = useI18n()
  const text = subjectText(title, certification, t)
  if (!certification || !certificationPath) return <>{text}</>
  return <CellLink to={certificationPath(certification.id)}>{text}</CellLink>
}
