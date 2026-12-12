import { EmptyState } from '../../components/EmptyState/EmptyState'
import { useI18n } from '../../i18n/useI18n'

export function NotExecuted({ text }: { text: string }) {
  const { t } = useI18n()
  return <EmptyState title={t('Not executed')} text={text} />
}
