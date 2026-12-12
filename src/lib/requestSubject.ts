import type { CertificationRef } from '../services/types/manager'

export function subjectText(title: string, certification: CertificationRef | null | undefined, t: (text: string, name: string) => string): string {
  return certification ? t('Certification: {0}', certification.name) : title
}
