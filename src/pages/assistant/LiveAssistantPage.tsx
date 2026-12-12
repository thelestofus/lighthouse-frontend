import { LiveAsk } from '../../components/Assistant/LiveAsk'
import type { LiveAskProps } from '../../components/Assistant/LiveAsk'
import { Page } from '../../components/Page/Page'
import { useI18n } from '../../i18n/useI18n'

export function LiveAssistantPage(props: LiveAskProps) {
  const { t } = useI18n()
  return (
    <Page title={t('Lighthouse · Assistant')}>
      <LiveAsk {...props} />
    </Page>
  )
}
